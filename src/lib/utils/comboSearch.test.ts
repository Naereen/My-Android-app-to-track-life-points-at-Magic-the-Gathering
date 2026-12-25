import { afterEach, describe, expect, it, vi } from 'vitest';
import { CapacitorHttp } from '@capacitor/core';
import {
	buildCommanderSpellbookQuery,
	buildCommanderSpellbookSearchUrl,
	buildCommanderSpellbookUrl,
	ComboSearchCache,
	ComboSearchError,
	CommanderSpellbookProvider,
	getCommanderSpellbookBasePath,
	normalizeComboColors,
	normalizeComboQuery,
	parseCommanderSpellbookResponse
} from './comboSearch';
import type { ComboSearchResponse } from './comboSearch';

const nativeState = vi.hoisted(() => ({ value: false }));

vi.mock('@capacitor/core', () => ({
	Capacitor: { isNativePlatform: () => nativeState.value },
	CapacitorHttp: { request: vi.fn() }
}));

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	vi.useRealTimers();
	nativeState.value = false;
	vi.mocked(CapacitorHttp.request).mockReset();
});

const okJson = (body: unknown) =>
	new Response(JSON.stringify(body), {
		status: 200,
		headers: { 'Content-Type': 'application/json' }
	});

describe('Commander Spellbook combo search', () => {
	it('normalizes queries and color filters', () => {
		expect(normalizeComboQuery('  Kiki   Jiki ')).toBe('kiki jiki');
		expect(normalizeComboColors(['g', 'W', 'g', 'X'])).toEqual(['W', 'G']);
		expect(buildCommanderSpellbookQuery('Kiki-Jiki', ['R', 'G'])).toBe('kiki-jiki ci:rg');
	});

	it('generates provider and fallback URLs', () => {
		expect(buildCommanderSpellbookUrl('123-456')).toBe(
			'https://commanderspellbook.com/combo/123-456/'
		);
		expect(buildCommanderSpellbookSearchUrl('Kiki Jiki', ['R', 'G'])).toContain(
			encodeURIComponent('kiki jiki ci:rg')
		);
	});

	it('uses the Vite proxy for LAN/PWA development origins', () => {
		expect(getCommanderSpellbookBasePath(true, '192.168.1.25')).toBe('/api/commander-spellbook');
		expect(getCommanderSpellbookBasePath(true, 'localhost')).toBe(
			'https://backend.commanderspellbook.com'
		);
		expect(getCommanderSpellbookBasePath(false, '192.168.1.25')).toBe(
			'https://backend.commanderspellbook.com'
		);
	});

	it('parses complete variants and optional fields', () => {
		const response = parseCommanderSpellbookResponse({
			count: 1,
			next: null,
			results: [
				{
					id: '123-456',
					identity: 'URG',
					uses: [{ card: { name: 'Kiki-Jiki, Mirror Breaker' } }, { card: null }],
					requires: [{ name: 'You control 3 creatures' }],
					produces: [{ feature: { name: 'Infinite creature tokens' } }],
					easyPrerequisites: 'At least 2 creatures',
					notablePrerequisites: null,
					description: 'Cast Kiki-Jiki.\nActivate the other creature.',
					manaNeeded: '{R}'
				}
			]
		});
		expect(response.items[0]).toEqual({
			id: '123-456',
			provider: 'commander-spellbook',
			cards: ['Kiki-Jiki, Mirror Breaker'],
			colorIdentity: ['U', 'R', 'G'],
			prerequisites: ['At least 2 creatures', 'You control 3 creatures'],
			steps: ['Cast Kiki-Jiki.', 'Activate the other creature.'],
			results: ['Infinite creature tokens'],
			url: 'https://commanderspellbook.com/combo/123-456/',
			manaNeeded: '{R}'
		});
	});

	it('returns empty results and skips malformed variant entries', () => {
		expect(parseCommanderSpellbookResponse({ count: 0, next: null, results: [] }).items).toEqual(
			[]
		);
		expect(parseCommanderSpellbookResponse({ results: [null, {}, { id: 'valid' }] }).items).toEqual(
			[
				{
					id: 'valid',
					provider: 'commander-spellbook',
					cards: [],
					colorIdentity: [],
					prerequisites: [],
					steps: [],
					results: [],
					url: 'https://commanderspellbook.com/combo/valid/'
				}
			]
		);
	});

	it('rejects malformed and unsuccessful payload shapes', async () => {
		expect(() => parseCommanderSpellbookResponse({ data: [] })).toThrow(ComboSearchError);
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response(null, { status: 500 }))
		);
		await expect(new CommanderSpellbookProvider().search('Kiki')).rejects.toMatchObject({
			code: 'http',
			status: 500
		});
	});

	it('handles 429, network failure, abort, and timeout', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response(null, { status: 429 }))
		);
		await expect(new CommanderSpellbookProvider().search('Kiki')).rejects.toMatchObject({
			code: 'rate-limit'
		});

		vi.stubGlobal(
			'fetch',
			vi.fn(async () => Promise.reject(new TypeError('offline')))
		);
		await expect(new CommanderSpellbookProvider().search('Kiki')).rejects.toMatchObject({
			code: 'network'
		});

		const controller = new AbortController();
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => {
				controller.abort();
				throw new DOMException('Aborted', 'AbortError');
			})
		);
		await expect(
			new CommanderSpellbookProvider().search('Kiki', { signal: controller.signal })
		).rejects.toMatchObject({ code: 'aborted' });
	});

	it('times out stalled requests', async () => {
		vi.useFakeTimers();
		vi.stubGlobal(
			'fetch',
			vi.fn(
				async (_url: string, init?: RequestInit) =>
					await new Promise<Response>((_resolve, reject) => {
						init?.signal?.addEventListener('abort', () =>
							reject(new DOMException('Aborted', 'AbortError'))
						);
					})
			)
		);
		const search = new CommanderSpellbookProvider().search('Kiki', { timeoutMs: 10 });
		const timeoutAssertion = expect(search).rejects.toMatchObject({ code: 'timeout' });
		await vi.advanceTimersByTimeAsync(10);
		await timeoutAssertion;
	});

	it('searches by q and color identity', async () => {
		const fetchMock = vi.fn(async (_url: string) => okJson({ count: 0, next: null, results: [] }));
		vi.stubGlobal('fetch', fetchMock);
		await new CommanderSpellbookProvider().search('Kiki Jiki', { colors: ['R', 'G'] });
		const requestedUrl = new URL(fetchMock.mock.calls[0][0]);
		expect(requestedUrl.searchParams.get('q')).toBe('kiki jiki ci:rg');
	});

	it('supports a configured relay base path', async () => {
		const fetchMock = vi.fn(async (_url: string) => okJson({ count: 0, next: null, results: [] }));
		vi.stubGlobal('fetch', fetchMock);
		await new CommanderSpellbookProvider().search('Kiki Jiki', {
			basePath: 'https://relay.example/api/commander-spellbook'
		});
		const requestedUrl = fetchMock.mock.calls[0][0];
		expect(requestedUrl).toContain('https://relay.example/api/commander-spellbook/variants/');
	});

	it('uses native HTTP on Android instead of browser CORS fetch', async () => {
		nativeState.value = true;
		vi.mocked(CapacitorHttp.request).mockResolvedValue({
			status: 200,
			headers: {},
			url: 'https://backend.commanderspellbook.com/variants/',
			data: { count: 0, next: null, results: [] }
		});
		const fetchMock = vi.fn();
		vi.stubGlobal('fetch', fetchMock);

		const response = await new CommanderSpellbookProvider().search('Kiki Jiki');

		expect(response.items).toEqual([]);
		expect(fetchMock).not.toHaveBeenCalled();
		expect(CapacitorHttp.request).toHaveBeenCalledWith(
			expect.objectContaining({
				url: expect.stringContaining('https://backend.commanderspellbook.com/variants/'),
				method: 'GET'
			})
		);
	});

	it('uses a cache with normalized LRU keys', () => {
		const cache = new ComboSearchCache(2, 1000);
		const response: ComboSearchResponse = { items: [], provider: 'commander-spellbook' };
		cache.set('commander-spellbook', '  Kiki   Jiki ', ['g', 'R'], response);
		expect(cache.get('commander-spellbook', 'kiki jiki', ['R', 'G'])).toBe(response);
		cache.set('commander-spellbook', 'one', [], response);
		cache.set('commander-spellbook', 'two', [], response);
		expect(cache.get('commander-spellbook', 'kiki jiki', ['R', 'G'])).toBeNull();
	});
});
