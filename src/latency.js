// Resume muestras de latencia en milisegundos. p95 por rango más cercano.
export function summarizeLatency(samples) {
  const count = samples.length;
  if (count === 0) return { count: 0, avgMs: 0, p95Ms: 0, maxMs: 0 };
  const sorted = [...samples].sort((a, b) => a - b);
  const sum = sorted.reduce((total, value) => total + value, 0);
  const rank = Math.ceil(0.95 * count);
  return {
    count,
    avgMs: sum / count,
    p95Ms: sorted[rank - 1],
    maxMs: sorted[count - 1],
  };
}
