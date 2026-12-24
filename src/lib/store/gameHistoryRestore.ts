import { get } from 'svelte/store';
import { appState } from './appState';
import { gameHistory, withGameHistoryRestore, type GameHistoryEntry } from './gameHistory';
import {
	players,
	setCommanderDamage,
	setPlayerCommandTax,
	setPlayerLifeAbsolute,
	setPlayerPoison,
	setPlayerStatusBoolean,
	setPlayerStatusNumeric
} from './player';
import { resourceCounter } from './resources';
import { lifeTotalJsonReplacer, lifeTotalJsonReviver } from '$lib/utils/lifeTotal';

const cloneJsonSafe = <T>(value: T): T => {
	if (typeof structuredClone === 'function') return structuredClone(value);
	return JSON.parse(JSON.stringify(value, lifeTotalJsonReplacer), lifeTotalJsonReviver) as T;
};

const restoreSnapshot = (entry: GameHistoryEntry) => {
	const beforePlayers = entry.payload.beforePlayers;
	const beforeResources = entry.payload.beforeResources;
	const beforeAppState = entry.payload.beforeAppState;

	if (beforePlayers) {
		players.set(cloneJsonSafe(beforePlayers));
	}
	if (beforeResources) {
		resourceCounter.update((current) => ({
			...current,
			...cloneJsonSafe(beforeResources)
		}));
	}
	if (beforeAppState) {
		appState.update((current) => ({
			...current,
			...cloneJsonSafe(beforeAppState)
		}));
	}
};

const reverseEntry = (entry: GameHistoryEntry) => {
	if (entry.kind === 'positiveLife' || entry.kind === 'negativeLife') {
		if (typeof entry.payload.from === 'number') {
			setPlayerLifeAbsolute(entry.playerId, entry.payload.from);
		}
		return;
	}

	if (entry.kind === 'poison') {
		if (typeof entry.payload.from === 'number') {
			setPlayerPoison(entry.playerId, entry.payload.from);
		}
		return;
	}

	if (entry.kind === 'statusBoolean') {
		if (typeof entry.payload.from === 'boolean') {
			setPlayerStatusBoolean(entry.playerId, entry.payload.key ?? '', entry.payload.from);
		}
		return;
	}

	if (entry.kind === 'statusNumeric') {
		if (typeof entry.payload.from === 'number') {
			if (entry.payload.key === 'commandTax') {
				setPlayerCommandTax(
					entry.playerId,
					entry.payload.fromSource ?? entry.payload.from,
					(entry.payload.sourceIndex ?? 1) - 1
				);
				return;
			}
			setPlayerStatusNumeric(entry.playerId, entry.payload.key ?? '', entry.payload.from);
		}
		return;
	}

	if (entry.kind === 'commanderDamage') {
		if (typeof entry.payload.from === 'number' && typeof entry.payload.fromPlayerId === 'number') {
			setCommanderDamage(
				entry.playerId,
				entry.payload.fromPlayerId,
				entry.payload.from,
				(entry.payload.sourceIndex ?? 1) - 1,
				{ updateLifeTotal: true, playSound: false, recordSnapshot: false }
			);
		}
		return;
	}

	if (entry.kind === 'resourceChange') {
		if (typeof entry.payload.from === 'number' && entry.payload.key) {
			resourceCounter.update((current) => ({
				...current,
				[entry.payload.key as App.Resources.Resource]: entry.payload.from as number
			}));
		}
		return;
	}

	if (entry.kind === 'resourceReset') {
		const beforeResources = entry.payload.beforeResources;
		if (beforeResources) {
			resourceCounter.set(
				cloneJsonSafe(beforeResources) as {
					white: number;
					blue: number;
					black: number;
					red: number;
					green: number;
					waste: number;
					storm: number;
				}
			);
		}
		return;
	}

	if (entry.kind === 'turnChange') {
		appState.update((current) => {
			const fromIndex = get(players).findIndex((player) => player.playerName === entry.playerName);
			return {
				...current,
				currentTurn: fromIndex >= 0 ? fromIndex : current.currentTurn,
				turnCount: entry.payload.fromTurn ?? current.turnCount
			};
		});
		return;
	}

	if (entry.kind === 'cycleChange') {
		appState.update((current) => {
			if (entry.payload.key === 'dayNight') {
				return {
					...current,
					dayNightPhase:
						entry.payload.from === 'day' || entry.payload.from === 'night'
							? entry.payload.from
							: current.dayNightPhase
				};
			}
			if (entry.payload.key === 'roturier') {
				return {
					...current,
					roturierPhase:
						entry.payload.from === 'recolte' || entry.payload.from === 'culture'
							? entry.payload.from
							: current.roturierPhase,
					roturierPhaseChanged: true
				};
			}
			return current;
		});
		return;
	}

	if (entry.kind === 'gameRestart') {
		restoreSnapshot(entry);
	}
};

/**
 * Reverses the latest game-history entry and removes it from the log.
 * Restoration writes are suppressed so they do not create a second history event.
 */
export const undoLastGameHistoryEntry = () => {
	const history = get(gameHistory);
	if (history.length === 0) return false;

	const entry = history[history.length - 1];
	withGameHistoryRestore(() => reverseEntry(entry));
	gameHistory.set(history.slice(0, -1));
	return true;
};

/**
 * Restores game state to immediately after the selected history entry.
 * Later entries are reversed in chronological reverse order.
 */
export const restoreGameHistoryToEntry = (entryId: string) => {
	const history = get(gameHistory);
	const index = history.findIndex((entry) => entry.id === entryId);
	if (index < 0) return false;

	withGameHistoryRestore(() => {
		for (let i = history.length - 1; i > index; i--) {
			reverseEntry(history[i]);
		}
	});

	gameHistory.set(history.slice(0, index + 1));
	return true;
};
