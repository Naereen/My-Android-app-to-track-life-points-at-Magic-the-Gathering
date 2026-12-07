import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import '../utils/i18n.js';
import {
	resetRoturierShowcase,
	roturierShowcase,
	roturierShowcaseDurationMs
} from './roturierShowcase';
import {
	appState,
	getRoturierPhaseForTurn,
	getRoturierRecolteTitleKey,
	setRoturierCycleEnabled,
	syncRoturierPhaseForTurn,
	toggleRoturierPhase
} from './appState';
import { clearGameHistory, gameHistory } from './gameHistory';
import { setPlayerStatusBoolean } from './player';

const storage = new Map<string, string>();

vi.stubGlobal('localStorage', {
	getItem: (key: string) => storage.get(key) ?? null,
	setItem: (key: string, value: string) => storage.set(key, value),
	removeItem: (key: string) => storage.delete(key),
	clear: () => storage.clear()
});

describe('Roturier showcase', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		storage.clear();
		clearGameHistory();
		resetRoturierShowcase();
		appState.set({
			isMenuOpen: false,
			activeMenu: '',
			dayNightCycleEnabled: false,
			dayNightPhase: 'day',
			roturierCycleEnabled: false,
			roturierPhase: 'culture',
			roturierPhaseChanged: false,
			currentTurn: -1,
			turnCount: 0,
			startingPlayerIndex: null
		});
	});

	it('starts with Culture when Roturier tracking is enabled', () => {
		setRoturierCycleEnabled(true);

		expect(get(roturierShowcase)).toMatchObject({
			visible: true,
			phase: 'culture'
		});
	});

	it('alternates phases and refreshes the dismissal timer', () => {
		setRoturierCycleEnabled(true);
		vi.advanceTimersByTime(roturierShowcaseDurationMs - 100);
		toggleRoturierPhase();

		expect(get(roturierShowcase)).toMatchObject({
			visible: true,
			phase: 'recolte'
		});
		vi.advanceTimersByTime(roturierShowcaseDurationMs);
		expect(get(roturierShowcase).visible).toBe(false);
	});

	it('hides immediately and resets to Recolte when disabled', () => {
		setRoturierCycleEnabled(true);
		toggleRoturierPhase();
		setRoturierCycleEnabled(false);

		expect(get(roturierShowcase).visible).toBe(false);
		expect(get(appState).roturierPhase).toBe('culture');
		expect(get(appState).roturierPhaseChanged).toBe(false);
	});

	it('can enable or disable the Roturier cycle without a settings animation', () => {
		resetRoturierShowcase();
		setRoturierCycleEnabled(true, false);

		expect(get(appState).roturierCycleEnabled).toBe(true);
		expect(get(roturierShowcase).visible).toBe(false);

		setRoturierCycleEnabled(false, false);

		expect(get(appState).roturierCycleEnabled).toBe(false);
		expect(get(appState).roturierPhase).toBe('culture');
		expect(get(appState).roturierPhaseChanged).toBe(false);
		expect(get(roturierShowcase).visible).toBe(false);
	});

	it('enabling the Roturier status effect does not show the first animation', () => {
		resetRoturierShowcase();
		setPlayerStatusBoolean(1, 'roturier', true, { showCycleAnimation: false });

		expect(get(appState).roturierCycleEnabled).toBe(true);
		expect(get(roturierShowcase).visible).toBe(false);
	});

	it('records Culture to Recolte alternation in game history', () => {
		setRoturierCycleEnabled(true);
		clearGameHistory();
		toggleRoturierPhase();

		expect(get(gameHistory)).toContainEqual(
			expect.objectContaining({
				kind: 'cycleChange',
				payload: {
					key: 'roturier',
					from: 'culture',
					to: 'recolte'
				}
			})
		);
	});

	it('maps Roturier phases to turn numbers without a turn 1 animation', () => {
		expect(getRoturierPhaseForTurn(0)).toBe('culture');
		expect(getRoturierPhaseForTurn(1)).toBe('culture');
		expect(getRoturierPhaseForTurn(2)).toBe('recolte');
		expect(getRoturierPhaseForTurn(3)).toBe('culture');
		expect(getRoturierPhaseForTurn(4)).toBe('recolte');
		expect(getRoturierPhaseForTurn(101)).toBe('culture');
		expect(getRoturierPhaseForTurn(102)).toBe('recolte');

		setRoturierCycleEnabled(false);
		appState.update((state) => ({
			...state,
			roturierCycleEnabled: true,
			roturierPhase: 'culture'
		}));
		resetRoturierShowcase();
		syncRoturierPhaseForTurn(1);
		expect(get(appState).roturierPhase).toBe('culture');
		expect(get(roturierShowcase).visible).toBe(false);

		syncRoturierPhaseForTurn(2);
		expect(get(appState).roturierPhase).toBe('recolte');
		expect(get(roturierShowcase).visible).toBe(true);

		syncRoturierPhaseForTurn(3);
		expect(get(appState).roturierPhase).toBe('culture');
		expect(get(roturierShowcase).visible).toBe(true);
	});

	it('maps Recolte titles to the first five even turn boundaries', () => {
		expect(getRoturierRecolteTitleKey(2)).toBe('recolte_title_1');
		expect(getRoturierRecolteTitleKey(4)).toBe('recolte_title_2');
		expect(getRoturierRecolteTitleKey(6)).toBe('recolte_title_3');
		expect(getRoturierRecolteTitleKey(8)).toBe('recolte_title_4');
		expect(getRoturierRecolteTitleKey(10)).toBe('recolte_title_5');
		expect(getRoturierRecolteTitleKey(12)).toBe('recolte');
	});
});
