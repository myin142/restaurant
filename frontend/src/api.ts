import type { RestaurantConfig } from './types';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const parseErrorMessage = async (response: Response): Promise<string> => {
  const fallback = `Request failed with status ${response.status}`;
  try {
    const body = (await response.json()) as { error?: unknown };
    if (typeof body.error === 'string' && body.error.length > 0) {
      return body.error;
    }
  } catch {
    return fallback;
  }
  return fallback;
};

const request = async (path: string, init?: RequestInit): Promise<unknown> => {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  if (!response.ok) {
    throw new ApiError(response.status, await parseErrorMessage(response));
  }
  return (await response.json()) as unknown;
};

export const fetchConfig = async (): Promise<RestaurantConfig> =>
  (await request('/config')) as RestaurantConfig;

export const updateConfig = async (config: RestaurantConfig): Promise<RestaurantConfig> =>
  (await request('/config', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(config),
  })) as RestaurantConfig;
