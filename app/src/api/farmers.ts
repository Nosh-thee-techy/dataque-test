import { api } from './client';
import type { FarmerMe } from './types';

export function getMe() {
  return api<FarmerMe>('/farmers/me');
}
