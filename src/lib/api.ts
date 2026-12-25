import type { DiagnosticResult } from '../shared/engine';

export interface ClientQuestion {
  id: string;
  prompt: string;
  options: string[];
}

export interface StartResponse {
  topicId: string;
  topicName: string;
  questions: ClientQuestion[];
}

export interface EvaluateResponse {
  result: DiagnosticResult;
  shareId: string | null;
}

export interface HintResult {
  text: string;
  source: 'curated' | 'ai';
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError(0, 'network_error', 'We could not reach the server. Check your connection and try again.');
  }
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const body = payload as { error?: { code?: string; message?: string } } | null;
    throw new ApiError(
      response.status,
      body?.error?.code ?? 'request_failed',
      body?.error?.message ?? 'Something went wrong. Please try again.',
    );
  }
  return payload as T;
}

export function startDiagnostic(topicId: string): Promise<StartResponse> {
  return request<StartResponse>('/api/diagnostics/start', {
    method: 'POST',
    body: JSON.stringify({ topicId }),
  });
}

export function evaluateDiagnostic(
  topicId: string,
  answers: Array<{ questionId: string; selectedIndex: number }>,
): Promise<EvaluateResponse> {
  return request<EvaluateResponse>('/api/diagnostics/evaluate', {
    method: 'POST',
    body: JSON.stringify({ topicId, answers }),
  });
}

export function fetchResult(id: string): Promise<{ result: DiagnosticResult }> {
  return request<{ result: DiagnosticResult }>(`/api/results/${encodeURIComponent(id)}`);
}

export function fetchHint(topicId: string, skillId: string): Promise<HintResult> {
  return request<HintResult>('/api/hints', {
    method: 'POST',
    body: JSON.stringify({ topicId, skillId }),
  });
}
