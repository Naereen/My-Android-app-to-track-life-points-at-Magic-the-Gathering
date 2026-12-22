import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('supported player layouts', () => {
	it('maps every supported player count to a layout component', () => {
		const source = readFileSync(new URL('../../routes/+page.svelte', import.meta.url), 'utf8');

		for (const playerCount of [2, 3, 4, 5, 6, 7, 8]) {
			expect(source).toContain(`playerCount === ${playerCount}`);
		}
		expect(source).toContain('fourPlayerLayout');
		expect(source).toContain('fivePlayerLayout');
		expect(source).toContain('FivePlayerLayoutTwo');
		expect(source).toContain('threePlayerLayout');
		expect(source).toContain('sixPlayerLayout');
		expect(source).toContain('eightPlayerLayout');
	});

	it('includes partner-mode support for commander damage', () => {
		const source = readFileSync(new URL('./player.ts', import.meta.url), 'utf8');

		expect(source).toContain('setPlayerPartnerMode');
		expect(source).toContain('isPartnerModeEnabledForPlayer');
		expect(source).toContain('commanderDamageBySource');
	});

	it('keeps the default and alternate layout variants in settings', () => {
		const source = readFileSync(new URL('./appSettings.ts', import.meta.url), 'utf8');

		expect(source).toContain("fourPlayerLayout: 'matrix'");
		expect(source).toContain("fivePlayerLayout: 'classic'");
		expect(source).toContain("threePlayerLayout: 'classic'");
		expect(source).toContain("sixPlayerLayout: 'one'");
		expect(source).toContain("eightPlayerLayout: 'sides'");
	});
});
