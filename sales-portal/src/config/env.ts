export type DataMode = 'mock' | 'api';

export const env = {
  dataMode: (import.meta.env.VITE_DATA_MODE === 'api' ? 'api' : 'mock') as DataMode,
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api',
} as const;
