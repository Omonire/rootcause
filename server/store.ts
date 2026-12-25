/**
 * Result storage for Rootcause.
 *
 * Production requires Neon so shareable diagnostic results are durable.
 * Local development may use a bounded in-memory store when DATABASE_URL is
 * intentionally omitted.
 */

import { neon } from '@neondatabase/serverless';
import type { DiagnosticResult } from '../src/shared/engine.ts';

export interface StoredResult {
  result: DiagnosticResult;
  createdAt: string;
}

export interface ResultStore {
  readonly kind: 'neon' | 'memory';
  check(): Promise<boolean>;
  save(result: DiagnosticResult): Promise<string>;
  get(id: string): Promise<StoredResult | null>;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MEMORY_LIMIT = 500;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

class MemoryStore implements ResultStore {
  readonly kind = 'memory' as const;
  private readonly items = new Map<string, StoredResult>();

  async check(): Promise<boolean> {
    return true;
  }

  async save(result: DiagnosticResult): Promise<string> {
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

  async check(): Promise<boolean> {
    try {
      await this.sql`SELECT 1`;
      return true;
    } catch (error) {
      console.error('[store] database health check failed', error instanceof Error ? error.message : error);
      return false;
    }
  }

  async save(result: DiagnosticResult): Promise<string> {
    const id = crypto.randomUUID();
    await this.ensureSchema();
    await this.sql`
      INSERT INTO diagnostic_results (id, topic_id, result)
      VALUES (${id}, ${result.topicId}, ${JSON.stringify(result)}::jsonb)
    `;
    return id;
  }

  async get(id: string): Promise<StoredResult | null> {
    if (!isUuid(id)) return null;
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
  }
}

export function createStore(databaseUrl: string | undefined): ResultStore {
  if (databaseUrl && databaseUrl.trim().length > 0) {
    return new NeonStore(databaseUrl.trim());
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('DATABASE_URL is required in production. Configure Neon before starting the API.');
  }
  return new MemoryStore();
}
