export type ApiErrorBody = {
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string>;
  };
  detail?: string;
  message?: string;
};

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: Record<string, string>;

  constructor(
    status: number,
    message: string,
    options?: { code?: string; details?: Record<string, string> },
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = options?.code;
    this.details = options?.details;
  }
}

export function messageFromBody(body: unknown, fallback: string): string {
  if (!body || typeof body !== 'object') return fallback;
  const data = body as ApiErrorBody;
  return data.error?.message || data.detail || data.message || fallback;
}

export function detailsFromBody(body: unknown): Record<string, string> | undefined {
  if (!body || typeof body !== 'object') return undefined;
  return (body as ApiErrorBody).error?.details;
}
