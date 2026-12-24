import { beforeEach, describe, expect, it } from 'vitest';
import { get } from 'svelte/store';
import { clearSavedGames, recordCompletedGame, savedGames } from './savedGames';

const makeGame = (timestamp: number) => ({
	timestamp,
	startTimestamp: timestamp - 600_000,
	durationSeconds: 600,
	playerCount: 4,
	startingLife: 40,
	startingPlayerIndex: 0,
	endingTurnCount: 3,
	playerStats: [{ name: 'Player 1', lifeAtEnd: 12, turnSeconds: 240 }],
	winnerIndex: 0
});

describe('completed game records', () => {
	beforeEach(() => {
		clearSavedGames();
	});

	it('records completed games with unique ids', () => {
		recordCompletedGame(makeGame(1000));

		const [game] = get(savedGames);
		expect(game).toMatchObject(makeGame(1000));
		expect(game.id).toBeTruthy();
	});

	it('prunes the oldest completed games after the 100-game cap', () => {
		for (let index = 0; index < 101; index++) {
			recordCompletedGame(makeGame(index));
		}

		const games = get(savedGames);
		expect(games).toHaveLength(100);
		expect(games[0].timestamp).toBe(1);
		expect(games[99].timestamp).toBe(100);
	});

	it('clears all completed game records', () => {
		recordCompletedGame(makeGame(1000));
		clearSavedGames();

		expect(get(savedGames)).toEqual([]);
	});

	it('starts empty after clear and accepts zero-duration games', () => {
		clearSavedGames();
		recordCompletedGame(makeGame(0));
		recordCompletedGame({ ...makeGame(1), durationSeconds: 0 });

		expect(get(savedGames)).toHaveLength(2);
		expect(get(savedGames)[1].durationSeconds).toBe(0);
	});

	it('preserves negative life totals and negative turn indexes', () => {
		recordCompletedGame({
			...makeGame(2),
			startingPlayerIndex: -1,
			playerStats: [{ name: 'Defeated', lifeAtEnd: -12, turnSeconds: 0 }]
		});

		expect(get(savedGames)[0]).toMatchObject({
			startingPlayerIndex: -1,
			playerStats: [{ name: 'Defeated', lifeAtEnd: -12, turnSeconds: 0 }]
		});
	});

	it('preserves player count boundaries', () => {
		recordCompletedGame({ ...makeGame(3), playerCount: 1 });
		recordCompletedGame({ ...makeGame(4), playerCount: 8 });

		expect(get(savedGames).map((game) => game.playerCount)).toEqual([1, 8]);
	});

	it('keeps newest insertion order within the cap', () => {
		for (let index = 0; index < 105; index++) recordCompletedGame(makeGame(index));

		const games = get(savedGames);
		expect(games).toHaveLength(100);
		expect(games[0].timestamp).toBe(5);
		expect(games[99].timestamp).toBe(104);
	});

	it('assigns different ids to repeated identical snapshots', () => {
		recordCompletedGame(makeGame(10));
		recordCompletedGame(makeGame(10));

		const [first, second] = get(savedGames);
		expect(first.id).not.toBe(second.id);
	});
});
