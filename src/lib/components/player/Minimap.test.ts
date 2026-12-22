import { describe, expect, it } from 'vitest';
import '../../utils/i18n.js';
import { getCanonicalSeatMatrix, getSeatOrientations } from './Minimap.svelte';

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
