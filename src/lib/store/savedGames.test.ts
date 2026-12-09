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
});
