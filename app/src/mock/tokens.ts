function toBase64Url(json: object): string {
  const raw = JSON.stringify(json);
  const b64 = globalThis.btoa(raw);
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function mockJwt(sub: string, ttlSeconds: number): string {
  const header = toBase64Url({ alg: 'none', typ: 'JWT' });
  const payload = toBase64Url({
    sub,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    iss: 'farmer-coop-mock',
    aud: 'farmer-coop-app',
  });
  return `${header}.${payload}.mock`;
}
