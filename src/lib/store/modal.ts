import { get, writable } from 'svelte/store';
import { _ } from 'svelte-i18n';
import '../utils/i18n.js';
import { appSettings } from './appSettings';
import { addGameHistoryEntry } from './gameHistory';
import { appState } from './appState';
import { players } from './player';
import { vibrate } from '../utils/haptics';
import { persist } from './persist';
import { pickWeightedIndex } from '$lib/utils/weightedRandom';
import { playSingleCoinSound, primeGameplayAudio } from '$lib/utils/gameplaySound';
import { rollDie, secureRandomInt } from '$lib/utils/cryptoRandom';
// Avoid using `history.pushState(...)` and `history.replaceState(...)` as these will conflict with SvelteKit's router. Use the `pushState` and `replaceState` imports from `$app/navigation` instead.
import { pushState } from '$app/navigation';

type RandomizerModalState = {
	isOpen: boolean;
	result: number;
	type: string;
	playerId: number | null;
	playerName: string | null;
	backgroundImage?: string | string[] | null;
};

export type RandomizerType =
	| 'd2'
	| 'd4'
	| 'd6'
	| 'd8'
	| 'd10'
	| 'd12'
	| 'd20'
	| 'dplanar'
	| 'custom'
	| 'randomPlayer'
	| 'randomOpponent';

const initialRandomizerModalState: RandomizerModalState = {
	isOpen: false,
	result: 0,
	type: '',
	playerId: null,
	playerName: null,
	backgroundImage: null
};

export const randomizerModalData = writable<RandomizerModalState>(initialRandomizerModalState);

const replayableRandomizerTypes: RandomizerType[] = [
	'd2',
	'd4',
	'd6',
	'd8',
	'd10',
	'd12',
	'd20',
	'dplanar',
	'custom',
	'randomPlayer',
	'randomOpponent'
];

const isReplayableRandomizerType = (type: string): type is RandomizerType => {
	return replayableRandomizerTypes.includes(type as RandomizerType);
};

const isPersistedReplayableRandomizerType = (value: unknown): value is RandomizerType => {
	return typeof value === 'string' && isReplayableRandomizerType(value);
};

export const lastReplayableRandomizerType = persist<RandomizerType | null>(
	'lastReplayableRandomizerType',
	null
);

const restoredLastType = get(lastReplayableRandomizerType);
if (restoredLastType !== null && !isPersistedReplayableRandomizerType(restoredLastType)) {
	lastReplayableRandomizerType.set(null);
}

/**
 * Simulates a planar die roll with canonical distribution (blank/planeswalk/chaos).
 * @returns {0 | 1 | 2} `0` blank, `1` planeswalk, `2` chaos.
 */
const rollPlanarDie = () => {
	const roll = rollDie(6);
	// Canonical planar die distribution: 4 blank, 1 planeswalk, 1 chaos
	if (roll <= 4) return 0;
	if (roll === 5) return 1;
	return 2;
};

/**
 * Executes a randomizer action (standard dice, planar die, or custom range).
 * Persists replayable dice type and logs dice outcomes into game history.
 * @param {string} type Randomizer mode key (`d6`, `d20`, `dplanar`, `custom`, ...).
 * @returns {number} Numeric roll result (or planar encoded value).
 */
export const generateRandomNumber = (type: string) => {
	vibrate(20);
	// Prime audio while we're still inside the click/gesture event that triggered the roll.
	// This prevents delayed end-of-roll cues from being dropped on stricter mobile browsers.
	primeGameplayAudio();
	if (type === 'd2') {
		setTimeout(() => {
			playSingleCoinSound();
		}, 350);
	}
	const dieTypes: { [key: string]: number | null } = {
		d2: 2,
		d4: 4,
		d6: 6,
		dplanar: 6,
		d8: 8,
		d10: 10,
		d12: 12,
		d20: 20,
		custom: get(appSettings).customRandomNumber
	};

	const max = dieTypes[type] || 0;
	const result = type === 'dplanar' ? rollPlanarDie() : max > 0 ? rollDie(max) : 0;

	if (max > 0 && isReplayableRandomizerType(type)) {
		lastReplayableRandomizerType.set(type);
	}

	if (max > 0) {
		const t = get(_);
		const diceResult =
			type === 'dplanar'
				? result === 0
					? String(t('planar_result_blank'))
					: result === 1
						? String(t('planar_result_planeswalk'))
						: String(t('planar_result_chaos'))
				: result;

		addGameHistoryEntry({
			playerId: 0,
			playerName: '',
			kind: 'diceRoll',
			payload: {
				diceSides: max,
				diceResult
			}
		});
	}

	if (type === 'custom') {
		randomizerModalData.set({
			isOpen: true,
			result,
			type,
			playerId: null,
			playerName: null,
			backgroundImage: null
		});
	} else {
		randomizerModalData.set({
			isOpen: true,
			result,
			type,
			playerId: null,
			playerName: null,
			backgroundImage: null
		});
	}

	return result;
};

/**
 * Replays the last persisted replayable randomizer type.
 * @returns {boolean} `true` when a previous type existed and was replayed.
 */
export const replayLastRandomizerRoll = () => {
	const lastType = get(lastReplayableRandomizerType);
	if (!lastType) return false;
	if (lastType === 'randomPlayer') {
		selectRandomPlayer();
		return true;
	}
	if (lastType === 'randomOpponent') {
		return false;
	}
	generateRandomNumber(lastType);
	return true;
};

/**
 * Selects one active player at random (or via weighted probabilities when enabled).
 * Opens randomizer modal with the selected player's name and background.
 * @param {number | null} [randomIndex] Optional deterministic index for testing/scripting.
 * @returns {void}
 */
export const selectRandomPlayer = (randomIndex: number | null = null) => {
	vibrate(20);
	const currentPlayers = get(players);
	const playerCount = get(appSettings).playerCount;
	const settings = get(appSettings);

	// Get only active players (up to playerCount)
	const activePlayers = currentPlayers.slice(0, playerCount);

	if (activePlayers.length === 0) return;

	const index =
		randomIndex !== null
			? randomIndex
			: settings.useWeightedStartingPlayer
				? pickWeightedIndex(settings.startingPlayerProbabilities ?? [], activePlayers.length)
				: secureRandomInt(0, activePlayers.length - 1);
	const selectedPlayer = activePlayers[index];
	lastReplayableRandomizerType.set('randomPlayer');

	randomizerModalData.set({
		isOpen: true,
		result: 0,
		type: 'randomPlayer',
		playerId: selectedPlayer.id,
		playerName: selectedPlayer.playerName,
		backgroundImage: selectedPlayer.backgroundImage
	});
};

/**
 * Selects a random opponent among active players excluding the current player.
 * @param {number} activePlayerId Player id that must be excluded from candidates.
 * @returns {void}
 */
export const selectRandomOpponent = (activePlayerId: number) => {
	vibrate(20);
	const currentPlayers = get(players);
	const playerCount = get(appSettings).playerCount;

	// Get only active players (up to playerCount), excluding the active player
	const activePlayers = currentPlayers.slice(0, playerCount).filter((p) => p.id !== activePlayerId);

	if (activePlayers.length === 0) return;

	const randomIndex = secureRandomInt(0, activePlayers.length - 1);
	const selectedPlayer = activePlayers[randomIndex];
	lastReplayableRandomizerType.set('randomOpponent');

	randomizerModalData.set({
		isOpen: true,
		result: 0,
		type: 'randomOpponent',
		playerId: selectedPlayer.id,
		playerName: selectedPlayer.playerName,
		backgroundImage: selectedPlayer.backgroundImage
	});
};

/**
 * Resets randomizer modal state to its closed default.
 * @returns {void}
 */
export const resetRandomizer = () => {
	randomizerModalData.set(initialRandomizerModalState);
};

const initialPlayerModalData = {
	isOpen: false,
	playerId: 0,
	mode: 'status_effects' as 'background' | 'commander' | 'status_effects',
	statusSubtab: 'effects' as 'effects' | 'tokens',
	scrollToUsualTokenId: null as string | null
};

export const playerModalData = writable(initialPlayerModalData);

export const openPlayerModal = (
	playerId: number,
	mode: 'background' | 'commander' | 'status_effects' = 'status_effects',
	statusSubtab: 'effects' | 'tokens' = 'effects',
	scrollToUsualTokenId: string | null = null
) => {
	playerModalData.set({ isOpen: true, playerId, mode, statusSubtab, scrollToUsualTokenId });
};

/**
 * Closes the player data modal and restores its default mode/id payload.
 * @returns {void}
 */
export const resetPlayerModalData = () => {
	playerModalData.set(initialPlayerModalData);
};

const initialHistoryModalState = { isOpen: false, tab: 'life' as 'life' | 'turnTime' | 'stats' };

export const historyModalData = writable(initialHistoryModalState);

let hasHistoryModalHistoryEntry = false;
let isSyncingHistoryModalHistory = false;

export const pushHistoryModalHistoryEntry = () => {
	if (typeof window === 'undefined' || hasHistoryModalHistoryEntry) return;
	try {
		const currentState =
			window.history.state && typeof window.history.state === 'object' ? window.history.state : {};
		pushState('', { ...currentState, __mtgHistoryModalOpen: true });
		hasHistoryModalHistoryEntry = true;
	} catch {
		// ignore
	}
};

const resetHistoryModalState = () => {
	historyModalData.set(initialHistoryModalState);
	appState.update((state) => {
		if (state.isMenuOpen && state.activeMenu === 'history') {
			return {
				...state,
				isMenuOpen: false,
				activeMenu: ''
			};
		}
		return state;
	});
};

/**
 * Opens the global game history modal.
 * @param {'life' | 'turnTime' | 'stats'} [tab] Which tab to show initially (defaults to 'life').
 * @returns {void}
 */
export const openHistoryModal = (tab: 'life' | 'turnTime' | 'stats' = 'life') => {
	historyModalData.set({ isOpen: true, tab });
	pushHistoryModalHistoryEntry();
};

/**
 * Closes game history modal and collapses history menu when it is the active panel.
 * @returns {void}
 */
export const closeHistoryModal = () => {
	if (
		typeof window !== 'undefined' &&
		hasHistoryModalHistoryEntry &&
		!isSyncingHistoryModalHistory
	) {
		isSyncingHistoryModalHistory = true;
		window.history.back();
		return;
	}

	resetHistoryModalState();
};

/**
 * Handles `popstate` to map browser Back events to history-modal close semantics.
 * @returns {void}
 */
export const handleHistoryModalBackNavigation = () => {
	if (!get(historyModalData).isOpen) {
		if (isSyncingHistoryModalHistory) {
			hasHistoryModalHistoryEntry = false;
			isSyncingHistoryModalHistory = false;
		}
		return;
	}

	hasHistoryModalHistoryEntry = false;
	isSyncingHistoryModalHistory = true;
	resetHistoryModalState();
};

// Confirm modal store: holds a message and a resolver function for promise-based API
type ConfirmModalState = {
	isOpen: boolean;
	message: string;
	resolve:
		| ((
				value:
					| boolean
					| {
							confirmed: boolean;
							checkboxValue?: boolean | boolean[];
							radioValue?: number;
							winnerRadioValue?: number;
					  }
		  ) => void)
		| null;
	checkboxLabel?: string | string[];
	checkboxDefaultValue?: boolean | boolean[];
	radioGroupLabel?: string;
	radioOptions?: string[];
	radioDefaultValue?: number;
	winnerRadioGroupLabel?: string;
	winnerRadioOptions?: string[];
	winnerRadioDefaultValue?: number;
};

const initialConfirmModalState: ConfirmModalState = { isOpen: false, message: '', resolve: null };

export const confirmModalData = writable<ConfirmModalState>(initialConfirmModalState);

export const showConfirm = (
	message: string,
	options?: {
		checkboxLabel?: string | string[];
		checkboxDefaultValue?: boolean | boolean[];
		radioGroupLabel?: string;
		radioOptions?: string[];
		radioDefaultValue?: number;
		winnerRadioGroupLabel?: string;
		winnerRadioOptions?: string[];
		winnerRadioDefaultValue?: number;
	}
) => {
	return new Promise<
		| boolean
		| {
				confirmed: boolean;
				checkboxValue?: boolean | boolean[];
				radioValue?: number;
				winnerRadioValue?: number;
		  }
	>((resolve) => {
		confirmModalData.set({
			isOpen: true,
			message,
			resolve,
			checkboxLabel: options?.checkboxLabel,
			checkboxDefaultValue: options?.checkboxDefaultValue ?? false,
			radioGroupLabel: options?.radioGroupLabel,
			radioOptions: options?.radioOptions,
			radioDefaultValue: options?.radioDefaultValue ?? 0,
			winnerRadioGroupLabel: options?.winnerRadioGroupLabel,
			winnerRadioOptions: options?.winnerRadioOptions,
			winnerRadioDefaultValue: options?.winnerRadioDefaultValue ?? 0
		});
	});
};

// Scryfall card search modal
type ScryfallModalState = {
	isOpen: boolean;
	query?: string;
	fallbackUrl?: string;
	openExpandedMode?: 'rulings' | 'printings' | 'legality';
	offlineOracleText?: string;
};
const initialScryfallModalState: ScryfallModalState = { isOpen: false };
export const scryfallModalData = writable<ScryfallModalState>(initialScryfallModalState);
export const openScryfallModal = (
	query?: string,
	fallbackUrl?: string,
	openExpandedMode?: 'rulings' | 'printings' | 'legality',
	offlineOracleText?: string
) =>
	scryfallModalData.set({
		isOpen: true,
		query,
		fallbackUrl,
		openExpandedMode,
		offlineOracleText
	});
export const closeScryfallModal = () => scryfallModalData.set({ isOpen: false });

// MTG combo search modal
type ComboSearchModalState = { isOpen: boolean };
const initialComboSearchModalState: ComboSearchModalState = { isOpen: false };
export const comboSearchModalData = writable<ComboSearchModalState>(initialComboSearchModalState);
export const openComboSearchModal = () => comboSearchModalData.set({ isOpen: true });
export const closeComboSearchModal = () => comboSearchModalData.set({ isOpen: false });

export const achievementsModalOpen = writable(false);
export const openAchievementsModal = () => achievementsModalOpen.set(true);
export const closeAchievementsModal = () => achievementsModalOpen.set(false);

export const respondConfirm = (
	value: boolean,
	checkboxValue?: boolean | boolean[],
	radioValue?: number,
	winnerRadioValue?: number
) => {
	const current = get(confirmModalData);
	if (current && current.resolve) {
		try {
			if (
				current.checkboxLabel !== undefined ||
				current.radioOptions !== undefined ||
				current.winnerRadioOptions !== undefined
			) {
				current.resolve({ confirmed: value, checkboxValue, radioValue, winnerRadioValue });
			} else {
				current.resolve(value);
			}
		} catch {
			// ignore
		}
	}
	confirmModalData.set(initialConfirmModalState);
};

// Sync modal store
export const syncModalOpen = writable(false);
export const openSyncModal = () => syncModalOpen.set(true);
export const closeSyncModal = () => syncModalOpen.set(false);
