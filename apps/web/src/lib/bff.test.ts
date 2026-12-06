import { afterEach, describe, expect, it, vi } from 'vitest';
import { bffGet } from './bff';

const respond = (status: number, body: unknown = {}) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));

describe('bffGet', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('devuelve los datos con un 200 y cachea por tags', async () => {
    const fetchMock = respond(200, { hello: 'world' });
    vi.stubGlobal('fetch', fetchMock);
    await expect(bffGet('/v1/home/summary', { tags: ['home'], revalidate: 60 })).resolves.toEqual({ ok: true, data: { hello: 'world' } });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit & { next: unknown }];
    expect(url).toBe('http://localhost:4000/v1/home/summary');
    expect(init.next).toEqual({ tags: ['home'], revalidate: 60 });
  });

  it('distingue un 404 de un BFF caído', async () => {
    vi.stubGlobal('fetch', respond(404));
    await expect(bffGet('/v1/players/x', { tags: [], revalidate: 60 })).resolves.toEqual({ ok: false, reason: 'not_found' });
    vi.stubGlobal('fetch', respond(503));
    await expect(bffGet('/v1/players/x', { tags: [], revalidate: 60 })).resolves.toEqual({ ok: false, reason: 'unavailable' });
  });

  it('trata un error de red como no disponible', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('fetch failed'); }));
    await expect(bffGet('/v1/home/summary', { tags: [], revalidate: 60 })).resolves.toEqual({ ok: false, reason: 'unavailable' });
  });
});
