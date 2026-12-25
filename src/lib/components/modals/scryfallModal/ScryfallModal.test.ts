import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const modalSource = readFileSync(
	resolve(process.cwd(), 'src/lib/components/modals/scryfallModal/ScryfallModal.svelte'),
	'utf-8'
);
const playerModalSource = readFileSync(
	resolve(process.cwd(), 'src/lib/components/modals/playerDataModal/PlayerDataModal.svelte'),
	'utf-8'
);

describe('predefined Scryfall token rulings', () => {
	it('requests the rulings tab for usual-token searches', () => {
		expect(playerModalSource).toContain("'rulings'");
		expect(modalSource).toContain("openExpandedMode !== 'rulings'");
		expect(modalSource).toContain('await openRulings(results[0], false)');
	});

	it('exposes an openRulings helper that fetches the card rulings URI', () => {
		expect(modalSource).toContain('async function openRulings');
		expect(modalSource).toContain('fetch(card.rulings_uri)');
		expect(modalSource).toContain("expandedMode = 'rulings'");
	});

	it('renders predefined oracle text when a Scryfall request fails', () => {
		expect(modalSource).toContain('$scryfallModalData.offlineOracleText');
		expect(modalSource).toContain("{$_('scryfall_oracle_text') || 'Oracle Text'}");
		expect(playerModalSource).toContain('token?.oracleText');
	});
});
