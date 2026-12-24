import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('svelte-i18n', () => ({
	getLocaleFromNavigator: () => 'en'
}));
vi.mock('$app/paths', () => ({ base: '/app' }));

import { searchGifs, searchGifsFallback } from './klipy';

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe('Klipy GIF adapter', () => {
	it('returns no results when no key file or environment key exists', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => ({ ok: false, status: 404, text: vi.fn(async () => '') }))
		);

		expect(await searchGifs('dragon')).toEqual([]);
	});

	it('falls back to the app-base key file', async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce({ ok: true, status: 200, text: vi.fn(async () => '  secret-key  ') })
			.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: vi.fn(async () => ({ data: { data: [] } }))
			});
		vi.stubGlobal('fetch', fetchMock);

		expect(await searchGifs('cat')).toEqual([]);
		expect(String(fetchMock.mock.calls[0][0])).toBe('/app/klipy_api.key');
	});

	it('normalizes nested HD and medium GIF results', async () => {
		vi.stubGlobal(
			'fetch',
			vi
				.fn()
				.mockResolvedValueOnce({ ok: true, status: 200, text: vi.fn(async () => 'key') })
				.mockResolvedValueOnce({
					ok: true,
					status: 200,
					json: vi.fn(async () => ({
						data: {
							data: [
								{
									id: 'hd',
									title: 'HD Gif',
									file: { hd: { webp: { url: 'hd.webp' } } }
								},
								{
									uuid: 'md',
									slug: 'Medium Gif',
									file: { md: { gif: { url: 'md.gif' } } }
								}
							]
						}
					}))
				})
		);

		const results = await searchGifs('magic');
		expect(results).toEqual([
			{ id: 'hd', title: 'HD Gif', url: 'hd.webp', preview: 'hd.webp' },
			{ id: 'md', title: 'Medium Gif', url: 'md.gif', preview: 'md.gif' }
		]);
	});

	it('returns no results on Klipy HTTP errors', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		vi.stubGlobal(
			'fetch',
			vi
				.fn()
				.mockResolvedValueOnce({ ok: true, status: 200, text: vi.fn(async () => 'key') })
				.mockResolvedValueOnce({
					ok: false,
					status: 503,
					text: vi.fn(async () => 'Unavailable')
				})
		);

		expect(await searchGifs('dragon')).toEqual([]);
	});

	it('handles network and JSON failures gracefully', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		vi.stubGlobal(
			'fetch',
			vi
				.fn()
				.mockResolvedValueOnce({ ok: true, status: 200, text: vi.fn(async () => 'key') })
				.mockRejectedValueOnce(new Error('network down'))
		);

		expect(await searchGifs('fire')).toEqual([]);
	});

	it('drops malformed GIF entries without usable URLs', async () => {
		vi.stubGlobal(
			'fetch',
			vi
				.fn()
				.mockResolvedValueOnce({ ok: true, status: 200, text: vi.fn(async () => 'key') })
				.mockResolvedValueOnce({
					ok: true,
					status: 200,
					json: vi.fn(async () => ({
						data: { data: [{ id: 'missing-file', title: 'Broken' }, null] }
					}))
				})
		);

		expect(await searchGifs('broken')).toEqual([]);
	});

	it('returns an empty fallback result list', async () => {
		expect(await searchGifsFallback('anything')).toEqual([]);
	});
});
