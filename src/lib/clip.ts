export const clipUrl = (id: string, type: string) => `/api/audio/${id}?t=${encodeURIComponent(type)}`;
