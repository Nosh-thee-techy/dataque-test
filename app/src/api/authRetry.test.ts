import { authorizedRequest } from './authRetry';
import { ApiError } from './errors';

describe('silent token refresh', () => {
  test('refreshes an expired access token before calling the API', async () => {
    let token: string | null = 'expired-token';
    const refresh = jest.fn(async () => {
      token = 'fresh-token';
      return true;
    });
    const send = jest.fn(async (used: string | null) => ({
      status: 200,
      body: { ok: used },
    }));

    const result = await authorizedRequest(send, {
      getAccessToken: async () => token,
      isExpired: (value) => value === 'expired-token',
      refresh,
      onSessionLost: jest.fn(),
    });

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith('fresh-token');
    expect(result).toEqual({ ok: 'fresh-token' });
  });

  test('retries the original request once after a 401', async () => {
    let token: string | null = 'stale-token';
    const send = jest
      .fn()
      .mockResolvedValueOnce({ status: 401, body: { error: { message: 'expired' } } })
      .mockResolvedValueOnce({ status: 200, body: { items: [] } });

    const result = await authorizedRequest(send, {
      getAccessToken: async () => token,
      isExpired: () => false,
      refresh: async () => {
        token = 'fresh-token';
        return true;
      },
      onSessionLost: jest.fn(),
    });

    expect(send).toHaveBeenNthCalledWith(1, 'stale-token');
    expect(send).toHaveBeenNthCalledWith(2, 'fresh-token');
    expect(result).toEqual({ items: [] });
  });

  test('sends the user to login when refresh fails', async () => {
    const onSessionLost = jest.fn();
    await expect(
      authorizedRequest(async () => ({ status: 401, body: {} }), {
        getAccessToken: async () => 'stale-token',
        isExpired: () => false,
        refresh: async () => false,
        onSessionLost,
      }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(onSessionLost).toHaveBeenCalled();
  });
});
