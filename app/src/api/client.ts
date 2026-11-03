import { authorizedRequest, coalesce, type HttpResult } from './authRetry';
import { API_URL, USE_MOCK } from './config';
import { isAccessTokenExpired } from './jwt';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from '../auth/tokenStorage';
import { mockRequest } from '../mock/handler';
import type { TokenResponse } from './types';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

type RequestOptions = {
  method?: Method;
  body?: unknown;
  token?: string | null;
  skipAuth?: boolean;
};

let sessionLostHandler: (() => void) | null = null;
const refreshInflight: { current: Promise<boolean> | null } = { current: null };

export function onSessionLost(handler: () => void) {
  sessionLostHandler = handler;
}

async function send(path: string, options: RequestOptions = {}): Promise<HttpResult> {
  const method = options.method ?? 'GET';
  if (USE_MOCK) {
    return mockRequest(method, path, { token: options.token, body: options.body });
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 204) {
    return { status: 204, body: null };
  }

  let body: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = { message: text };
    }
  }
  return { status: response.status, body };
}

async function refreshTokens(): Promise<boolean> {
  return coalesce(refreshInflight, async () => {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return false;
    const result = await send('/auth/refresh', {
      method: 'POST',
      body: { refresh_token: refreshToken },
      skipAuth: true,
    });
    if (result.status >= 400) {
      await clearTokens();
      return false;
    }
    const tokens = result.body as TokenResponse;
    await saveTokens(tokens.access_token, tokens.refresh_token);
    return true;
  });
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (options.skipAuth) {
    const result = await send(path, options);
    if (result.status >= 400) {
      const { unwrap } = await import('./authRetry');
      return unwrap<T>(result);
    }
    return result.body as T;
  }

  return authorizedRequest<T>((token) => send(path, { ...options, token }), {
    getAccessToken,
    isExpired: isAccessTokenExpired,
    refresh: refreshTokens,
    onSessionLost: () => {
      sessionLostHandler?.();
    },
  });
}

export function toQuery(params: Record<string, string | number | undefined | ''>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === '') return;
    search.set(key, String(value));
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}
