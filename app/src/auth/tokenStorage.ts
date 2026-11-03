import { Platform } from 'react-native';

const ACCESS_KEY = 'farmer_coop_access_token';
const REFRESH_KEY = 'farmer_coop_refresh_token';

type Store = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  deleteItem: (key: string) => Promise<void>;
};

const memory = new Map<string, string>();

function webStore(): Store {
  return {
    async getItem(key) {
      if (memory.has(key)) return memory.get(key) ?? null;
      try {
        return globalThis.localStorage?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    async setItem(key, value) {
      memory.set(key, value);
      try {
        globalThis.localStorage?.setItem(key, value);
      } catch {
        /* private mode */
      }
    },
    async deleteItem(key) {
      memory.delete(key);
      try {
        globalThis.localStorage?.removeItem(key);
      } catch {
        /* private mode */
      }
    },
  };
}

let nativeStore: Store | null = null;

async function store(): Promise<Store> {
  if (Platform.OS === 'web') return webStore();
  if (nativeStore) return nativeStore;
  const SecureStore = await import('expo-secure-store');
  nativeStore = {
    getItem: (key) => SecureStore.getItemAsync(key),
    setItem: (key, value) => SecureStore.setItemAsync(key, value),
    deleteItem: (key) => SecureStore.deleteItemAsync(key),
  };
  return nativeStore;
}

export async function saveTokens(accessToken: string, refreshToken: string): Promise<void> {
  const s = await store();
  await s.setItem(ACCESS_KEY, accessToken);
  await s.setItem(REFRESH_KEY, refreshToken);
}

export async function getAccessToken(): Promise<string | null> {
  return (await store()).getItem(ACCESS_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return (await store()).getItem(REFRESH_KEY);
}

export async function clearTokens(): Promise<void> {
  const s = await store();
  await s.deleteItem(ACCESS_KEY);
  await s.deleteItem(REFRESH_KEY);
}
