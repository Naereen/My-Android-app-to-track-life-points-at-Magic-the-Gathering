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
vi.mock('$lib/utils/haptics', () => ({ vibrate: vi.fn() }));

import { clearGameHistory } from './gameHistory';
import {
	players,
	setCommanderDamage,
	setPlayerStatusBoolean,
	setPlayerStatusNumeric,
	swapPlayersSeats
} from './player';

const makePlayer = (id: number): App.Player.Data =>
	({
		id,
		lifeTotal: 40,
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

describe('player status effects and seat swaps', () => {
	beforeEach(() => {
		clearGameHistory();
		players.set([makePlayer(1), makePlayer(2), makePlayer(3), makePlayer(4)]);
	});

	it('allows only one player to hold Monarch or Initiative', () => {
		setPlayerStatusBoolean(1, 'monarch', true);
		setPlayerStatusBoolean(2, 'monarch', true);

		expect(get(players)[0].statusEffects?.monarch).toBeFalsy();
		expect(get(players)[1].statusEffects?.monarch).toBe(true);

		setPlayerStatusBoolean(3, 'initiative', true);
		expect(get(players)[2].statusEffects?.initiative).toBe(true);
	});

	it('synchronizes the K.O. status with isDead', () => {
		setPlayerStatusBoolean(2, 'ko', true);
		expect(get(players)[1].statusEffects?.ko).toBe(true);
		expect(get(players)[1].isDead).toBe(true);

		setPlayerStatusBoolean(2, 'ko', false);
		expect(get(players)[1].statusEffects?.ko).toBe(false);
		expect(get(players)[1].isDead).toBe(false);
	});

	it('updates numeric status values', () => {
		setPlayerStatusNumeric(1, 'energy', 5);
		setPlayerStatusNumeric(1, 'energy', -3);

		expect(get(players)[0].statusEffects?.energy).toBe(-3);
	});

	it('remaps commander damage when seats are swapped', () => {
		setCommanderDamage(1, 2, 5);
		setCommanderDamage(1, 3, 2);

		swapPlayersSeats(0, 2);

		const player = get(players)[2];
		expect(player.playerName).toBe('Player 1');
		expect(player.statusEffects?.commanderDamageBySource?.[0]).toEqual([2, 0]);
	});

	it('allows numeric statuses to reach zero and remain defined', () => {
		setPlayerStatusNumeric(1, 'energy', 0);
		setPlayerStatusNumeric(2, 'experience', -4);

		expect(get(players)[0].statusEffects?.energy).toBe(0);
		expect(get(players)[1].statusEffects?.experience).toBe(-4);
	});

	it('does not let Monarch or Initiative be duplicated', () => {
		setPlayerStatusBoolean(1, 'monarch', true);
		setPlayerStatusBoolean(2, 'monarch', true);
		setPlayerStatusBoolean(1, 'initiative', true);
		setPlayerStatusBoolean(2, 'initiative', true);

		expect(get(players)[0].statusEffects?.initiative).toBeFalsy();
		expect(get(players)[1].statusEffects?.initiative).toBe(true);
		expect(get(players)[0].statusEffects?.monarch).toBeFalsy();
		expect(get(players)[1].statusEffects?.monarch).toBe(true);
	});

	it('removes K.O. only when explicitly disabled', () => {
		setPlayerStatusBoolean(4, 'ko', true);
		expect(get(players)[3].isDead).toBe(true);
		setPlayerStatusBoolean(4, 'ko', false);
		expect(get(players)[3].isDead).toBe(false);
	});

	it('preserves partner-mode damage slots during repeated updates', () => {
		setCommanderDamage(1, 2, 3, 0);
		setCommanderDamage(1, 2, 5, 1);

		expect(get(players)[0].statusEffects?.commanderDamageBySource?.[1]).toEqual([3, 5]);
	});

	it('swapping the same seat is idempotent', () => {
		const before = get(players);
		swapPlayersSeats(1, 1);
		expect(get(players)).toEqual(before);
	});
});
