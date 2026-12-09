import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';

vi.mock('svelte-i18n', () => {
	const store = {
		subscribe: (run: (value: unknown) => void) => {
			run((key: string) => key);
			return () => undefined;
		}
	};
	return {
		_: store,
		locale: store,
		register: vi.fn(),
		init: vi.fn(),
		getLocaleFromNavigator: () => 'en'
	};
});

import { appSettings } from './appSettings';
import { appState } from './appState';
import { players } from './player';
import { gameState } from './streamGameState';

describe('stream game state', () => {
	beforeEach(() => {
		appSettings.update((settings) => ({ ...settings, playerCount: 2 }));
		appState.set({
			isMenuOpen: false,
			activeMenu: '',
			dayNightCycleEnabled: false,
			dayNightPhase: 'day',
			roturierCycleEnabled: false,
			roturierPhase: 'culture',
			roturierPhaseChanged: false,
			currentTurn: 1,
			turnCount: 4,
			startingPlayerIndex: 0
		});
		players.set([
			{
				id: 1,
				lifeTotal: 20,
				playerName: 'Alice',
				color: 'white',
				backgroundImage: null,
				backgroundArtist: null,
				backgroundSet: null,
				tempLifeDiff: 0,
				poison: 0,
				statusEffects: {},
				vanguard: null,
				vanguardChoices: [],
				treacheryRole: null,
				treacheryCard: null,
				treacherySeen: false,
				allowNegativeLife: false,
				isFirst: false,
				highlighted: false,
				isDead: false
			},
			{
				id: 2,
				lifeTotal: 17,
				playerName: 'Bob',
				color: 'blue',
				backgroundImage: null,
				backgroundArtist: null,
				backgroundSet: null,
				tempLifeDiff: 0,
				poison: 0,
				statusEffects: {},
				vanguard: null,
				vanguardChoices: [],
				treacheryRole: null,
				treacheryCard: null,
				treacherySeen: false,
				allowNegativeLife: false,
				isFirst: false,
				highlighted: false,
				isDead: false
			}
		]);
	});

	it('normalizes names and life totals into eight stream slots', () => {
		const state = get(gameState);

		expect(state.playerCount).toBe(2);
		expect(state.currentTurn).toBe(1);
		expect(state.names.slice(0, 4)).toEqual(['Alice', 'Bob', 'Player 3', 'Player 4']);
		expect(state.lifeTotals.slice(0, 4)).toEqual([20, 17, 0, 0]);
		expect(state.namePlayer1).toBe('Alice');
		expect(state.lifePlayer2).toBe(17);
	});

	it('updates the payload after player names and lives change', () => {
		players.update((current) =>
			current.map((player, index) =>
				index === 0 ? { ...player, playerName: 'Carol', lifeTotal: 25 } : player
			)
		);

		const state = get(gameState);
		expect(state.names[0]).toBe('Carol');
		expect(state.lifeTotals[0]).toBe(25);
		expect(state.updatedAt).toBeGreaterThan(0);
	});
});
