import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const horizontalSource = readFileSync(
	resolve(process.cwd(), 'src/lib/components/player/PlayerHorizontal.svelte'),
	'utf-8'
);
const verticalSource = readFileSync(
	resolve(process.cwd(), 'src/lib/components/player/PlayerVertical.svelte'),
	'utf-8'
);

describe('usual-token player badges', () => {
	it('renders positive registry counts after Start Your Engine in both layouts', () => {
		for (const source of [horizontalSource, verticalSource]) {
			expect(source).toContain('USUAL_TOKENS');
			expect(source).toContain('{#each USUAL_TOKENS as token (token.id)}');
			expect(source).toContain('{#if count > 0}');
			expect(source).toContain('token.emoji');
			expect(source).toContain('{count}');
		}
	});

	it('uses the usual-token setting and normalized player counts', () => {
		expect(horizontalSource).toContain('$appSettings.trackUsualTokens');
		expect(verticalSource).toContain('$appSettings.trackUsualTokens');
		expect(horizontalSource).toContain('normalizeUsualTokenCounts($players[index].usualTokens)');
		expect(verticalSource).toContain('normalizeUsualTokenCounts($players[index].usualTokens)');
	});

	it('opens the status modal directly on the usual-tokens sub-tab', () => {
		expect(horizontalSource).toContain("openPlayerModal(id, 'status_effects', 'tokens', token.id)");
		expect(verticalSource).toContain("openPlayerModal(id, 'status_effects', 'tokens', token.id)");
	});
});
