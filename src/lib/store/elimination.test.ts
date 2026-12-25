import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';

const gameplaySound = vi.hoisted(() => vi.fn());

vi.mock('$lib/utils/gameplaySound', () => ({
	playGameplaySound: gameplaySound,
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

vi.mock('$lib/utils/haptics', () => ({ vibrate: vi.fn() }));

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
import { appState, nextTurn, prevTurn } from './appState';
import {
	setCommanderDamage,
	setPlayerPartnerMode,
	isPartnerModeEnabledForPlayer,
	setPlayerLifeAbsolute,
	setPlayerPoison,
	setPlayerStatusBoolean,
	players
} from './player';
import { clearGameHistory } from './gameHistory';

const makePlayer = (id: number, lifeTotal = 40): App.Player.Data =>
	({
		id,
		lifeTotal,
		playerName: `Player ${id}`,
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
	}) as App.Player.Data;

describe('game elimination rules', () => {
	beforeEach(() => {
		clearGameHistory();
		appSettings.update((settings) => ({
			...settings,
			playerCount: 4,
			startingLifeTotal: 40,
			allowNegativeLife: false,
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
			currentTurn: 0,
			turnCount: 1,
			startingPlayerIndex: 0
		});
		players.set([makePlayer(1), makePlayer(2), makePlayer(3), makePlayer(4)]);
	});

	it('eliminates a player with zero life and skips it during forward turns', () => {
		setPlayerLifeAbsolute(2, 0);

		nextTurn();

		expect(get(appState).currentTurn).toBe(2);
		expect(get(players)[1].isDead).toBe(false);
	});

	it('skips poison-eliminated players', () => {
		setPlayerPoison(2, 10);

		nextTurn();

		expect(get(appState).currentTurn).toBe(2);
	});

	it('skips players explicitly marked K.O.', () => {
		setPlayerStatusBoolean(2, 'ko', true);

		nextTurn();

		expect(get(appState).currentTurn).toBe(2);
	});

	it('skips reverse as well as forward over eliminated players', () => {
		setPlayerPoison(4, 10);
		appState.update((state) => ({ ...state, currentTurn: 0 }));

		prevTurn();

		expect(get(appState).currentTurn).toBe(2);
	});

	it('treats 21 commander damage from one source as lethal', () => {
		setCommanderDamage(2, 1, 21);

		nextTurn();

		expect(get(appState).currentTurn).toBe(2);
	});

	it('sets no current player when every seat is eliminated', () => {
		setPlayerPoison(1, 10);
		setPlayerPoison(2, 10);
		setPlayerPoison(3, 10);
		setPlayerPoison(4, 10);

		nextTurn();

		expect(get(appState).currentTurn).toBe(-1);
	});

	it('keeps incrementing rounds when the starting seat is eliminated', () => {
		setPlayerPoison(1, 10);

		nextTurn();
		expect(get(appState).turnCount).toBe(1);

		nextTurn();
		nextTurn();
		nextTurn();

		expect(get(appState).currentTurn).toBe(1);
		expect(get(appState).turnCount).toBe(2);
	});

	it('does not increment when the starting player is eliminated on Turn 1 before a cycle', () => {
		setPlayerPoison(1, 10);

		nextTurn();

		expect(get(appState).currentTurn).toBe(1);
		expect(get(appState).turnCount).toBe(1);
	});

	it('increments exactly once across multiple eliminated seats at the starting boundary', () => {
		setPlayerPoison(1, 10);
		setPlayerPoison(2, 10);

		nextTurn();
		expect(get(appState).currentTurn).toBe(2);
		expect(get(appState).turnCount).toBe(1);

		nextTurn();
		nextTurn();

		expect(get(appState).currentTurn).toBe(2);
		expect(get(appState).turnCount).toBe(2);
	});

	it('handles one alive player and zero alive players without incrementing', () => {
		setPlayerPoison(1, 10);
		setPlayerPoison(2, 10);
		setPlayerPoison(3, 10);

		nextTurn();
		expect(get(appState).currentTurn).toBe(3);
		expect(get(appState).turnCount).toBe(1);

		nextTurn();
		expect(get(appState).currentTurn).toBe(3);
		expect(get(appState).turnCount).toBe(1);

		setPlayerPoison(4, 10);
		nextTurn();
		expect(get(appState).currentTurn).toBe(-1);
		expect(get(appState).turnCount).toBe(1);
	});

	it('restores turn tracking when the starting player is revived', () => {
		setPlayerPoison(1, 10);
		nextTurn();
		nextTurn();
		nextTurn();
		nextTurn();
		expect(get(appState).turnCount).toBe(2);

		setPlayerPoison(1, 0);
		setPlayerLifeAbsolute(1, 40);

		nextTurn();
		nextTurn();
		nextTurn();
		nextTurn();

		expect(get(appState).startingPlayerIndex).toBe(0);
		expect(get(appState).turnCount).toBeGreaterThanOrEqual(2);
	});

	it('tracks partner damage separately and merges it when partner mode is disabled', () => {
		setPlayerPartnerMode(1, true);
		expect(isPartnerModeEnabledForPlayer(1)).toBe(true);

		setCommanderDamage(2, 1, 3, 1);
		expect(get(players)[1].statusEffects?.commanderDamageBySource?.[0]).toEqual([0, 3]);

		setPlayerPartnerMode(1, false);
		expect(isPartnerModeEnabledForPlayer(1)).toBe(false);
		expect(get(players)[1].statusEffects?.commanderDamageBySource?.[0]).toEqual([0, 0]);
		expect(get(players)[1].lifeTotal).toBe(40);
	});
});
