export type BffResult<T> = { ok: true; data: T } | { ok: false; reason: 'not_found' | 'unavailable' };

/**
 * Única puerta del front a los datos (plan-cc, decisión 3): la API /v1 del BFF.
 * 404 → not_found; red caída, timeout o 5xx → unavailable (la página muestra el modo degradado).
 */
export async function bffGet<T>(path: string, opts: { tags: string[]; revalidate: number }): Promise<BffResult<T>> {
  const base = process.env.BFF_URL ?? 'http://localhost:4000';
  try {
    const res = await fetch(`${base}${path}`, {
      next: { tags: opts.tags, revalidate: opts.revalidate },
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 404) return { ok: false, reason: 'not_found' };
    if (!res.ok) {
      console.error(`BFF ${path} → ${res.status}`);
      return { ok: false, reason: 'unavailable' };
    }
    return { ok: true, data: (await res.json()) as T };
  } catch (error) {
    console.error(`BFF ${path} no disponible`, error);
    return { ok: false, reason: 'unavailable' };
  }
}
