import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('AchievementsModal progress', () => {
	it('renders a native progress element for the obtained achievements', () => {
		const source = readFileSync(
			resolve(
				process.cwd(),
				'src/lib/components/modals/achievementsModal/AchievementsModal.svelte'
			),
			'utf8'
		);

		expect(source).toContain('<progress');
		expect(source).toContain('value={$wonAchievements.length}');
		expect(source).toContain('max={achievements.length}');
		expect(source).toContain("aria-label={$_('discovered_achievements')}");
	});
});
