/**
 * Result storage for Rootcause.
 *
 * Uses Neon Postgres when DATABASE_URL is set. Otherwise it falls back to a
 * bounded in-memory store so local development and previews work without a
 * database. Storage is best-effort: a database failure never blocks a
 * student from seeing their result.
 */

import { neon } from '@neondatabase/serverless';
import type { DiagnosticResult } from '../src/shared/engine.ts';

/** Result record returned from storage. */
export interface StoredResult {
  result: DiagnosticResult;
  createdAt: string;
}

/** Storage contract used by the API routes. */
export interface ResultStore {
  readonly kind: 'neon' | 'memory';
  save(result: DiagnosticResult): Promise<string | null>;
  get(id: string): Promise<StoredResult | null>;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MEMORY_LIMIT = 500;

/** Check that a string is a canonical UUID before it reaches the database. */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

/** Bounded in-memory store used when no database is configured. */
class MemoryStore implements ResultStore {
  readonly kind = 'memory' as const;
  private readonly items = new Map<string, StoredResult>();

  async save(result: DiagnosticResult): Promise<string | null> {
    const id = crypto.randomUUID();
    if (this.items.size >= MEMORY_LIMIT) {
      const oldest = this.items.keys().next().value;
      if (oldest !== undefined) this.items.delete(oldest);
    }
    this.items.set(id, { result, createdAt: result.createdAt });
    return id;
  }

  async get(id: string): Promise<StoredResult | null> {
    return this.items.get(id) ?? null;
  }
}

/** Neon-backed store with lazy table creation. */
class NeonStore implements ResultStore {
  readonly kind = 'neon' as const;
  private readonly sql: ReturnType<typeof neon>;
  private ready: Promise<void> | null = null;

  constructor(databaseUrl: string) {
    this.sql = neon(databaseUrl);
  }

  private ensureSchema(): Promise<void> {
    if (!this.ready) {
      this.ready = (async () => {
        await this.sql`
          CREATE TABLE IF NOT EXISTS diagnostic_results (
            id UUID PRIMARY KEY,
            topic_id TEXT NOT NULL,
            result JSONB NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
          )
        `;
      })().catch((error: unknown) => {
        this.ready = null;
        throw error;
      });
    }
    return this.ready;
  }

  async save(result: DiagnosticResult): Promise<string | null> {
    const id = crypto.randomUUID();
    try {
      await this.ensureSchema();
      await this.sql`
        INSERT INTO diagnostic_results (id, topic_id, result)
        VALUES (${id}, ${result.topicId}, ${JSON.stringify(result)}::jsonb)
      `;
      return id;
    } catch (error) {
      console.error('[store] save failed', error instanceof Error ? error.message : error);
      return null;
    }
  }

  async get(id: string): Promise<StoredResult | null> {
    if (!isUuid(id)) return null;
    try {
      await this.ensureSchema();
      const rows = (await this.sql`
        SELECT result, created_at
        FROM diagnostic_results
        WHERE id = ${id}
        LIMIT 1
      `) as Array<{ result: DiagnosticResult; created_at: string | Date }>;
      const row = rows[0];
      if (!row) return null;
      return {
        result: row.result,
        createdAt: new Date(row.created_at).toISOString(),
      };
    } catch (error) {
      console.error('[store] get failed', error instanceof Error ? error.message : error);
      return null;
    }
  }
}

/** Create the store that matches the current environment. */
export function createStore(databaseUrl: string | undefined): ResultStore {
  if (databaseUrl && databaseUrl.trim().length > 0) {
    return new NeonStore(databaseUrl.trim());
  }
  return new MemoryStore();
}
