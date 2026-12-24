import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	fetchCardArtBySetCollector,
	fetchCardBySetCollector,
	randomCards,
	searchCards,
	searchEmblemCards,
	searchPlaneCards,
	searchSchemeCards,
	searchVanguardCards
} from './scryfall';

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

const okJson = (body: unknown) =>
	({
		ok: true,
		status: 200,
		json: vi.fn(async () => body)
	}) as unknown as Response;

describe('Scryfall adapters', () => {
	it('rejects empty generic and random searches', async () => {
		expect(await searchCards('  ')).toEqual([]);
		expect(await randomCards('')).toEqual([]);
	});

	it('normalizes a single-face card search', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () =>
				okJson({
					data: [
						{
							id: '1',
							name: 'Island',
							set_name: 'Core',
							artist: 'Alice',
							image_uris: { art_crop: 'art', large: 'large', normal: 'normal', small: 'small' }
						}
					]
				})
			)
		);

		const cards = await searchCards('island', 1);
		expect(cards).toEqual([
			{
				id: '1',
				name: 'Island',
				set_name: 'Core',
				artist: 'Alice',
				cardImage: 'large',
				image: 'art'
			}
		]);
	});

	it('normalizes a random card as a one-item array', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () =>
				okJson({
					id: '2',
					name: 'Random',
					card_faces: [{ name: 'Front', image_uris: { large: 'front-large' } }]
				})
			)
		);

		expect(await randomCards('type:instant')).toMatchObject([
			{ id: '2', name: 'Random', cardImage: 'front-large', image: 'front-large' }
		]);
	});

	it('returns an empty list for malformed or unsuccessful responses', async () => {
		vi.stubGlobal(
			'fetch',
			vi
				.fn()
				.mockResolvedValueOnce({ ok: false, status: 429, json: vi.fn() })
				.mockResolvedValueOnce(okJson({ data: null }))
		);

		expect(await searchCards('card')).toEqual([]);
		expect(await searchCards('card')).toEqual([]);
	});

	it('converts emblem faces and filters cards without images', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () =>
				okJson({
					data: [
						{
							id: 'face-card',
							name: 'Split Card',
							card_faces: [
								{
									name: 'Front',
									image_uris: { normal: 'front-normal' },
									oracle_text: 'Front text',
									type_line: 'Instant'
								},
								{ name: 'Back', image_uris: {} }
							]
						},
						{ id: 'missing-image', name: 'No Art' }
					]
				})
			)
		);

		const cards = await searchEmblemCards('split');
		expect(cards).toHaveLength(1);
		expect(cards[0]).toMatchObject({
			id: 'face-card',
			name: 'Split Card',
			faces: [
				{ name: 'Front', image: 'front-normal', oracleText: 'Front text', typeLine: 'Instant' },
				{ name: 'Back', image: null, oracleText: '', typeLine: '' }
			]
		});
	});

	it('uses the dedicated Vanguard query', async () => {
		const fetchMock = vi.fn(async (_url: string) => okJson({ data: [] }));
		vi.stubGlobal('fetch', fetchMock);

		await searchVanguardCards('serra');
		expect(String(fetchMock.mock.calls[0][0])).toContain('t%3Avanguard');
		expect(String(fetchMock.mock.calls[0][0])).toContain('game%3Apaper');
	});

	it('normalizes set/collector presets and lowercases set codes', async () => {
		const fetchMock = vi.fn(async (_url: string) =>
			okJson({
				id: 'preset',
				name: 'Preset',
				image_uris: { large: 'preset-large' }
			})
		);
		vi.stubGlobal('fetch', fetchMock);

		const card = await fetchCardBySetCollector('  MOC  ', ' 42 ');
		expect(String(fetchMock.mock.calls[0][0])).toContain('/cards/moc/42');
		expect(card?.faces[0].image).toBe('preset-large');
	});

	it('rejects empty set/collector preset arguments', async () => {
		expect(await fetchCardBySetCollector('', '42')).toBeNull();
		expect(await fetchCardArtBySetCollector('moc', '')).toBeNull();
	});

	it('fetches illustration crops for single-face and multi-face cards', async () => {
		vi.stubGlobal(
			'fetch',
			vi
				.fn()
				.mockResolvedValueOnce(okJson({ image_uris: { art_crop: 'single-art' } }))
				.mockResolvedValueOnce(okJson({ card_faces: [{ image_uris: { art_crop: 'face-art' } }] }))
		);

		expect(await fetchCardArtBySetCollector('moc', '1')).toBe('single-art');
		expect(await fetchCardArtBySetCollector('moc', '2')).toBe('face-art');
	});

	it('builds canonical Planechase and scheme queries', async () => {
		const fetchMock = vi.fn(async (_url: string) => okJson({ data: [] }));
		vi.stubGlobal('fetch', fetchMock);

		await searchPlaneCards('fire');
		await searchSchemeCards('shadow');

		expect(String(fetchMock.mock.calls[0][0])).toContain('t%3Aplane');
		expect(String(fetchMock.mock.calls[1][0])).toContain('t%3Ascheme');
	});
});
