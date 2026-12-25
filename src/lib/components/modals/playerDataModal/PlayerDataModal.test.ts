import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const modalSource = readFileSync(
	resolve(process.cwd(), 'src/lib/components/modals/playerDataModal/PlayerDataModal.svelte'),
	'utf-8'
);

describe('PlayerDataModal status effect labels', () => {
	it('provides an isolated usual-token name handler that opens Scryfall', () => {
		expect(modalSource).toContain('openUsualTokenSearch(token.id)');
		expect(modalSource).toContain('buildUsualTokenScryfallQuery(tokenId)');
		expect(modalSource).toContain('adjustPlayerUsualToken(');
		expect(modalSource).toContain(
			'adjustPlayerUsualToken($playerModalData.playerId, token.id, -1)'
		);
		expect(modalSource).toContain('adjustPlayerUsualToken($playerModalData.playerId, token.id, 1)');
		expect(modalSource).toContain(
			'$players.find((player) => player.id === $playerModalData.playerId)'
		);
		expect(modalSource).toContain("statusSubtab = $playerModalData.statusSubtab ?? 'effects'");
		expect(modalSource).toContain('scrollToUsualTokenId');
		expect(modalSource).toContain('id={`usual-token-${token.id}`}');
		expect(modalSource).toContain(')[token.id] ?? 0) > 0}');
	});

	it('increments numeric status effects when their label or icon is clicked', () => {
		expect(modalSource).toContain("on:click={() => incrementNumericStatus('poison', POISON_MAX)}");
		expect(modalSource).toContain("on:click={() => incrementNumericStatus('energy')}");
		expect(modalSource).toContain("on:click={() => incrementNumericStatus('experience')}");
		expect(modalSource).toContain("on:click={() => incrementNumericStatus('rad')}");
		expect(modalSource).toContain("on:click={() => incrementNumericStatus('acorn')}");
		expect(modalSource).toContain("on:click={() => incrementNumericStatus('ticket')}");
		expect(modalSource).toContain(
			"on:click={() => incrementNumericStatus('ringBearer', RING_BEARER_MAX)}"
		);
		expect(modalSource).toContain("incrementNumericStatus('startYourEngineSpeed', SPEED_MAX)");
	});

	it('respects the numeric status limits', () => {
		expect(modalSource).toContain("stat === 'poison'");
		expect(modalSource).toContain('Math.min(maximum, current + 1)');
		expect(modalSource).toContain("incrementNumericStatus('poison', POISON_MAX)");
	});

	it('routes Speed and Ring level changes through the central numeric status setter', () => {
		expect(modalSource).toContain("incrementNumericStatus('startYourEngineSpeed', SPEED_MAX)");
		expect(modalSource).toContain("incrementNumericStatus('ringBearer', RING_BEARER_MAX)");
		expect(modalSource).not.toContain('playEngineRevSound()');
	});

	it('uses modern card classes for boolean and numeric status controls', () => {
		expect(modalSource).toContain('status-toggle-grid');
		expect(modalSource).toContain('status-toggle-card');
		expect(modalSource).toContain('status-numeric-grid');
	});
});
