import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const modalSource = readFileSync(
	resolve(process.cwd(), 'src/lib/components/modals/playerDataModal/PlayerDataModal.svelte'),
	'utf-8'
);

describe('PlayerDataModal status effect labels', () => {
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

	it('plays the engine rev cue when Speed increases from the data modal', () => {
		expect(modalSource).toContain("playGameplaySound('engineRev')");
		expect(modalSource).toContain("editingStat === 'startYourEngineSpeed' && next > current");
		expect(modalSource).toContain("stat === 'startYourEngineSpeed' && current < maximum");
		expect(modalSource).toContain("incrementNumericStatus('startYourEngineSpeed', SPEED_MAX)");
	});
});
