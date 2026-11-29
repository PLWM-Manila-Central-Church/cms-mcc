const API = (process.env.REACT_APP_API_URL || '/api').replace(/\/+$/, '');

export async function fetchPublicStats(signal) {
  const response = await fetch(`${API}/public/stats`, { signal });
  if (!response.ok) throw new Error('Public stats are unavailable');
  const payload = await response.json();
  if (!payload?.data || typeof payload.data !== 'object') {
    throw new Error('Public stats response is incomplete');
  }
  return payload.data;
}
