import { persist } from './persist';
import { generateUUID } from '$lib/utils/uuid';
import { get } from 'svelte/store';
import { lifeTotalJsonReviver } from '$lib/utils/lifeTotal';

export type GameHistoryEntryKind =
	| 'positiveLife'
	| 'negativeLife'
	| 'poison'
	| 'statusBoolean'
	| 'statusNumeric'
	| 'commanderDamage'
	| 'resourceChange'
	| 'resourceReset'
	| 'turnChange'
	| 'cycleChange'
	| 'gameRestart'
	| 'diceRoll';

export type GameHistoryEntry = {
	id: string;
	timestamp: number;
	playerId: number;
	playerName: string;
	kind: GameHistoryEntryKind;
	mergeKey?: string;
	payload: {
		key?: string;
		from?: number | boolean | string;
		to?: number | boolean | string;
		sourceIndex?: number;
		diceSides?: number;
		diceResult?: number | string;
		fromPlayerId?: number;
		fromPlayerName?: string;
		fromSource?: number;
		toSource?: number;
		lifeDelta?: number;
		toPlayerName?: string;
		fromTurn?: number;
		toTurn?: number;
		beforePlayers?: App.Player.Data[];
		afterPlayers?: App.Player.Data[];
		beforeResources?: Partial<{ [key in App.Resources.Resource]: number }>;
		afterResources?: Partial<{ [key in App.Resources.Resource]: number }>;
		beforeAppState?: Record<string, unknown>;
		afterAppState?: Record<string, unknown>;
	};
};

const MAX_GAME_HISTORY_ENTRIES = 500;
const gameHistoryFallbackSessionPrefix = `${Date.now().toString(36)}-${(typeof performance !== 'undefined' ? performance.now().toString(36) : '0').replace('.', '')}`;
let gameHistoryEntryIdSequence = 0;
const MERGE_WINDOW_MS = 2000;
const MERGEABLE_STATUS_KEYS = new Set(['energy', 'experience', 'rad', 'acorn', 'ticket']);
let suppressGameHistoryEntries = false;
let pendingGameRestartSnapshot: {
	beforePlayers?: App.Player.Data[];
	beforeResources?: Partial<{ [key in App.Resources.Resource]: number }>;
	beforeAppState?: Record<string, unknown>;
} | null = null;

// History is intentionally capped and merge-compressed to keep localStorage writes bounded.
// Rapid actions (hold-to-increment, repeated poison updates, etc.) would otherwise generate
// noisy timelines and noticeably increase serialization overhead on mobile devices.

export const gameHistory = persist<GameHistoryEntry[]>('gameHistory', []);

/**
 * Determines whether a new history event can be merged into the previous one.
 * Merge is allowed only for same player/kind within a short time window and compatible payload deltas.
 * @param {GameHistoryEntry} previous Last persisted history entry.
 * @param {Omit<GameHistoryEntry, 'id' | 'timestamp'>} next Incoming event candidate.
 * @returns {boolean} `true` when entries should be collapsed into one.
 */
const canMergeEntries = (
	previous: GameHistoryEntry,
	next: Omit<GameHistoryEntry, 'id' | 'timestamp'>
) => {
	if (previous.playerId !== next.playerId) return false;
	if (previous.kind !== next.kind) return false;
	if (Date.now() - previous.timestamp > MERGE_WINDOW_MS) return false;

	const previousFrom = previous.payload.from;
	const previousTo = previous.payload.to;
	const nextFrom = next.payload.from;
	const nextTo = next.payload.to;
	if (typeof previousFrom !== 'number' || typeof previousTo !== 'number') return false;
	if (typeof nextFrom !== 'number' || typeof nextTo !== 'number') return false;
	if (previousTo !== nextFrom) return false;

	if (previous.kind === 'poison') return true;
	if (previous.kind === 'positiveLife' || previous.kind === 'negativeLife') return true;
	if (previous.kind === 'statusNumeric') {
		const key = previous.payload.key;
		return !!key && MERGEABLE_STATUS_KEYS.has(key) && key === next.payload.key;
	}

	if (previous.kind === 'commanderDamage') {
		if (previous.payload.fromPlayerId !== next.payload.fromPlayerId) return false;
		if ((previous.payload.sourceIndex ?? 1) !== (next.payload.sourceIndex ?? 1)) return false;

		const previousDelta = previousTo - previousFrom;
		const nextDelta = nextTo - nextFrom;
		if (previousDelta === 0 || nextDelta === 0) return false;

		return Math.sign(previousDelta) === Math.sign(nextDelta);
	}

	return false;
};

const mergeEntries = (
	previous: GameHistoryEntry,
	next: Omit<GameHistoryEntry, 'id' | 'timestamp'>
): GameHistoryEntry => {
	const nextLifeDelta = (previous.payload.lifeDelta ?? 0) + (next.payload.lifeDelta ?? 0);

	return {
		...previous,
		timestamp: Date.now(),
		playerId: next.playerId,
		playerName: next.playerName,
		kind: next.kind,
		mergeKey: next.mergeKey,
		payload: {
			...previous.payload,
			from: previous.payload.from,
			to: next.payload.to,
			lifeDelta: nextLifeDelta
		}
	};
};

export const addGameHistoryEntry = (entry: Omit<GameHistoryEntry, 'id' | 'timestamp'>) => {
	if (suppressGameHistoryEntries) return;
	gameHistory.update((current) => {
		const randomId =
			typeof globalThis !== 'undefined' && generateUUID
				? generateUUID()
				: `${gameHistoryFallbackSessionPrefix}-${gameHistoryEntryIdSequence++}`;

		const nextEntry: GameHistoryEntry = {
			...entry,
			payload: {
				...entry.payload,
				...(entry.kind === 'gameRestart' && pendingGameRestartSnapshot
					? pendingGameRestartSnapshot
					: {})
			},
			id: randomId,
			timestamp: Date.now()
		};
		if (entry.kind === 'gameRestart') pendingGameRestartSnapshot = null;

		const previousEntry = current[current.length - 1];
		if (previousEntry && canMergeEntries(previousEntry, entry)) {
			const mergedEntry = mergeEntries(previousEntry, entry);
			const merged = [...current.slice(0, -1), mergedEntry];
			if (merged.length > MAX_GAME_HISTORY_ENTRIES) {
				return merged.slice(merged.length - MAX_GAME_HISTORY_ENTRIES);
			}
			return merged;
		}

		const next = [...current, nextEntry];
		if (next.length > MAX_GAME_HISTORY_ENTRIES) {
			return next.slice(next.length - MAX_GAME_HISTORY_ENTRIES);
		}
		return next;
	});
};

/**
 * Removes all stored game history entries.
 * @returns {void}
 */
export const clearGameHistory = () => {
	const readPersistedSnapshot = (key: string) => {
		if (typeof localStorage === 'undefined') return undefined;
		try {
			const raw = localStorage.getItem(key);
			return raw ? JSON.parse(raw, lifeTotalJsonReviver) : undefined;
		} catch (e) {
			return undefined;
		}
	};

	let beforeResetResources: Partial<{ [key in App.Resources.Resource]: number }> | undefined;
	const historyBeforeClear = get(gameHistory);
	for (let i = historyBeforeClear.length - 1; i >= 0; i--) {
		if (historyBeforeClear[i].kind === 'resourceReset') {
			beforeResetResources = historyBeforeClear[i].payload.beforeResources;
			break;
		}
	}

	pendingGameRestartSnapshot = {
		beforePlayers: readPersistedSnapshot('players') as App.Player.Data[] | undefined,
		beforeResources: beforeResetResources,
		beforeAppState: readPersistedSnapshot('appState') as Record<string, unknown> | undefined
	};
	if (typeof setTimeout !== 'undefined') {
		setTimeout(() => {
			pendingGameRestartSnapshot = null;
		}, 0);
	}
	gameHistory.set([]);
};

/**
 * Runs a state restoration while preventing restoration writes from creating
 * new game-history entries.
 */
export const withGameHistoryRestore = <T>(action: () => T): T => {
	suppressGameHistoryEntries = true;
	try {
		return action();
	} finally {
		suppressGameHistoryEntries = false;
	}
};

export const shouldRecordGameHistoryEntry = () => !suppressGameHistoryEntries;
