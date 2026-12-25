import { persist } from './persist';
import { get } from 'svelte/store';
import { appSettings, getPoisonLethalLimit } from './appSettings';
import { vibrate } from '$lib/utils/haptics';
import { players } from './player';
import { turnTimer } from './turnTimer';
import { addGameHistoryEntry } from './gameHistory';
import { startTurnFor, endCurrentTurn } from './turnTimeStats';
import { hideDayNightShowcase, showDayNightShowcase, type DayNightPhase } from './dayNightShowcase';
import { hideRoturierShowcase, showRoturierShowcase, type RoturierPhase } from './roturierShowcase';
import {
	beginAchievementTurn,
	recordAchievementTurnCount,
	recordAchievementDayNightPhase,
	recordAchievementRoturierPhase
} from './achievements';
import {
	playCuttingWood,
	playJournalPagesFlipping,
	playRoosterMorningCall,
	playWolfNightHowling
} from '$lib/utils/gameplaySound';

export interface StreamGameState {
	// `names`/`lifeTotals` are the canonical modern payload fields.
	// Flat `namePlayerX`/`lifePlayerX` fields are kept for backward compatibility
	// with older overlays and external relay consumers.
	playerCount: number;
	currentTurn: number;
	updatedAt: number;
	names: string[];
	lifeTotals: number[];
	namePlayer1: string;
	namePlayer2: string;
	namePlayer3: string;
	namePlayer4: string;
	namePlayer5: string;
	namePlayer6: string;
	namePlayer7: string;
	namePlayer8: string;
	lifePlayer1: number;
	lifePlayer2: number;
	lifePlayer3: number;
	lifePlayer4: number;
	lifePlayer5: number;
	lifePlayer6: number;
	lifePlayer7: number;
	lifePlayer8: number;
}

export const appState = persist('appState', {
	isMenuOpen: false,
	activeMenu: '',
	dayNightCycleEnabled: false,
	dayNightPhase: 'day' as 'day' | 'night',
	roturierCycleEnabled: false,
	roturierPhase: 'culture' as RoturierPhase,
	roturierPhaseChanged: false,
	// index of the current player's turn (0-based). Default to -1, to indicate no turn yet.
	currentTurn: -1,
	// number of turns played. 0 = not started, otherwise increments without a fixed upper bound
	turnCount: 0,
	// index of the starting player for the current round tracking
	startingPlayerIndex: null as number | null
});

export const resolveForwardRoundAnchor = (
	startingPlayerIndex: number,
	playerCount: number,
	isAliveSeat: (index: number) => boolean
): number | null => {
	if (playerCount <= 0) return null;
	for (let offset = 0; offset < playerCount; offset++) {
		const index = (startingPlayerIndex + offset + playerCount) % playerCount;
		if (isAliveSeat(index)) return index;
	}
	return null;
};

export const resolveReverseRoundAnchor = (
	startingPlayerIndex: number,
	playerCount: number,
	isAliveSeat: (index: number) => boolean
): number | null => {
	if (playerCount <= 0) return null;
	for (let offset = 1; offset <= playerCount; offset++) {
		const index = (startingPlayerIndex - offset + playerCount * 2) % playerCount;
		if (isAliveSeat(index)) return index;
	}
	return null;
};

/**
 * Opens/closes the global menu and synchronizes turn-timer pause/resume behavior.
 * Also emits short haptic feedback to acknowledge menu toggle on mobile.
 * @param {App.AppState.Menu} menu Menu section to mark as active when opening.
 * @returns {void}
 */
export const toggleIsMenuOpen = (menu: App.AppState.Menu = '') => {
	vibrate(10);
	// Pause/resume timer when opening/closing the global menu to avoid resetting it
	try {
		const wasOpen = get(appState).isMenuOpen;
		if (!wasOpen) {
			// opening
			if (get(appSettings)?.turnTimerEnabled) {
				try {
					(turnTimer as any).pause?.();
				} catch (e) {}
			}
		} else {
			// closing
			if (get(appSettings)?.turnTimerEnabled) {
				try {
					(turnTimer as any).resume?.();
				} catch (e) {}
			}
		}
	} catch (e) {
		// ignore
	}

	appState.update((data) => ({ ...data, activeMenu: menu, isMenuOpen: !data.isMenuOpen }));
};

/**
 * Enables/disables Day/Night mode tracking for the current match.
 * Disabling the feature resets the phase to `day` to keep UI deterministic.
 * @param {boolean} enabled Whether Day/Night state should be tracked.
 * @returns {void}
 */
export const setDayNightCycleEnabled = (enabled: boolean) => {
	const currentState = get(appState);
	const nextPhase = enabled ? ((currentState.dayNightPhase ?? 'day') as DayNightPhase) : 'day';

	appState.update((data) => ({
		...data,
		dayNightCycleEnabled: enabled,
		dayNightPhase: nextPhase
	}));

	if (enabled && !currentState.dayNightCycleEnabled) {
		showDayNightShowcase(nextPhase);
		if (nextPhase === 'day') playRoosterMorningCall();
		if (nextPhase === 'night') playWolfNightHowling();
	}

	if (!enabled) {
		hideDayNightShowcase();
	}
};

/**
 * Switches Day/Night phase only when Day/Night mode is enabled.
 * @returns {void}
 */
export const toggleDayNightPhase = () => {
	appState.update((data) => {
		if (!data.dayNightCycleEnabled) return data;
		const nextPhase: DayNightPhase = data.dayNightPhase === 'day' ? 'night' : 'day';
		recordAchievementDayNightPhase(nextPhase);
		showDayNightShowcase(nextPhase);
		if (nextPhase === 'day') playRoosterMorningCall();
		if (nextPhase === 'night') playWolfNightHowling();
		addGameHistoryEntry({
			playerId: 0,
			playerName: '',
			kind: 'cycleChange',
			payload: {
				key: 'dayNight',
				from: data.dayNightPhase,
				to: nextPhase
			}
		});
		return {
			...data,
			dayNightPhase: nextPhase
		};
	});
};

/**
 * Enables/disables the shared Roturier phase cycle.
 */
export const setRoturierCycleEnabled = (enabled: boolean, showCycleAnimation = true) => {
	const currentState = get(appState);
	const nextPhase = enabled
		? showCycleAnimation
			? ((currentState.roturierPhase ?? 'recolte') as RoturierPhase)
			: getRoturierPhaseForTurn(currentState.turnCount || 0)
		: 'culture';
	lastSyncedRoturierTurn = enabled ? currentState.turnCount || 0 : 0;

	appState.update((data) => ({
		...data,
		roturierCycleEnabled: enabled,
		roturierPhase: nextPhase,
		roturierPhaseChanged: enabled
			? showCycleAnimation
				? (data.roturierPhaseChanged ?? false)
				: (currentState.turnCount || 0) >= 2
			: false
	}));

	if (enabled && !currentState.roturierCycleEnabled && showCycleAnimation) {
		showRoturierShowcase(nextPhase);
		if (nextPhase === 'culture') playJournalPagesFlipping();
		if (nextPhase === 'recolte') playCuttingWood();
	}
	if (!enabled) hideRoturierShowcase();
};

/**
 * Switches the shared Roturier phase between Recolte and Culture.
 */
export const toggleRoturierPhase = () => {
	appState.update((data) => {
		if (!data.roturierCycleEnabled) return data;
		const nextPhase: RoturierPhase = data.roturierPhase === 'recolte' ? 'culture' : 'recolte';
		recordAchievementRoturierPhase(nextPhase);
		showRoturierShowcase(nextPhase);
		if (nextPhase === 'culture') playJournalPagesFlipping();
		if (nextPhase === 'recolte') playCuttingWood();
		lastSyncedRoturierTurn = data.turnCount;
		addGameHistoryEntry({
			playerId: 0,
			playerName: '',
			kind: 'cycleChange',
			payload: {
				key: 'roturier',
				from: data.roturierPhase,
				to: nextPhase
			}
		});
		return { ...data, roturierPhase: nextPhase, roturierPhaseChanged: true };
	});
};

export const getRoturierPhaseForTurn = (turnCount: number): RoturierPhase =>
	turnCount <= 1 || turnCount % 2 === 1 ? 'culture' : 'recolte';

export const getRoturierRecolteTitleKey = (turnCount: number): string => {
	const harvestNumber = turnCount / 2;
	if (Number.isInteger(harvestNumber) && harvestNumber >= 1 && harvestNumber <= 5) {
		return `recolte_title_${harvestNumber}`;
	}
	return 'recolte';
};

let lastSyncedRoturierTurn = 0;

/**
 * Synchronizes the Roturier phase with game round/turn boundaries.
 * Turn 1 is intentionally shown as Récolte without an animation.
 */
export const syncRoturierPhaseForTurn = (turnCount: number) => {
	appState.update((data) => {
		if (!data.roturierCycleEnabled || turnCount <= 0) return data;
		if (lastSyncedRoturierTurn === turnCount) return data;
		lastSyncedRoturierTurn = turnCount;

		const nextPhase = getRoturierPhaseForTurn(turnCount);
		recordAchievementRoturierPhase(nextPhase);
		if (turnCount === 1) {
			return { ...data, roturierPhase: 'culture', roturierPhaseChanged: false };
		}

		showRoturierShowcase(nextPhase);
		if (nextPhase === 'culture') playJournalPagesFlipping();
		if (nextPhase === 'recolte') playCuttingWood();
		if (nextPhase !== data.roturierPhase) {
			addGameHistoryEntry({
				playerId: 0,
				playerName: '',
				kind: 'cycleChange',
				payload: {
					key: 'roturier',
					from: data.roturierPhase,
					to: nextPhase
				}
			});
		}
		return { ...data, roturierPhase: nextPhase, roturierPhaseChanged: true };
	});
};

/**
 * Sets the active player turn and updates round counter semantics.
 * The round counter follows the first alive seat at or after the original starting seat,
 * so eliminated starting players do not freeze the counter.
 * @param {number} index New active player index (`-1` means no active turn).
 * @param {boolean} updateIsPositive `true` for forward turn progression, `false` for backward.
 * @param {boolean} forceTimerReset Forces turn timer reset even when the same player remains active.
 * @returns {void}
 */
export const setCurrentTurn = (
	index: number,
	updateIsPositive: boolean,
	forceTimerReset = false
) => {
	beginAchievementTurn(index);
	appState.update((data) => {
		const newData = { ...data, currentTurn: index } as any;

		// If index is negative (no active player), keep startingPlayerIndex as-is
		if (index < 0) {
			return newData;
		}

		// If we don't yet have a starting player for the ongoing game, set it
		if (data.startingPlayerIndex === null) {
			newData.startingPlayerIndex = index;
			newData.turnCount = 1;
			recordAchievementTurnCount(1);
			return newData;
		}

		const totalPlayers = get(appSettings).playerCount || 4;
		const poisonLethalLimit = getPoisonLethalLimit(get(appSettings).startingLifeTotal);
		const playersList = get(players);
		const isAliveSeat = (seat: number) =>
			!!playersList[seat] && !isTurnCandidateEliminated(playersList[seat], poisonLethalLimit);
		const forwardAnchor = resolveForwardRoundAnchor(
			data.startingPlayerIndex,
			totalPlayers,
			isAliveSeat
		);
		const reverseAnchor = resolveReverseRoundAnchor(
			data.startingPlayerIndex,
			totalPlayers,
			isAliveSeat
		);

		// Increment once when a forward transition reaches the resolved alive round anchor.
		if (
			updateIsPositive &&
			index === forwardAnchor &&
			data.currentTurn >= 0 &&
			data.currentTurn !== index &&
			isAliveSeat(data.currentTurn)
		) {
			vibrate(50);
			const nextCount = Math.max(0, (data.turnCount || 0) + 1);
			newData.turnCount = nextCount;
			recordAchievementTurnCount(nextCount);
			return newData;
		}

		// Reverse navigation decreases the count at the first alive seat before the start.
		if (
			!updateIsPositive &&
			index === reverseAnchor &&
			data.currentTurn >= 0 &&
			data.currentTurn !== index &&
			isAliveSeat(data.currentTurn)
		) {
			vibrate(50);
			const nextCount = Math.max(0, (data.turnCount || 0) - 1);
			newData.turnCount = nextCount;
			return newData;
		}

		return newData;
	});

	syncRoturierPhaseForTurn(get(appState).turnCount);

	// Track cumulative time per player (independent of the turn timer setting)
	try {
		if (index >= 0) {
			startTurnFor(index);
		} else {
			endCurrentTurn();
		}
	} catch (e) {
		// ignore
	}

	// if turn timer enabled, reset/start timer for the new current turn
	try {
		if (get(appSettings)?.turnTimerEnabled) {
			turnTimer.resetForCurrent(forceTimerReset);
		}
	} catch (e) {
		// ignore
	}
};

/**
 * Advances to the next alive player and records the transition in game history.
 * Skips KO/eliminated players according to life/poison/status rules.
 * @returns {void}
 */
const isTurnCandidateEliminated = (candidate: App.Player.Data, poisonLethalLimit: number) => {
	const commanderDamageBySource = candidate.statusEffects?.commanderDamageBySource;
	const hasLethalCommanderDamage = Array.isArray(commanderDamageBySource)
		? commanderDamageBySource.some((pair) => (pair?.[0] ?? 0) + (pair?.[1] ?? 0) >= 21)
		: (candidate.statusEffects?.commanderDamage ?? []).some((amount) => (amount ?? 0) >= 21);

	return (
		(candidate.lifeTotal <= 0 &&
			!(get(appSettings).allowNegativeLife || candidate.allowNegativeLife)) ||
		(candidate.poison ?? 0) >= poisonLethalLimit ||
		candidate.statusEffects?.ko === true ||
		candidate.isDead === true ||
		hasLethalCommanderDamage
	);
};

export const nextTurn = () => {
	vibrate(10);
	const totalPlayers = get(appSettings).playerCount || 4;
	const poisonLethalLimit = getPoisonLethalLimit(get(appSettings).startingLifeTotal);
	// Advance to the next non-dead player. If all players are dead, set to -1.
	const playersList = get(players);
	const current = get(appState).currentTurn;
	const fromPlayer = current >= 0 ? playersList[current] : undefined;
	const fromTurnCount = get(appState).turnCount;
	let nextIndex = (current + 1) % totalPlayers;
	let attempts = 0;
	// Limit search to totalPlayers steps to avoid infinite loop
	while (attempts < totalPlayers) {
		const candidate = playersList[nextIndex];
		const isDead = candidate ? isTurnCandidateEliminated(candidate, poisonLethalLimit) : true;
		// If the candidate is alive, set as current turn.
		if (candidate && !isDead) {
			setCurrentTurn(nextIndex, true);
			if (fromPlayer) {
				addGameHistoryEntry({
					playerId: fromPlayer.id,
					playerName: fromPlayer.playerName,
					kind: 'turnChange',
					payload: {
						toPlayerName: candidate.playerName,
						fromTurn: fromTurnCount,
						toTurn: get(appState).turnCount
					}
				});
			}
			return;
		}
		// If there's no candidate (defensive), treat as dead and continue
		nextIndex = (nextIndex + 1) % totalPlayers;
		attempts++;
	}
	// No alive player found
	appState.update((data) => ({ ...data, currentTurn: -1 }));
};

/**
 * Moves back to the previous alive player and records the transition in game history.
 * @returns {void}
 */
export const prevTurn = () => {
	vibrate(10);
	const totalPlayers = get(appSettings).playerCount || 4;
	const poisonLethalLimit = getPoisonLethalLimit(get(appSettings).startingLifeTotal);
	// Advance to the next non-dead player. If all players are dead, set to -1.
	const playersList = get(players);
	const current = get(appState).currentTurn;
	const fromPlayer = current >= 0 ? playersList[current] : undefined;
	const fromTurnCount = get(appState).turnCount;
	let nextIndex = (current - 1 + totalPlayers) % totalPlayers;
	let attempts = 0;
	// Limit search to totalPlayers steps to avoid infinite loop
	while (attempts < totalPlayers) {
		const candidate = playersList[nextIndex];
		const isDead = candidate ? isTurnCandidateEliminated(candidate, poisonLethalLimit) : true;
		// If the candidate is alive, set as current turn.
		if (candidate && !isDead) {
			setCurrentTurn(nextIndex, false);
			if (fromPlayer) {
				addGameHistoryEntry({
					playerId: fromPlayer.id,
					playerName: fromPlayer.playerName,
					kind: 'turnChange',
					payload: {
						toPlayerName: candidate.playerName,
						fromTurn: fromTurnCount,
						toTurn: get(appState).turnCount
					}
				});
			}
			return;
		}
		// If there's no candidate (defensive), treat as dead and continue
		nextIndex = (nextIndex - 1 + totalPlayers) % totalPlayers;
		attempts++;
	}
	// No alive player found
	appState.update((data) => ({ ...data, currentTurn: -1 }));
};

// Backward compatibility for existing localStorage payloads.
appState.update((data) => {
	return {
		...data,
		dayNightCycleEnabled: data.dayNightCycleEnabled ?? false,
		dayNightPhase: data.dayNightPhase ?? 'day',
		roturierCycleEnabled: data.roturierCycleEnabled ?? false,
		roturierPhase: data.roturierPhase ?? 'culture',
		roturierPhaseChanged: data.roturierPhaseChanged ?? false
	};
});
