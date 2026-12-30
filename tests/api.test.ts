import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../server/app.ts';

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  server = createApp().listen(0);
  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

describe('diagnostic API boundaries', () => {
  it('returns topics without exposing answer keys', async () => {
    const response = await fetch(`${baseUrl}/api/topics`);
    const body = await response.json() as { topics: Array<Record<string, unknown>> };
    expect(response.status).toBe(200);
    expect(body.topics.length).toBeGreaterThan(0);
    expect(JSON.stringify(body)).not.toContain('correctIndex');
  });

  it('rejects malformed diagnostic start payloads', async () => {
    const response = await fetch(`${baseUrl}/api/diagnostics/start`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ topicId: '' }),
    });
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'invalid_input' },
    });
  });

  it('returns not found for an unknown topic', async () => {
    const response = await fetch(`${baseUrl}/api/diagnostics/start`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ topicId: 'unknown-topic' }),
    });
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'unknown_topic' },
    });
  });

  it('rejects invalid result identifiers before storage access', async () => {
    const response = await fetch(`${baseUrl}/api/results/not-a-uuid`);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'invalid_id' },
    });
  });

  it('returns a JSON 404 for unknown API routes', async () => {
    const response = await fetch(`${baseUrl}/api/not-a-route`);
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'not_found' },
    });
  });
});
