import { describe, expect, it } from 'vitest';
import {
	archenemyOfficialPresets,
	planechaseOfficialPresets,
	type OfficialDeckPreset
} from './officialDeckPresets';

describe('official deck presets', () => {
	it('defines valid planechase codes and positive card counts', () => {
		planechaseOfficialPresets.forEach((preset: OfficialDeckPreset) => {
			expect(preset.code).toMatch(/^[A-Z0-9]+$/);
			expect(preset.name.length).toBeGreaterThan(0);
			expect(preset.cardCount).toBeGreaterThan(0);
		});
	});

	it('includes the Planechase Anthology preset', () => {
		expect(planechaseOfficialPresets).toContainEqual({
			code: 'OPCA',
			name: 'Planechase Anthology (2016)',
			cardCount: 86
		});
	});

	it('includes modern and themed Planechase presets', () => {
		expect(planechaseOfficialPresets.map((preset) => preset.code)).toEqual(
			expect.arrayContaining(['MOC', 'WHO', 'PUNK', 'PSSC'])
		);
	});

	it('defines valid archenemy codes and positive card counts', () => {
		archenemyOfficialPresets.forEach((preset) => {
			expect(preset.code).toMatch(/^[A-Z0-9]+$/);
			expect(preset.cardCount).toBeGreaterThan(0);
		});
	});

	it('includes original and Nicol Bolas archenemy sets', () => {
		expect(archenemyOfficialPresets.map((preset) => preset.code)).toEqual(
			expect.arrayContaining(['OARC', 'OE01'])
		);
	});

	it('uses unique codes within each preset collection', () => {
		for (const presets of [planechaseOfficialPresets, archenemyOfficialPresets]) {
			const codes = presets.map((preset) => preset.code);
			expect(new Set(codes).size).toBe(codes.length);
		}
	});
});
