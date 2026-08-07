const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';

export async function analyzeLog(log) {
  const response = await fetch(`${API_URL}/api/alert`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ log }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message ?? 'Nie udało się przeanalizować logu.');
  return data;
}
