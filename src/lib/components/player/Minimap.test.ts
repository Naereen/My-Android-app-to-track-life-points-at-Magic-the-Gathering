import { describe, expect, it } from 'vitest';
import '../../utils/i18n.js';
import { getCanonicalSeatMatrix, getSeatOrientations, isPlayerDeceased } from './Minimap.svelte';

describe('five-player minimap layout', () => {
	it('keeps the original solo-player-at-bottom arrangement by default', () => {
		expect(getCanonicalSeatMatrix(5, '', 'classic')).toEqual([
			[2, 3],
			[1, 4],
			[0, 0]
		]);
		expect(getSeatOrientations(5, '', 'classic', 'classic')).toEqual([
			'up',
			'right',
			'right',
			'left',
			'left'
		]);
	});

	it('places the solo player at the top in the inverted arrangement', () => {
		expect(getCanonicalSeatMatrix(5, '', 'inverted')).toEqual([
			[0, 0],
			[2, 3],
			[1, 4]
		]);
		expect(getSeatOrientations(5, '', 'classic', 'inverted')).toEqual([
			'down',
			'right',
			'right',
			'left',
			'left'
		]);
	});
});

describe('deceased minimap seats', () => {
	it('recognizes every elimination state used by player panels', () => {
		const basePlayer = {
			lifeTotal: 40,
			poison: 0,
			statusEffects: {},
			isDead: false,
			allowNegativeLife: false
		} as App.Player.Data;

		expect(isPlayerDeceased(basePlayer, false, 10, 0)).toBe(false);
		expect(isPlayerDeceased({ ...basePlayer, lifeTotal: 0 }, false, 10, 0)).toBe(true);
		expect(isPlayerDeceased({ ...basePlayer, poison: 10 }, false, 10, 0)).toBe(true);
		expect(isPlayerDeceased({ ...basePlayer, statusEffects: { ko: true } }, false, 10, 0)).toBe(
			true
		);
		expect(isPlayerDeceased({ ...basePlayer, isDead: true }, false, 10, 0)).toBe(true);
		expect(isPlayerDeceased(basePlayer, false, 10, 21)).toBe(true);
	});

	it('allows negative-life players when the setting is enabled', () => {
		const player = {
			lifeTotal: -1,
			poison: 0,
			statusEffects: {},
			isDead: false,
			allowNegativeLife: false
		} as App.Player.Data;

		expect(isPlayerDeceased(player, true, 10, 0)).toBe(false);
	});
});
