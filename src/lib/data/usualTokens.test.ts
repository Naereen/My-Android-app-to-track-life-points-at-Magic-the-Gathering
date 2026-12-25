import { describe, expect, it } from 'vitest';
import {
	USUAL_TOKENS,
	buildUsualTokenScryfallQuery,
	buildUsualTokenScryfallUrl,
	normalizeUsualTokenCounts
} from './usualTokens';

describe('usual token registry', () => {
	it('contains all 22 usual tokens in registry order', () => {
		expect(USUAL_TOKENS).toHaveLength(22);
		expect(new Set(USUAL_TOKENS.map((token) => token.id)).size).toBe(22);
		expect(USUAL_TOKENS.map((token) => token.id)).toEqual([
			'treasure',
			'food',
			'gold',
			'shard',
			'clue',
			'blood',
			'powerstone',
			'incubator',
			'map',
			'junk',
			'lander',
			'mutagen',
			'vibranium',
			'heartwood',
			'feather',
			'etherium_cell',
			'icy_manalith',
			'land_mine',
			'lotus',
			'meteorite',
			'munitions',
			'rock'
		]);
		expect(new Set(USUAL_TOKENS.map((token) => token.emoji)).size).toBe(22);
		for (const token of USUAL_TOKENS) {
			expect(token.emoji).toBeTruthy();
			expect(token.nameKey).toMatch(/^usual_token_/);
			expect(token.query.trim()).not.toBe('');
		}
	});

	it('builds exact Blood query and an encoded fallback URL', () => {
		const query = '"Blood" type=Blood type=token order:released dir:desc';
		expect(buildUsualTokenScryfallQuery('blood')).toBe(query);
		const url = buildUsualTokenScryfallUrl('blood');
		expect(url).toBe(
			'https://scryfall.com/search?q=%22Blood%22%20type%3DBlood%20type%3Dtoken%20order%3Areleased%20dir%3Adesc&unique=prints&as=grid&order=released&dir=desc'
		);
	});

	it('normalizes counts, clamps negatives, and ignores unknown keys', () => {
		expect(
			normalizeUsualTokenCounts({
				treasure: -4,
				food: 2.9,
				blood: NaN,
				clue: '3',
				unknown: 99
			})
		).toEqual({
			treasure: 0,
			food: 2,
			gold: 0,
			shard: 0,
			clue: 0,
			blood: 0,
			powerstone: 0,
			incubator: 0,
			map: 0,
			junk: 0,
			lander: 0,
			mutagen: 0,
			vibranium: 0,
			heartwood: 0,
			feather: 0,
			etherium_cell: 0,
			icy_manalith: 0,
			land_mine: 0,
			lotus: 0,
			meteorite: 0,
			munitions: 0,
			rock: 0
		});
		expect(normalizeUsualTokenCounts(null)).toEqual({});
		expect(normalizeUsualTokenCounts({ treasure: 7 })).toMatchObject({ treasure: 7 });
	});
});
