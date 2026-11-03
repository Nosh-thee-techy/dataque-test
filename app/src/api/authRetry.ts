import { ApiError, detailsFromBody, messageFromBody } from './errors';

export type HttpResult = {
  status: number;
  body: unknown;
};

export type AuthRetryDeps = {
  getAccessToken: () => Promise<string | null>;
  isExpired: (token: string) => boolean;
  refresh: () => Promise<boolean>;
  onSessionLost: () => void;
};

/**
 * Attach auth, refresh if the access token is near expiry, and retry once on 401.
 * Concurrent callers should share one in-flight refresh via `coalesce`.
 */
export async function authorizedRequest<T>(
  send: (token: string | null) => Promise<HttpResult>,
  deps: AuthRetryDeps,
): Promise<T> {
  let token = await deps.getAccessToken();

  if (token && deps.isExpired(token)) {
    const refreshed = await deps.refresh();
    if (!refreshed) {
      deps.onSessionLost();
      throw new ApiError(401, 'Session expired. Please log in again.');
    }
    token = await deps.getAccessToken();
  }

  let result = await send(token);

  if (result.status === 401) {
    const refreshed = await deps.refresh();
    if (!refreshed) {
      deps.onSessionLost();
      throw new ApiError(401, 'Session expired. Please log in again.');
    }
    token = await deps.getAccessToken();
    result = await send(token);
  }

  return unwrap(result);
}

export function coalesce<T>(
  inflight: { current: Promise<T> | null },
  run: () => Promise<T>,
): Promise<T> {
  if (!inflight.current) {
    inflight.current = run().finally(() => {
      inflight.current = null;
    });
  }
  return inflight.current;
}

export function unwrap<T>(result: HttpResult): T {
  if (result.status === 401) {
    throw new ApiError(401, messageFromBody(result.body, 'Please log in again.'));
  }
  if (result.status === 403) {
    throw new ApiError(403, messageFromBody(result.body, 'You do not have permission to do that.'));
  }
  if (result.status >= 400) {
    throw new ApiError(result.status, messageFromBody(result.body, 'Request failed'), {
      details: detailsFromBody(result.body),
    });
  }
  return result.body as T;
}
