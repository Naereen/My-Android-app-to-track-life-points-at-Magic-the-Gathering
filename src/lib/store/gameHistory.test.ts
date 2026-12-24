import { beforeEach, describe, expect, it } from 'vitest';
import { get } from 'svelte/store';
import { vi } from 'vitest';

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
import {
	addGameHistoryEntry,
	clearGameHistory,
	gameHistory,
	withGameHistoryRestore
} from './gameHistory';
import { restoreGameHistoryToEntry, undoLastGameHistoryEntry } from './gameHistoryRestore';
import {
	players,
	setCommanderDamage,
	setPlayerLifeAbsolute,
	setPlayerPoison,
	setPlayerStatusBoolean,
	setPlayerStatusNumeric
} from './player';
import { resetResources, resourceCounter, setResource } from './resources';

const makePlayer = (id: number): App.Player.Data =>
	({
		id,
		lifeTotal: 20,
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

describe('game history snapshots', () => {
	beforeEach(() => {
		clearGameHistory();
		players.set([makePlayer(1), makePlayer(2)]);
	});

	it('merges rapid life edits into one entry and can undo them', () => {
		setPlayerLifeAbsolute(1, 19);
		setPlayerLifeAbsolute(1, 18);

		expect(get(gameHistory)).toHaveLength(1);
		expect(get(gameHistory)[0].payload).toMatchObject({ from: 20, to: 18 });
		expect(undoLastGameHistoryEntry()).toBe(true);
		expect(get(players)[0].lifeTotal).toBe(20);
	});

	it('restores a selected history snapshot without recording restore events', () => {
		setPlayerLifeAbsolute(1, 17);
		const entry = get(gameHistory)[0];
		setPlayerLifeAbsolute(1, 15);

		withGameHistoryRestore(() => {
			expect(restoreGameHistoryToEntry(entry.id)).toBe(true);
		});

		expect(get(players)[0].lifeTotal).toBe(15);
		expect(get(gameHistory)).toHaveLength(1);
	});

	it('returns false when undo or restore has no usable entry', () => {
		expect(undoLastGameHistoryEntry()).toBe(false);
		expect(restoreGameHistoryToEntry('missing-entry')).toBe(false);
	});

	it('undoes poison changes back to zero', () => {
		setPlayerPoison(1, 7);
		expect(undoLastGameHistoryEntry()).toBe(true);
		expect(get(players)[0].poison).toBe(0);
	});

	it('undoes boolean and numeric status changes', () => {
		setPlayerStatusBoolean(1, 'monarch', true);
		expect(undoLastGameHistoryEntry()).toBe(true);
		expect(get(players)[0].statusEffects?.monarch).toBe(false);

		setPlayerStatusNumeric(1, 'energy', 4);
		expect(undoLastGameHistoryEntry()).toBe(true);
		expect(get(players)[0].statusEffects?.energy).toBe(0);
	});

	it('undoes commander damage to the original source', () => {
		setCommanderDamage(1, 2, 5);
		expect(undoLastGameHistoryEntry()).toBe(true);
		expect(get(players)[0].lifeTotal).toBe(20);
		expect(get(players)[0].statusEffects?.commanderDamageBySource?.[1]?.[0]).toBe(0);
	});

	it('preserves infinite life totals in game-reset snapshots without structuredClone', () => {
		setPlayerLifeAbsolute(1, Infinity);
		const originalStructuredClone = globalThis.structuredClone;
		vi.stubGlobal('structuredClone', undefined);
		try {
			addGameHistoryEntry({
				playerId: 0,
				playerName: '',
				kind: 'gameRestart',
				payload: {
					beforePlayers: get(players).map((player) => ({ ...player }))
				}
			});
			expect(undoLastGameHistoryEntry()).toBe(true);
			expect(get(players)[0].lifeTotal).toBe(Infinity);
		} finally {
			globalThis.structuredClone = originalStructuredClone;
			vi.unstubAllGlobals();
		}
	});

	it('undoes resource resets and resource increments', () => {
		setResource('storm', 3);
		expect(undoLastGameHistoryEntry()).toBe(true);
		expect(get(resourceCounter).storm).toBe(0);

		setResource('storm', 2);
		resetResources();
		expect(undoLastGameHistoryEntry()).toBe(true);
		expect(get(resourceCounter).storm).toBe(2);
	});
});
