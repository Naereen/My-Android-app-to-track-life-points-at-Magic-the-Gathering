import { describe, expect, it } from 'vitest';
import {
	getSavedDeckSelections,
	removeSavedDeckSelection,
	upsertSavedDeckSelection
} from '../store/deckSelections';
import { archenemyOfficialPresets, planechaseOfficialPresets } from './officialDeckPresets';

describe('deck presets and saved selections', () => {
	it('normalizes saved selections and filters invalid entries', () => {
		expect(
			getSavedDeckSelections([
				{ name: '  Commander Night  ', setCodes: [' cmm ', '2x2', 'CMM'] },
				{ name: ' ', setCodes: ['M21'] },
				{ name: 'No sets', setCodes: [' ', ''] }
			])
		).toEqual([{ name: 'Commander Night', setCodes: ['CMM', '2X2'] }]);
	});

	it('upserts a selection at the front and replaces a duplicate name', () => {
		const result = upsertSavedDeckSelection(
			[
				{ name: 'Alpha', setCodes: ['M21'] },
				{ name: 'Beta', setCodes: ['CMM'] }
			],
			'Alpha',
			[' one ', 'ONE']
		);

		expect(result).toEqual([
			{ name: 'Alpha', setCodes: ['ONE'] },
			{ name: 'Beta', setCodes: ['CMM'] }
		]);
	});

	it('removes a selection by trimmed name', () => {
		expect(
			removeSavedDeckSelection(
				[
					{ name: 'Alpha', setCodes: ['M21'] },
					{ name: 'Beta', setCodes: ['CMM'] }
				],
				' Beta '
			)
		).toEqual([{ name: 'Alpha', setCodes: ['M21'] }]);
	});

	it('provides official Planechase and Archenemy preset lists', () => {
		expect(planechaseOfficialPresets[0]).toMatchObject({
			code: 'OPCA',
			name: 'Planechase Anthology (2016)',
			cardCount: 86
		});
		expect(archenemyOfficialPresets.map((preset) => preset.code)).toEqual([
			'OARC',
			'OE01',
			'DSC',
			'DCI'
		]);
	});
});
