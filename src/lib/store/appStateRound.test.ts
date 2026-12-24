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
vi.mock('$lib/utils/haptics', () => ({ vibrate: vi.fn() }));
vi.mock('$lib/utils/gameplaySound', () => ({
	playGameplaySound: vi.fn(),
	playLifeLongStepSound: vi.fn(),
	playLifeTapBurstSound: vi.fn(),
	playPunchSound: vi.fn(),
	playRoosterMorningCall: vi.fn(),
	playWolfNightHowling: vi.fn(),
	playJournalPagesFlipping: vi.fn(),
	playCuttingWood: vi.fn(),
	playEngineRevSound: vi.fn(),
	playRingLevelUpSound: vi.fn(),
	playMaxRingLevelSound: vi.fn(),
	playMaxSpeedSound: vi.fn()
}));

import { appSettings } from './appSettings';
import { appState, setCurrentTurn } from './appState';

describe('turn round boundaries', () => {
	beforeEach(() => {
		appSettings.update((settings) => ({
			...settings,
			playerCount: 4,
			turnTimerEnabled: false
		}));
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

	it('starts turn tracking at one and remembers the initial player', () => {
		setCurrentTurn(1, true);

		expect(get(appState)).toMatchObject({
			currentTurn: 1,
			turnCount: 1,
			startingPlayerIndex: 1
		});
	});

	it('increments the round when forward navigation reaches the starting player', () => {
		setCurrentTurn(1, true);
		setCurrentTurn(2, true);
		setCurrentTurn(3, true);
		setCurrentTurn(0, true);
		setCurrentTurn(1, true);

		expect(get(appState).turnCount).toBe(2);
	});

	it('decrements the round when reverse navigation crosses the starting-player boundary', () => {
		setCurrentTurn(1, true);
		setCurrentTurn(2, true);
		setCurrentTurn(1, true);
		setCurrentTurn(0, false);

		expect(get(appState).turnCount).toBe(1);
	});

	it('does not change turn count for intermediate forward seats', () => {
		setCurrentTurn(1, true);
		setCurrentTurn(2, true);
		setCurrentTurn(3, true);

		expect(get(appState)).toMatchObject({
			currentTurn: 3,
			turnCount: 1,
			startingPlayerIndex: 1
		});
	});

	it('preserves the starting seat and does not decrement below zero', () => {
		setCurrentTurn(2, true);
		appState.update((state) => ({ ...state, turnCount: 0 }));

		setCurrentTurn(1, false);

		expect(get(appState)).toMatchObject({
			currentTurn: 1,
			startingPlayerIndex: 2,
			turnCount: 0
		});
	});

	it('keeps starting-seat information when no current player is active', () => {
		setCurrentTurn(3, true);
		setCurrentTurn(-1, false);

		expect(get(appState)).toMatchObject({
			currentTurn: -1,
			turnCount: 1,
			startingPlayerIndex: 3
		});
	});

	it('keeps turn count at zero when a negative index arrives before a game starts', () => {
		setCurrentTurn(-1, false);

		expect(get(appState)).toMatchObject({
			currentTurn: -1,
			turnCount: 0,
			startingPlayerIndex: null
		});
	});

	it('starts at turn one and stores the first active seat', () => {
		setCurrentTurn(0, true);

		expect(get(appState)).toMatchObject({
			currentTurn: 0,
			turnCount: 1,
			startingPlayerIndex: 0
		});
	});

	it('increments after a forward full circuit and clamps invalid counts upward only', () => {
		appSettings.update((settings) => ({ ...settings, playerCount: 3 }));
		appState.update((state) => ({ ...state, turnCount: 0 }));
		setCurrentTurn(0, true);
		setCurrentTurn(1, true);
		setCurrentTurn(2, true);
		setCurrentTurn(0, true);

		expect(get(appState)).toMatchObject({
			currentTurn: 0,
			turnCount: 2,
			startingPlayerIndex: 0
		});
	});

	it('decrements by one at a reverse 3-player boundary and never below zero', () => {
		appSettings.update((settings) => ({ ...settings, playerCount: 3 }));
		setCurrentTurn(1, true);
		setCurrentTurn(0, false);
		setCurrentTurn(-1, false);
		appState.update((state) => ({ ...state, turnCount: 0 }));
		setCurrentTurn(0, false);

		expect(get(appState).turnCount).toBe(0);
	});

	it('changes active seat without changing turn count for intermediate reverse moves', () => {
		appSettings.update((settings) => ({ ...settings, playerCount: 4 }));
		setCurrentTurn(1, true);
		setCurrentTurn(0, false);
		setCurrentTurn(3, false);

		expect(get(appState)).toMatchObject({
			currentTurn: 3,
			turnCount: 0,
			startingPlayerIndex: 1
		});
	});

	it('force timer reset does not alter round state', () => {
		setCurrentTurn(2, true);
		setCurrentTurn(2, false, true);

		expect(get(appState)).toMatchObject({
			currentTurn: 2,
			turnCount: 1,
			startingPlayerIndex: 2
		});
	});
});
