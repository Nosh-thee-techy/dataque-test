import { saveTokens } from '../auth/tokenStorage';
import { api } from './client';
import type { LoginRequest, RegisterRequest, TokenResponse } from './types';

export async function register(input: RegisterRequest): Promise<TokenResponse> {
  const tokens = await api<TokenResponse>('/auth/register', {
    method: 'POST',
    body: input,
    skipAuth: true,
  });
  await saveTokens(tokens.access_token, tokens.refresh_token);
  return tokens;
}

export async function login(input: LoginRequest): Promise<TokenResponse> {
  const tokens = await api<TokenResponse>('/auth/login', {
    method: 'POST',
    body: input,
    skipAuth: true,
  });
  await saveTokens(tokens.access_token, tokens.refresh_token);
  return tokens;
}

export async function logoutRemote(): Promise<void> {
  try {
    await api('/auth/logout', { method: 'POST' });
  } catch {
    /* still clear local tokens */
  }
}
