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
import { clearGameHistory, gameHistory, withGameHistoryRestore } from './gameHistory';
import { restoreGameHistoryToEntry, undoLastGameHistoryEntry } from './gameHistoryRestore';
import { players, setPlayerLifeAbsolute } from './player';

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
});
