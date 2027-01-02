import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as cryptoRandom from '$lib/utils/cryptoRandom';

const {
	playFirstPlayerSelectionSound,
	playGameplaySound,
	playLifeLongStepSound,
	playLifeTapBurstSound,
	playPunchSound,
	stopFirstPlayerSelectionSound
} = vi.hoisted(() => ({
	playFirstPlayerSelectionSound: vi.fn(),
	playGameplaySound: vi.fn(),
	playLifeLongStepSound: vi.fn(),
	playLifeTapBurstSound: vi.fn(),
	playPunchSound: vi.fn(),
	stopFirstPlayerSelectionSound: vi.fn()
}));
const fetchMock = vi.fn();

const storage = new Map<string, string>();
vi.stubGlobal('localStorage', {
	getItem: (key: string) => storage.get(key) ?? null,
	setItem: (key: string, value: string) => {
		storage.set(key, value);
	},
	removeItem: (key: string) => {
		storage.delete(key);
	},
	clear: () => {
		storage.clear();
	}
});
vi.stubGlobal('fetch', fetchMock);

vi.mock('svelte-i18n', () => {
	const createStore = <T>(value: T) => ({
		subscribe: (run: (value: T) => void) => {
			run(value);
			return () => undefined;
		}
	});

	return {
		__esModule: true,
		_: createStore((key: string) => key),
		locale: createStore('en'),
		register: vi.fn(),
		init: vi.fn(),
		getLocaleFromNavigator: vi.fn(() => 'en')
	};
});

vi.mock('$lib/utils/gameplaySound', () => ({
	playFirstPlayerSelectionSound,
	playGameplaySound,
	playLifeLongStepSound,
	playLifeTapBurstSound,
	playPunchSound,
	stopFirstPlayerSelectionSound,
	playEngineRevSound: vi.fn(),
	playRingLevelUpSound: vi.fn(),
	playMaxRingLevelSound: vi.fn(),
	playMaxSpeedSound: vi.fn(),
	playRoosterMorningCall: vi.fn(),
	playWolfNightHowling: vi.fn(),
	playJournalPagesFlipping: vi.fn(),
	playCuttingWood: vi.fn()
}));

import { get } from 'svelte/store';
import { appSettings } from './appSettings';
import { appState, setDayNightCycleEnabled, setRoturierCycleEnabled } from './appState';
import { clearGameHistory, gameHistory } from './gameHistory';
import { lifeHistory } from './lifeHistory';
import {
	applyCommanderCombatDamage,
	assignRandomTreacheryForGame,
	detectWinnerIndex,
	dismissFirstPlayerTouchSelection,
	firstPlayerTouchSelection,
	getNextStartingPlayerChoice,
	manageLifeTotal,
	players,
	registerFirstPlayerSelectionTouch,
	recordPlayerBreakingGlassRoot,
	releaseFirstPlayerSelectionTouch,
	resetLifeTotals,
	startFirstPlayerTouchSelectionRound,
	setCommanderDamage,
	setPlayerCommandTax,
	setPlayerLifeAbsolute,
	setPlayerLifeTotal,
	setPlayerPoison,
	setPlayerStatusBoolean,
	setPlayerUsualToken,
	adjustPlayerUsualToken,
	clearDayNightStatus
} from './player';
import { savedGames } from './savedGames';
import { activeFunMessages, funMessage, triggerFunMessage } from './funMessages';
import { resetTurnTimeStats, turnTimeStats } from './turnTimeStats';
import { restoreGameHistoryToEntry, undoLastGameHistoryEntry } from './gameHistoryRestore';

describe('game reset state', () => {
	beforeEach(() => {
		dismissFirstPlayerTouchSelection();
		localStorage.clear();
		fetchMock.mockReset();
		playGameplaySound.mockReset();
		playLifeLongStepSound.mockReset();
		playLifeTapBurstSound.mockReset();
		clearGameHistory();
		lifeHistory.set([]);
		savedGames.set([]);
		resetTurnTimeStats();
		appSettings.set({
			playerCount: 2,
			onePlayerMode: false,
			startingLifeTotal: 20,
			customStartingLifeTotal: 60,
			customRandomNumber: 20,
			allowNegativeLife: false,
			commanderDragEnabled: false,
			preventScreenSleep: true,
			fourPlayerLayout: 'matrix',
			threePlayerLayout: 'classic',
			fivePlayerLayout: 'classic',
			sixPlayerLayout: 'one',
			eightPlayerLayout: 'classic',
			hapticsEnabled: false,
			soundEffectsEnabled: true,
			funMessagesEnabled: true,
			showLifeChangeHistory: true,
			dangerFlamesEnabled: true,
			poisonBubblesEnabled: true,
			locale: 'en',
			enableCurrentPlayerGlow: true,
			showNextPlayerButton: true,
			showResourcesButton: true,
			showRandomizerButton: true,
			showEmblemMenu: true,
			showVanguardMenu: true,
			showTreacheryMenu: true,
			vanguardModeEnabled: false,
			treacheryModeEnabled: false,
			shogunVariantEnabled: false,
			showBountyMenu: false,
			bountyModeEnabled: false,
			vanguardDraftThree: false,
			showGameHistoryMenu: true,
			showPlanechaseMenu: false,
			showArchenemyMenu: false,
			enableAcornMode: false,
			enableTicketMode: false,
			trackUsualTokens: false,
			enableRoturierMode: false,
			underlineSixAndNine: false,
			breakingGlassEffect: false,
			breakingGlassMode: 'fade',
			breakingGlassMinDamage: 1,
			turnTimerEnabled: false,
			turnTimerDuration: 120,
			turnTimerSound: false,
			globalGameTimerEnabled: false,
			globalGameTimerDuration: 0,
			isStreamMode: false,
			remoteServerUrl: '',
			useWeightedStartingPlayer: false,
			requireTouchBeforeRandomStart: false,
			startingPlayerProbabilities: [50, 50, 0, 0, 0, 0, 0, 0]
		});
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
		players.set([
			{
				id: 1,
				lifeTotal: 20,
				playerName: 'Player 1',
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
				lifeTotal: 20,
				playerName: 'Player 2',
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
			}
		]);
	});

	it('stores and clamps per-player usual token counts', () => {
		setPlayerUsualToken(1, 'treasure', 3);
		setPlayerUsualToken(1, 'blood', -2);
		expect(get(players)[0].usualTokens).toMatchObject({ treasure: 3, blood: 0 });

		setPlayerUsualToken(1, 'treasure', Number.NaN);
		expect(get(players)[0].usualTokens?.treasure).toBe(3);
	});

	it('applies rapid plus and minus adjustments from the latest store value', () => {
		adjustPlayerUsualToken(1, 'treasure', 1);
		adjustPlayerUsualToken(1, 'treasure', 1);
		adjustPlayerUsualToken(1, 'treasure', -1);
		expect(get(players)[0].usualTokens?.treasure).toBe(1);

		adjustPlayerUsualToken(1, 'treasure', -1);
		adjustPlayerUsualToken(1, 'treasure', -1);
		expect(get(players)[0].usualTokens?.treasure).toBe(0);
	});

	it('clears usual token counts when resetting the game', async () => {
		setPlayerUsualToken(1, 'treasure', 4);
		await resetLifeTotals(true);
		expect(get(players)[0].usualTokens).toEqual({});
	});

	it('compresses nineteen rapid life taps into one big-damage message', () => {
		vi.useFakeTimers();
		try {
			funMessage.set(null);
			for (let i = 0; i < 19; i++) {
				manageLifeTotal('subtract', 2, 1);
			}
			vi.advanceTimersByTime(700);

			expect(get(funMessage)?.event).toBe('bigLifeDamage');
			expect(get(funMessage)?.playerId).toBe(2);
		} finally {
			vi.useRealTimers();
		}
	});

	it('keeps simultaneous losing and winning messages separate', () => {
		activeFunMessages.set([]);
		triggerFunMessage('ko', 2);
		triggerFunMessage('victory', 1);

		const messages = get(activeFunMessages);
		expect(messages).toHaveLength(2);
		expect(messages.find((message) => message.playerId === 2)?.event).toBe('ko');
		expect(messages.find((message) => message.playerId === 1)?.event).toBe('victory');
	});

	it('compresses rapid commander damage taps into one fun-message event', () => {
		vi.useFakeTimers();
		try {
			funMessage.set(null);
			for (let i = 0; i < 5; i++) {
				applyCommanderCombatDamage(2, 1, 1);
			}
			vi.advanceTimersByTime(700);

			expect(get(funMessage)?.event).toBe('commanderDamage');
			expect(get(funMessage)?.playerId).toBe(2);
		} finally {
			vi.useRealTimers();
		}
	});

	it('detects one surviving player and treats multiple survivors as a draw candidate', () => {
		players.update((current) =>
			current.map((player, index) => ({
				...player,
				lifeTotal: index === 0 ? 12 : 0
			}))
		);
		expect(detectWinnerIndex(2)).toBe(0);

		players.update((current) =>
			current.map((player) => ({
				...player,
				lifeTotal: 20,
				isDead: false
			}))
		);
		expect(detectWinnerIndex(2)).toBeNull();
	});

	it('treats lethal commander damage as elimination when detecting a winner', () => {
		setCommanderDamage(1, 2, 21);

		expect(detectWinnerIndex(2)).toBe(1);
	});

	it('uses the configured poison limit when detecting a winner', () => {
		setPlayerPoison(1, 10);

		expect(detectWinnerIndex(2)).toBe(1);

		appSettings.update((settings) => ({ ...settings, startingLifeTotal: 30 }));
		setPlayerPoison(1, 10);

		expect(detectWinnerIndex(2)).toBeNull();
	});

	it('treats explicit elimination as a loss when detecting a winner', () => {
		players.update((current) =>
			current.map((player, index) => ({
				...player,
				isDead: index === 0
			}))
		);

		expect(detectWinnerIndex(2)).toBe(1);
	});

	it('makes the loser start the next 2-player game', () => {
		expect(getNextStartingPlayerChoice(0)).toBe(1);
		expect(getNextStartingPlayerChoice(1)).toBe(0);
		expect(getNextStartingPlayerChoice(null)).toBe(2);
	});

	it('disables day/night cycling when a game is reset', async () => {
		setDayNightCycleEnabled(true);
		expect(get(appState).dayNightCycleEnabled).toBe(true);

		await resetLifeTotals(true);

		expect(get(appState).dayNightCycleEnabled).toBe(false);
		expect(get(appState).dayNightPhase).toBe('day');
	});

	it('clearing day/night status leaves the Roturier cycle enabled', () => {
		setDayNightCycleEnabled(true);
		setRoturierCycleEnabled(true);

		clearDayNightStatus();

		expect(get(appState).dayNightCycleEnabled).toBe(false);
		expect(get(appState).roturierCycleEnabled).toBe(true);
		expect(get(appState).roturierPhase).toBe('culture');
	});

	it('toggling each shared status boolean does not change the other cycle', () => {
		setDayNightCycleEnabled(false);
		setRoturierCycleEnabled(true);

		setPlayerStatusBoolean(1, 'dayNight', true);

		expect(get(appState).dayNightCycleEnabled).toBe(true);
		expect(get(appState).roturierCycleEnabled).toBe(true);

		setPlayerStatusBoolean(1, 'roturier', false);

		expect(get(appState).dayNightCycleEnabled).toBe(true);
		expect(get(appState).roturierCycleEnabled).toBe(false);
	});

	it('can toggle a status without playing a gameplay sound', () => {
		playGameplaySound.mockReset();

		setPlayerStatusBoolean(1, 'roturier', true, {
			showCycleAnimation: false,
			playSound: false
		});

		expect(playGameplaySound).not.toHaveBeenCalled();
		expect(get(appState).roturierCycleEnabled).toBe(false);
		expect(get(players)[0].statusEffects?.roturier).toBe(true);
	});

	it('remembers four distinct breaking-glass roots per player', () => {
		players.update((currentPlayers) =>
			currentPlayers.map((player) => ({ ...player, breakingGlassRoots: [] }))
		);
		for (const playerId of [1, 2]) {
			for (let i = 0; i < 4; i++) {
				recordPlayerBreakingGlassRoot(playerId, 10 + i * 20, 15 + i * 15, i + 1);
			}
		}

		expect(get(players)[0].breakingGlassRoots).toHaveLength(4);
		expect(get(players)[1].breakingGlassRoots).toHaveLength(4);
		expect(get(players)[0].breakingGlassRoots?.[0]).toMatchObject({ xPct: 10, yPct: 15, stage: 1 });
	});

	it('levels only the root that receives repeated hits', () => {
		players.update((currentPlayers) =>
			currentPlayers.map((player) => ({ ...player, breakingGlassRoots: [] }))
		);
		recordPlayerBreakingGlassRoot(1, 20, 20, 20);
		recordPlayerBreakingGlassRoot(1, 22, 22, 20);
		recordPlayerBreakingGlassRoot(1, 70, 70, 20);

		const roots = get(players)[0].breakingGlassRoots ?? [];
		expect(roots).toHaveLength(2);
		expect(roots.find((root) => root.xPct === 22)).toMatchObject({ stage: 2 });
		expect(roots.find((root) => root.xPct === 70)).toMatchObject({ stage: 1 });
	});

	it('tracks breaking-glass damage independently for each player', () => {
		setPlayerLifeAbsolute(1, 40);
		setPlayerLifeAbsolute(2, 40);
		setPlayerLifeAbsolute(1, 37);
		manageLifeTotal('subtract', 2, 2);

		expect(get(players)[0].breakingGlassDamage).toBe(3);
		expect(get(players)[1].breakingGlassDamage).toBe(2);
	});

	it('resets a player breaking-glass level after three seconds of inactivity', () => {
		vi.useFakeTimers();
		try {
			setPlayerLifeAbsolute(1, 40);
			setPlayerLifeAbsolute(1, 32);
			expect(get(players)[0].breakingGlassDamage).toBe(8);

			vi.advanceTimersByTime(2999);
			expect(get(players)[0].breakingGlassDamage).toBe(8);
			vi.advanceTimersByTime(1);
			expect(get(players)[0].breakingGlassDamage).toBe(0);
		} finally {
			vi.useRealTimers();
		}
	});

	it('keeps large life totals through taps and commander damage', () => {
		setPlayerLifeAbsolute(1, 100000);
		manageLifeTotal('add', 1);
		applyCommanderCombatDamage(1, 2, 2);
		expect(get(players)[0].lifeTotal).toBe(99999);
		setCommanderDamage(1, 2, 3);
		expect(get(players)[0].lifeTotal).toBe(99998);
	});

	it('plays directional life sounds for manual absolute life edits', () => {
		setPlayerLifeAbsolute(1, 17);
		expect(playLifeTapBurstSound).toHaveBeenCalledWith(3, 'damage');

		playLifeTapBurstSound.mockReset();
		setPlayerLifeAbsolute(1, 24);
		expect(playLifeTapBurstSound).toHaveBeenCalledWith(7, 'heal');

		playLifeTapBurstSound.mockReset();
		setPlayerLifeAbsolute(1, 24);
		expect(playLifeTapBurstSound).not.toHaveBeenCalled();
	});

	it('keeps infinity unchanged by taps and commander damage until manually reset', () => {
		setPlayerLifeAbsolute(1, Infinity);
		manageLifeTotal('subtract', 1);
		applyCommanderCombatDamage(1, 2, 2);
		setCommanderDamage(1, 2, 3);
		expect(get(players)[0].lifeTotal).toBe(Infinity);
		expect(get(players)[0].tempLifeDiff).toBe(0);
		setPlayerLifeAbsolute(1, 42);
		expect(get(players)[0].lifeTotal).toBe(42);
	});

	it('uses safe integer limits and preserves the existing negative-life policy', () => {
		setPlayerLifeAbsolute(1, Number.MAX_SAFE_INTEGER);
		manageLifeTotal('add', 1);
		expect(get(players)[0].lifeTotal).toBe(Number.MAX_SAFE_INTEGER);
		setPlayerLifeAbsolute(1, -10000);
		expect(get(players)[0].lifeTotal).toBe(-10000);
		manageLifeTotal('subtract', 1);
		expect(get(players)[0].lifeTotal).toBe(-10001);
	});

	it('rejects non-finite life and poison updates', () => {
		setPlayerLifeAbsolute(1, 20);
		setPlayerLifeTotal(1, Number.NaN);
		manageLifeTotal('add', 1, Number.POSITIVE_INFINITY);
		setPlayerPoison(1, Number.NaN);

		expect(get(players)[0].lifeTotal).toBe(20);
		expect(get(players)[0].poison).toBe(0);
	});

	it('applies manual commander edits to both counters and life total', () => {
		setCommanderDamage(1, 2, 3);

		const [player] = get(players);
		expect(player.lifeTotal).toBe(17);
		expect(player.tempLifeDiff).toBe(-3);
		expect(player.statusEffects?.commanderDamageBySource?.[1]).toEqual([3, 0]);

		const history = get(gameHistory);
		expect(history).toHaveLength(1);
		expect(history[0]).toMatchObject({
			playerId: 1,
			kind: 'commanderDamage',
			payload: {
				fromPlayerId: 2,
				sourceIndex: 1,
				from: 0,
				to: 3,
				lifeDelta: -3
			}
		});
	});

	it('restores life when manual commander edits reduce tracked damage', () => {
		setCommanderDamage(1, 2, 5);
		setCommanderDamage(1, 2, 2);

		const [player] = get(players);
		expect(player.lifeTotal).toBe(18);
		expect(player.tempLifeDiff).toBe(-2);
		expect(player.statusEffects?.commanderDamageBySource?.[1]).toEqual([2, 0]);
	});

	it('applies commander combat damage to both commander counters and life total', () => {
		applyCommanderCombatDamage(1, 2, 1);
		applyCommanderCombatDamage(1, 2, 1);

		const [player] = get(players);
		expect(player.lifeTotal).toBe(18);
		expect(player.tempLifeDiff).toBe(-2);
		expect(player.statusEffects?.commanderDamageBySource?.[1]).toEqual([2, 0]);

		const history = get(gameHistory);
		expect(history).toHaveLength(1);
		expect(history[0]).toMatchObject({
			playerId: 1,
			kind: 'commanderDamage',
			payload: {
				fromPlayerId: 2,
				sourceIndex: 1,
				from: 0,
				to: 2,
				lifeDelta: -2
			}
		});
	});

	it('still assigns treachery roles when the catalog request fails', async () => {
		fetchMock.mockRejectedValueOnce(new Error('network down'));
		appSettings.update((settings) => ({
			...settings,
			playerCount: 4,
			treacheryModeEnabled: true
		}));
		players.set(
			Array.from({ length: 4 }, (_, index) => ({
				id: index + 1,
				lifeTotal: 20,
				playerName: `Player ${index + 1}`,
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
			}))
		);

		await assignRandomTreacheryForGame();

		for (const player of get(players).slice(0, 4)) {
			expect(player.treacheryRole).toBeTruthy();
			expect(player.treacheryCard).toBeNull();
			expect(player.treacherySeen).toBe(false);
		}
	});

	it('records the ending turn count for completed games when turns were tracked', async () => {
		lifeHistory.set([
			{
				timestamp: 1_000,
				players: [
					{ id: 1, name: 'Player 1', color: '#38bdf8', life: 20 },
					{ id: 2, name: 'Player 2', color: '#f472b6', life: 20 }
				]
			},
			{
				timestamp: 9_000,
				players: [
					{ id: 1, name: 'Player 1', color: '#38bdf8', life: 12 },
					{ id: 2, name: 'Player 2', color: '#f472b6', life: 0 }
				]
			}
		]);
		turnTimeStats.set({
			playerSeconds: [34, 21, 0, 0, 0, 0, 0, 0],
			currentTurnStartMs: null,
			currentPlayerIndex: null
		});
		appState.set({
			...get(appState),
			currentTurn: 0,
			turnCount: 4,
			startingPlayerIndex: 0
		});

		await resetLifeTotals(true);

		expect(get(savedGames)).toHaveLength(1);
		expect(get(savedGames)[0]).toMatchObject({
			durationSeconds: 8,
			startingPlayerIndex: 0,
			endingTurnCount: 4,
			winnerIndex: 0,
			playerStats: [
				{ name: 'Player 1', lifeAtEnd: 12, turnSeconds: 34 },
				{ name: 'Player 2', lifeAtEnd: 0, turnSeconds: 21 }
			]
		});
	});

	it('does not record an ending turn count when the next turn button was never used', async () => {
		lifeHistory.set([
			{
				timestamp: 2_000,
				players: [
					{ id: 1, name: 'Player 1', color: '#38bdf8', life: 20 },
					{ id: 2, name: 'Player 2', color: '#f472b6', life: 20 }
				]
			},
			{
				timestamp: 6_000,
				players: [
					{ id: 1, name: 'Player 1', color: '#38bdf8', life: 0 },
					{ id: 2, name: 'Player 2', color: '#f472b6', life: 7 }
				]
			}
		]);

		await resetLifeTotals(true);

		expect(get(savedGames)).toHaveLength(1);
		expect(get(savedGames)[0]?.endingTurnCount).toBeNull();
	});

	it('resets the simultaneous first-player touch round when a touch is released early', () => {
		appSettings.update((settings) => ({
			...settings,
			playerCount: 3,
			requireTouchBeforeRandomStart: true
		}));
		startFirstPlayerTouchSelectionRound();

		registerFirstPlayerSelectionTouch(1, 11);
		expect(Object.keys(get(firstPlayerTouchSelection).activePointersByPlayerId)).toHaveLength(1);

		releaseFirstPlayerSelectionTouch(11);
		expect(get(firstPlayerTouchSelection).activePointersByPlayerId).toEqual({});
		expect(get(firstPlayerTouchSelection).phase).toBe('collecting');

		dismissFirstPlayerTouchSelection();
	});

	it('does not start the touch round when touch confirmation is disabled', () => {
		appSettings.update((settings) => ({
			...settings,
			playerCount: 3,
			requireTouchBeforeRandomStart: false
		}));

		const started = startFirstPlayerTouchSelectionRound();

		expect(started).toBe(false);
		expect(get(firstPlayerTouchSelection).phase).toBe('idle');
	});

	it('selects exactly one winner after all required simultaneous touches are registered', () => {
		vi.useFakeTimers();
		const randomIntSpy = vi
			.spyOn(cryptoRandom, 'secureRandomInt')
			.mockImplementation((min, max) => {
				if (min === 0 && max === 2) return 0;
				if (min === 0 && max === 2500) return 0;
				return min;
			});

		appSettings.update((settings) => ({
			...settings,
			playerCount: 3,
			requireTouchBeforeRandomStart: true
		}));
		players.set([
			{
				id: 1,
				lifeTotal: 20,
				playerName: 'Player 1',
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
				lifeTotal: 20,
				playerName: 'Player 2',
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
			},
			{
				id: 3,
				lifeTotal: 20,
				playerName: 'Player 3',
				color: 'red',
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

		startFirstPlayerTouchSelectionRound();
		registerFirstPlayerSelectionTouch(1, 101);
		registerFirstPlayerSelectionTouch(2, 102);
		registerFirstPlayerSelectionTouch(3, 103);

		expect(get(firstPlayerTouchSelection).phase).toBe('animating');

		vi.advanceTimersByTime(3000);

		const selectionState = get(firstPlayerTouchSelection);
		expect(selectionState.phase).toBe('winner');
		expect(selectionState.winnerPlayerId).toBe(1);
		expect(get(players).filter((player) => player.isFirst)).toHaveLength(1);
		expect(get(players)[0].isFirst).toBe(true);

		randomIntSpy.mockRestore();
		vi.useRealTimers();
		dismissFirstPlayerTouchSelection();
	});

	it('undoes the latest life change and restores a selected history point', () => {
		clearGameHistory();
		players.update((current) =>
			current.map((player, index) =>
				index === 0
					? {
							...player,
							lifeTotal: 20,
							playerName: 'Player 1'
						}
					: player
			)
		);

		setPlayerLifeAbsolute(1, 19);
		setPlayerLifeAbsolute(1, 21);

		expect(get(players)[0].lifeTotal).toBe(21);
		expect(undoLastGameHistoryEntry()).toBe(true);
		expect(get(players)[0].lifeTotal).toBe(19);
		expect(get(gameHistory)).toHaveLength(1);

		setPlayerLifeAbsolute(1, 21);
		const selectedEntry = get(gameHistory)[0];
		setPlayerLifeAbsolute(1, 22);

		expect(restoreGameHistoryToEntry(selectedEntry.id)).toBe(true);
		expect(get(players)[0].lifeTotal).toBe(19);
		expect(get(gameHistory)).toHaveLength(1);
	});

	it('factorizes rapid life changes into one history entry', () => {
		clearGameHistory();
		players.update((current) =>
			current.map((player, index) =>
				index === 0
					? {
							...player,
							lifeTotal: 20
						}
					: player
			)
		);

		setPlayerLifeAbsolute(1, 19);
		setPlayerLifeAbsolute(1, 18);
		setPlayerLifeAbsolute(1, 17);

		expect(get(gameHistory)).toHaveLength(1);
		expect(get(gameHistory)[0].payload).toMatchObject({ from: 20, to: 17 });
	});

	it('undoes source-specific commander tax history', () => {
		clearGameHistory();
		setPlayerCommandTax(1, 2, 0);
		setPlayerCommandTax(1, 3, 0);

		expect(undoLastGameHistoryEntry()).toBe(true);
		expect(get(players)[0].statusEffects?.commandTaxBySource).toEqual([2, 0]);
		expect(get(gameHistory)).toHaveLength(1);
	});
});
