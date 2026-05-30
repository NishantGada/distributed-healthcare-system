/**
 * Deterministic JSON serialization with recursively sorted object keys.
 * Used to compute a stable ETag/hash so the same content always hashes the same,
 * regardless of property insertion order (mirrors Python's
 * json.dumps(data, sort_keys=True)).
 */
export function stableStringify(value: any): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }
  const keys = Object.keys(value).sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`)
    .join(',')}}`;
}
