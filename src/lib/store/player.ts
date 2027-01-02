import { get, writable, type Writable } from 'svelte/store';
import { appSettings, getPoisonLethalLimit } from './appSettings';
import { _ } from 'svelte-i18n'; // i18n language toggle
import { showConfirm, selectRandomPlayer } from '$lib/store/modal';
import {
	setCurrentTurn,
	appState,
	setDayNightCycleEnabled,
	setRoturierCycleEnabled
} from './appState';
import { persist } from './persist';
import '../utils/i18n.js';
import { vibrate } from '$lib/utils/haptics';
import {
	playFirstPlayerSelectionSound,
	playGameplaySound,
	playLifeTapBurstSound,
	playEngineRevSound,
	playMaxRingLevelSound,
	playMaxSpeedSound,
	playPunchSound,
	playRingLevelUpSound,
	stopFirstPlayerSelectionSound
} from '$lib/utils/gameplaySound';
import { addGameHistoryEntry, clearGameHistory, gameHistory } from './gameHistory';
import {
	clearLifeHistory,
	lifeHistory,
	recordImmediateSnapshot,
	recordSnapshot
} from './lifeHistory';
import { resetResources } from './resources';
import { globalGameTimer } from './globalGameTimer';
import { searchVanguardCards, type ScryfallEmblemCard } from '$lib/utils/scryfall';
import {
	fetchTreacheryCardBySlug,
	getRequiredTreacheryRoleCounts,
	loadTreacheryCatalog,
	type TreacheryCard,
	type TreacheryCatalogEntry,
	type TreacheryRole
} from '$lib/utils/treachery';
import { pickWeightedIndex } from '$lib/utils/weightedRandom';
import { resetTurnTimeStats, turnTimeStats } from './turnTimeStats';
import { recordCompletedGame } from './savedGames';
import { secureRandomInt, secureShuffle } from '$lib/utils/cryptoRandom';
import { MAX_LIFE_TOTAL } from '$lib/utils/lifeTotal';
import { triggerFunMessage } from './funMessages';
import { normalizeUsualTokenCounts, type UsualTokenId } from '$lib/data/usualTokens';
import {
	recordAchievementElimination,
	recordAchievementLifeGain,
	recordAchievementPoisonKill,
	recordAchievementMatchWinner,
	recordAchievementPerfectDraw,
	recordAchievementDamageDealt,
	recordAchievementPoisonCounter,
	recordAchievementCommanderDamage,
	recordAchievementStatus,
	resetAchievementTurnTracking,
	recordAchievementLifeChange,
	recordAchievementStatusLevel
} from './achievements';
// import { chooseRandom, doSearch } from '$lib/components/modals/playerDataModal/PlayerDataModal';

const playerBaseName = get(_)('player') || 'Player';

// List of planeswalker names from Magic: The Gathering, to use as random player names.
// Source: https://mtg.wiki/Planeswalkers and https://yawgatog.com/resources/magic-rules/#R2053j
const popularPlaneswalkerNames: Record<string, string[]> = {
	A: ['Ajani', 'Aminatou', 'Angrath', 'Arlinn', 'Ashiok', 'Arzakon'],
	B: ['Basri', 'Bolas'],
	C: ['Calix', 'Chandra', 'Comet'],
	D: ['Dack', 'Dakkon', 'Daretti', 'Davriel', 'Dihada', 'Domri', 'Dovin', 'Dyfed'],
	E: ['Ellywick', 'Elminster', 'Elspeth', 'Estrid'],
	F: ['Freyalise', 'Feroz'],
	G: ['Garruk', 'Gideon', 'Greensleeves', 'Grist', 'Guff'],
	H: ['Huatli'],
	J: ['Jace', 'Jared', 'Jaya', 'Jeska'],
	K: ['Kaito', 'Karn', 'Kasmina', 'Kaya', 'Kiora', 'Koth'],
	L: ['Liliana', 'Lolth', 'Lukka'],
	M: ['Minsc', 'Mordenkainen'],
	N: ['Nahiri', 'Narset', 'Niko', 'Nissa', 'Nixilis'],
	O: ['Oko'],
	Q: ['Quintorius'],
	R: ['Ral', 'Rowan'],
	S: ['Saheeli', 'Samut', 'Sarkhan', 'Serra', 'Sifa', 'Sivitri', 'Sorin', 'Szat'],
	T: ['Tamiyo', 'Tasha', 'Teferi', 'Teyo', 'Tezzeret', 'Thomil', 'Tibalt', 'Tyvar'],
	U: ['Ugin', 'Urza'],
	V: ['Venser', 'Vivien', 'Vraska', 'Vronos'],
	W: ['Will', 'Windgrace', 'Worzel', 'Wrenn'],
	X: ['Xenagos'],
	Y: ['Yanggu', 'Yanling'],
	Z: ['Zariel']
};

const allPlaneswalkerNames = Object.values(popularPlaneswalkerNames).flat();

const generateUniqueRandomPlayerNames = (count: number): string[] => {
	if (count <= 0) {
		return [];
	}

	const shuffledBaseNames = shuffle([...allPlaneswalkerNames]);
	if (count <= shuffledBaseNames.length) {
		return shuffledBaseNames.slice(0, count);
	}

	// Safety fallback: keep names distinct even if count exceeds the known list.
	const uniqueNames = [...shuffledBaseNames];
	for (let i = shuffledBaseNames.length; i < count; i++) {
		const baseName = allPlaneswalkerNames[i % allPlaneswalkerNames.length];
		const cycle = Math.floor(i / allPlaneswalkerNames.length) + 1;
		uniqueNames.push(`${baseName} ${cycle}`);
	}

	return uniqueNames;
};

const defaultPlayers: App.Player.Data[] = [
	// Keep a full 8-seat scaffold even for smaller games.
	// This stabilizes persistence shape and avoids re-allocating nested status fields
	// each time player count changes mid-session.
	{
		id: 1,
		lifeTotal: get(appSettings).startingLifeTotal,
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
		lifeTotal: get(appSettings).startingLifeTotal,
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
	},
	{
		id: 3,
		lifeTotal: get(appSettings).startingLifeTotal,
		playerName: 'Player 3',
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
		id: 4,
		lifeTotal: get(appSettings).startingLifeTotal,
		playerName: 'Player 4',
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
		id: 5,
		lifeTotal: get(appSettings).startingLifeTotal,
		playerName: 'Player 5',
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
		id: 6,
		lifeTotal: get(appSettings).startingLifeTotal,
		playerName: 'Player 6',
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
		id: 7,
		lifeTotal: get(appSettings).startingLifeTotal,
		playerName: 'Player 7',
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
		id: 8,
		lifeTotal: get(appSettings).startingLifeTotal,
		playerName: 'Player 8',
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
];

// Helper to decide initial players array.
const getInitialPlayers = (): App.Player.Data[] => {
	const breakingGlassPlayers = defaultPlayers.map((player) => ({
		...player,
		breakingGlassDamage: 0,
		breakingGlassRoots: [],
		usualTokens: {}
	}));
	// If running in browser and no saved players exist, assign random colors
	if (typeof window !== 'undefined') {
		try {
			const raw = localStorage.getItem('players');
			if (!raw) {
				// Two-part color token format (`primary,accent`) is consumed by `colorToBg`.
				// Keeping this format here avoids scattered color bootstrap logic.
				// choose between all the colors for backgrounds
				const first_choices = ['white', 'blue', 'black', 'red', 'green'];
				const second_choices = [
					'mud',
					'metalicgray',
					'gold',
					'purple',
					'pink',
					'orange',
					'lightgreen'
				];
				const randomNames = generateUniqueRandomPlayerNames(defaultPlayers.length);
				return breakingGlassPlayers.map((p) => ({
					...p,
					playerName: randomNames[p.id - 1] || `${playerBaseName} ${p.id}`,
					color: `${first_choices[secureRandomInt(0, first_choices.length - 1)]},${second_choices[secureRandomInt(0, second_choices.length - 1)]}`
				}));
			}

			// Let persist() hydrate and merge saved records against defaultPlayers.
			// Returning parsed records here would make the partial persisted shape the
			// merge baseline and prevent missing legacy fields from being restored.
			if (raw) return breakingGlassPlayers;
		} catch (e) {
			// if any error, fall back to defaults
		}
	}

	// Fallback: return default players (async image fetching is handled elsewhere)
	return breakingGlassPlayers;
};

export const players: Writable<App.Player.Data[]> = persist('players', getInitialPlayers());
export const lifeChangeHistoryResetKey = writable(0);

export const setPlayerUsualToken = (playerId: number, tokenId: UsualTokenId, value: number) => {
	if (!Number.isFinite(value) || !Number.isSafeInteger(value)) return;
	const nextValue = Math.max(0, value);
	players.update((currentPlayers) =>
		currentPlayers.map((player) => {
			if (player.id !== playerId) return player;
			const counts = normalizeUsualTokenCounts(player.usualTokens);
			counts[tokenId] = nextValue;
			return { ...player, usualTokens: counts };
		})
	);
};

export const adjustPlayerUsualToken = (playerId: number, tokenId: UsualTokenId, delta: number) => {
	if (!Number.isSafeInteger(delta) || delta === 0) return;
	players.update((currentPlayers) =>
		currentPlayers.map((player) => {
			if (player.id !== playerId) return player;
			const counts = normalizeUsualTokenCounts(player.usualTokens);
			counts[tokenId] = Math.max(0, (counts[tokenId] ?? 0) + delta);
			return { ...player, usualTokens: counts };
		})
	);
};

const BREAKING_GLASS_RESET_DELAY_MS = 3_000;
const breakingGlassResetTimers = new Map<number, ReturnType<typeof setTimeout>>();

export const resetPlayerBreakingGlassDamage = (playerId: number) => {
	const timer = breakingGlassResetTimers.get(playerId);
	if (timer) {
		clearTimeout(timer);
		breakingGlassResetTimers.delete(playerId);
	}
	players.update((currentPlayers) =>
		currentPlayers.map((player) =>
			player.id === playerId
				? {
						...player,
						breakingGlassDamage: 0,
						breakingGlassRoots: []
					}
				: player
		)
	);
};

export const schedulePlayerBreakingGlassReset = (playerId: number) => {
	const existingTimer = breakingGlassResetTimers.get(playerId);
	if (existingTimer) clearTimeout(existingTimer);
	breakingGlassResetTimers.set(
		playerId,
		setTimeout(() => resetPlayerBreakingGlassDamage(playerId), BREAKING_GLASS_RESET_DELAY_MS)
	);
};

export const recordPlayerBreakingGlassRoot = (
	playerId: number,
	xPct: number,
	yPct: number,
	_stage: number
): number => {
	if (!Number.isFinite(xPct) || !Number.isFinite(yPct)) return 1;
	const now = Date.now();
	const player = get(players).find((candidate) => candidate.id === playerId);
	const roots = player?.breakingGlassRoots ?? [];
	const sameRoot = roots.find(
		(root) => Math.abs(root.xPct - xPct) <= 8 && Math.abs(root.yPct - yPct) <= 8
	);
	const rootStage = sameRoot ? Math.min(20, Math.max(1, sameRoot.stage) + 1) : 1;
	players.update((currentPlayers) =>
		currentPlayers.map((player) => {
			if (player.id !== playerId) return player;
			const roots = player.breakingGlassRoots ?? [];
			const sameRootIndex = roots.findIndex(
				(root) => Math.abs(root.xPct - xPct) <= 8 && Math.abs(root.yPct - yPct) <= 8
			);
			if (sameRootIndex >= 0) {
				const updatedRoots = [...roots];
				updatedRoots[sameRootIndex] = {
					...updatedRoots[sameRootIndex],
					xPct,
					yPct,
					stage: rootStage,
					createdAt: now
				};
				return { ...player, breakingGlassRoots: updatedRoots };
			}
			const nextRoot = {
				id: `${playerId}-${now}-${roots.length}`,
				xPct: Math.max(2, Math.min(98, xPct)),
				yPct: Math.max(2, Math.min(98, yPct)),
				stage: rootStage,
				createdAt: now
			};
			return {
				...player,
				breakingGlassRoots: [...roots, nextRoot].slice(-20)
			};
		})
	);
	return rootStage;
};

export const COMMANDER_DAMAGE_SOURCE_SLOTS = 2;
export const COMMANDER_TAX_SOURCE_SLOTS = 2;

/**
 * Normalizes commander damage/tax counters into an integer range accepted by the UI.
 * @param {number} value Raw numeric value.
 * @returns {number} Rounded value clamped to `0..999`.
 */
const clampCommanderDamageAmount = (value: number) => {
	if (!Number.isFinite(value)) return 0;
	return Math.max(0, Math.min(999, Math.round(value)));
};

const normalizeCommanderDamagePair = (value: unknown): number[] => {
	if (!Array.isArray(value)) {
		return [0, 0];
	}

	const first = clampCommanderDamageAmount(Number(value[0] ?? 0));
	const second = clampCommanderDamageAmount(Number(value[1] ?? 0));
	return [first, second];
};

const normalizeCommandTaxPair = (value: unknown): [number, number] => {
	if (!Array.isArray(value)) {
		return [0, 0];
	}

	const first = clampCommanderDamageAmount(Number(value[0] ?? 0));
	const second = clampCommanderDamageAmount(Number(value[1] ?? 0));
	return [first, second];
};

export const getCommanderDamageBySourceForPlayer = (
	player: App.Player.Data | undefined,
	playerSlots = get(appSettings).playerCount
): number[][] => {
	const normalizedSlots = Math.max(2, Math.min(8, Math.floor(playerSlots || 4)));
	const bySource = player?.statusEffects?.commanderDamageBySource;

	if (Array.isArray(bySource)) {
		return Array.from({ length: normalizedSlots }, (_, index) =>
			normalizeCommanderDamagePair(bySource[index])
		);
	}

	const legacy = Array.isArray(player?.statusEffects?.commanderDamage)
		? player?.statusEffects?.commanderDamage
		: [];
	return Array.from({ length: normalizedSlots }, (_, index) => [
		clampCommanderDamageAmount(Number(legacy[index] ?? 0)),
		0
	]);
};

export const getCommanderDamageTotalsForPlayer = (
	player: App.Player.Data | undefined,
	playerSlots = get(appSettings).playerCount
): number[] => {
	return getCommanderDamageBySourceForPlayer(player, playerSlots).map((pair) => pair[0] + pair[1]);
};

export const getCommanderDamageTotalFromPlayer = (
	player: App.Player.Data | undefined,
	fromPlayerId: number,
	playerSlots = get(appSettings).playerCount
): number => {
	const totals = getCommanderDamageTotalsForPlayer(player, playerSlots);
	return totals[fromPlayerId - 1] ?? 0;
};

export const getCommanderDamageSourceValue = (
	player: App.Player.Data | undefined,
	fromPlayerId: number,
	sourceIndex: number,
	playerSlots = get(appSettings).playerCount
): number => {
	const sourceSlot = sourceIndex === 1 ? 1 : 0;
	const bySource = getCommanderDamageBySourceForPlayer(player, playerSlots);
	return bySource[fromPlayerId - 1]?.[sourceSlot] ?? 0;
};

export const getMaxCommanderDamageSingleSource = (
	player: App.Player.Data | undefined,
	playerSlots = get(appSettings).playerCount
): number => {
	const bySource = getCommanderDamageBySourceForPlayer(player, playerSlots);
	let maxDamage = 0;
	for (const pair of bySource) {
		maxDamage = Math.max(maxDamage, pair[0] ?? 0, pair[1] ?? 0);
	}
	return maxDamage;
};

export const getCommandTaxBySourceForPlayer = (
	player: App.Player.Data | undefined
): [number, number] => {
	const bySource = player?.statusEffects?.commandTaxBySource;
	if (Array.isArray(bySource)) {
		const pair = normalizeCommandTaxPair(bySource);
		if (!player?.statusEffects?.partnerMode) {
			return [pair[0] + pair[1], 0];
		}
		return pair;
	}

	const legacy = clampCommanderDamageAmount(Number(player?.statusEffects?.commandTax ?? 0));
	return [legacy, 0];
};

export const getCommandTaxTotalForPlayer = (player: App.Player.Data | undefined): number => {
	const [first, second] = getCommandTaxBySourceForPlayer(player);
	return first + second;
};

export const setPlayerCommandTax = (
	playerId: number,
	amount: number,
	sourceIndex = 0,
	mergeKey?: string
) => {
	const beforePlayers = get(players);
	const targetBefore = beforePlayers.find((player) => player.id === playerId);
	if (!targetBefore) return;

	const sourceSlot = sourceIndex === 1 ? 1 : 0;
	const snapshot = getPlayerSnapshot(playerId);
	const oldPair = getCommandTaxBySourceForPlayer(targetBefore);
	const oldValue = oldPair[sourceSlot] ?? 0;
	const oldTotal = oldPair[0] + oldPair[1];
	const nextValue = clampCommanderDamageAmount(amount);
	if (oldValue === nextValue) return;

	const newPair: [number, number] = [oldPair[0], oldPair[1]];
	newPair[sourceSlot] = nextValue;
	const newTotal = newPair[0] + newPair[1];

	const autoMergeKey =
		mergeKey ??
		(Math.abs(nextValue - oldValue) === 1
			? `status:${playerId}:commandTax:${sourceSlot}:${nextValue > oldValue ? 'add' : 'subtract'}`
			: undefined);

	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id !== playerId) return player;

			const statusEffects = player.statusEffects ? { ...player.statusEffects } : {};
			statusEffects.commandTaxBySource = [newPair[0], newPair[1]];
			statusEffects.commandTax = newTotal;

			return {
				...player,
				statusEffects
			};
		});
	});

	if (snapshot) {
		addGameHistoryEntry({
			playerId: snapshot.id,
			playerName: snapshot.playerName,
			kind: 'statusNumeric',
			mergeKey: autoMergeKey,
			payload: {
				key: 'commandTax',
				sourceIndex: sourceSlot + 1,
				from: oldTotal,
				to: newTotal,
				fromSource: oldValue,
				toSource: nextValue
			}
		});
	}

	playGameplaySound(nextValue > oldValue ? 'statusUp' : 'statusDown');
};

export const isPartnerModeEnabledForPlayer = (playerId: number): boolean => {
	const player = get(players).find((p) => p.id === playerId);
	return !!player?.statusEffects?.partnerMode;
};

/**
 * Enables or disables partner mode for one player.
 * Disabling merges partner damage/tax back into single-source counters for compatibility.
 * @param {number} playerId Target player id.
 * @param {boolean} enabled Partner mode toggle.
 * @returns {void}
 */
export const setPlayerPartnerMode = (playerId: number, enabled: boolean) => {
	const normalized = !!enabled;

	updatePlayersAndPlayEliminationSounds((currentPlayers) => {
		const playerSlots = Math.max(2, Math.min(8, currentPlayers.length));

		return currentPlayers.map((player) => {
			const baseStatusEffects = player.statusEffects ? { ...player.statusEffects } : {};

			if (player.id === playerId) {
				baseStatusEffects.partnerMode = normalized;
				if (!normalized) {
					const [firstTax] = getCommandTaxBySourceForPlayer(player);
					baseStatusEffects.commandTaxBySource = [firstTax, 0];
					baseStatusEffects.commandTax = firstTax;
				}
				return {
					...player,
					statusEffects: baseStatusEffects
				};
			}

			if (normalized) {
				return player;
			}

			const bySource = getCommanderDamageBySourceForPlayer(player, playerSlots).map((pair) =>
				pair.slice(0, COMMANDER_DAMAGE_SOURCE_SLOTS)
			);
			const sourcePair = bySource[playerId - 1] ?? [0, 0];
			const secondaryDamage = sourcePair[1] ?? 0;

			if (secondaryDamage <= 0) {
				return player;
			}

			bySource[playerId - 1] = [sourcePair[0] ?? 0, 0];
			const commanderDamage = bySource.map((pair) => pair[0] + pair[1]);

			return {
				...player,
				lifeTotal:
					player.lifeTotal === Infinity
						? Infinity
						: Math.min(MAX_LIFE_TOTAL, player.lifeTotal + secondaryDamage),
				statusEffects: {
					...baseStatusEffects,
					commanderDamage,
					commanderDamageBySource: bySource
				}
			};
		});
	});

	recordSnapshot(get(players));
};

if (get(lifeHistory).length === 0) {
	recordImmediateSnapshot(get(players));
}

/**
 * Evaluates whether a player is eliminated under current game rules.
 * Checks life total policy, explicit KO marker, and commander-damage threshold.
 * @param {App.Player.Data} player Player state to evaluate.
 * @returns {boolean} `true` when player should be treated as out of the game.
 */
export const isEliminated = (player: App.Player.Data) => {
	const globalAllowNegative = get(appSettings).allowNegativeLife || false;
	const allowNegative = globalAllowNegative || !!player.allowNegativeLife;
	const maxCommanderDamage = getMaxCommanderDamageSingleSource(player);
	const poisonLethalLimit = getPoisonLethalLimit(get(appSettings).startingLifeTotal);
	return (
		(!allowNegative && player.lifeTotal <= 0) ||
		player.statusEffects?.ko === true ||
		player.isDead === true ||
		(player.poison ?? 0) >= poisonLethalLimit ||
		maxCommanderDamage >= 21
	);
};

/**
 * Determines if a player can go below zero for life calculations.
 * @param {App.Player.Data} player Player record.
 * @param {number} [nextLifeTotal] Optional projected life total after pending operation.
 * @returns {boolean} `true` when negative values are allowed or already implied by state.
 */
const canUseNegativeLife = (player: App.Player.Data, nextLifeTotal?: number) => {
	const globalAllowNegative = get(appSettings).allowNegativeLife || false;
	const allowNegative = globalAllowNegative || !!player.allowNegativeLife;
	if (allowNegative) return true;

	// Keep counting below zero when the player is already at 0 or crosses it.
	if (player.lifeTotal <= 0) return true;
	if (typeof nextLifeTotal === 'number' && nextLifeTotal <= 0) return true;
	if (isEliminated(player)) return true;

	return false;
};

const recordPlayerLifeAchievement = (playerId: number, lifeTotal: number) => {
	const player = get(players).find((candidate) => candidate.id === playerId);
	recordAchievementLifeChange(
		lifeTotal,
		player?.isDead !== true,
		player ? canUseNegativeLife(player, lifeTotal) : false,
		lifeTotal === Infinity,
		playerId,
		() => {
			const current = get(players).find((candidate) => candidate.id === playerId);
			if (!current || current.lifeTotal >= 0 || current.isDead === true) return false;
			if (current.statusEffects?.ko === true) return false;
			const poisonLimit = getPoisonLethalLimit(get(appSettings).startingLifeTotal);
			if ((current.poison ?? 0) >= poisonLimit) return false;
			if (getMaxCommanderDamageSingleSource(current) >= 21) return false;
			return canUseNegativeLife(current, current.lifeTotal);
		}
	);
};

/**
 * Counts non-eliminated players among active seats.
 * @param {App.Player.Data[]} list Full players array.
 * @returns {number} Number of players still alive.
 */
const alivePlayersCount = (list: App.Player.Data[]) => {
	const count = get(appSettings).playerCount;
	return list.slice(0, count).filter((player) => !isEliminated(player)).length;
};

const playEliminationSoundsIfNeeded = (
	beforePlayers: App.Player.Data[],
	afterPlayers: App.Player.Data[]
) => {
	const beforeById = new Map(beforePlayers.map((player) => [player.id, player]));
	const trackedAfterPlayers = afterPlayers.slice(0, get(appSettings).playerCount);

	const koOccurred = trackedAfterPlayers.some((player) => {
		const beforePlayer = beforeById.get(player.id);
		if (!beforePlayer) return false;
		return !isEliminated(beforePlayer) && isEliminated(player);
	});

	if (koOccurred) {
		playGameplaySound('ko');
		const eliminatedPlayer = trackedAfterPlayers.find((player) => {
			const beforePlayer = beforeById.get(player.id);
			return !!beforePlayer && !isEliminated(beforePlayer) && isEliminated(player);
		});
		triggerFunMessage('ko', eliminatedPlayer?.id);
	}

	const beforeAlive = alivePlayersCount(beforePlayers);
	const afterAlive = alivePlayersCount(afterPlayers);
	if (beforeAlive > 1 && afterAlive === 1) {
		playGameplaySound('victory');
		const winner = afterPlayers
			.slice(0, get(appSettings).playerCount)
			.find((player) => !isEliminated(player));
		triggerFunMessage('victory', winner?.id);
	}
};

const updatePlayersAndPlayEliminationSounds = (
	updater: (currentPlayers: App.Player.Data[]) => App.Player.Data[]
) => {
	const beforePlayers = get(players);
	const afterPlayers = updater(beforePlayers);
	players.set(afterPlayers);
	playEliminationSoundsIfNeeded(beforePlayers, afterPlayers);
};

/**
 * Captures minimal immutable identity used by history entries.
 * @param {number} playerId Player id.
 * @returns {{ id: number; playerName: string } | null} Snapshot or `null` when player is missing.
 */
const getPlayerSnapshot = (playerId: number) => {
	const target = get(players).find((player) => player.id === playerId);
	if (!target) return null;
	return {
		id: target.id,
		playerName: target.playerName
	};
};

/**
 * Sets display color/gradient token for a player profile.
 * @param {number} playerId Target player id.
 * @param {string} color Stored color token (single color or comma-separated gradient seed).
 * @returns {void}
 */
export const setPlayerColor = (playerId: number, color: string) => {
	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				return {
					...player,
					color
				};
			}
			return player;
		});
	});
};

/**
 * Overrides negative-life policy for one player.
 * @param {number} playerId Target player id.
 * @param {boolean} allow Whether this player may go below zero regardless of global rule.
 * @returns {void}
 */
export const setPlayerAllowNegative = (playerId: number, allow: boolean) => {
	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				return {
					...player,
					allowNegativeLife: allow
				};
			}
			return player;
		});
	});
};

/**
 * Assigns selected Vanguard card for a player.
 * @param {number} playerId Target player id.
 * @param {ScryfallEmblemCard | null} vanguard Selected Vanguard, or `null` to clear.
 * @returns {void}
 */
export const setPlayerVanguard = (playerId: number, vanguard: ScryfallEmblemCard | null) => {
	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				return {
					...player,
					vanguard
				};
			}
			return player;
		});
	});
};

/**
 * Stores draft options shown to the player in Vanguard draft-three mode.
 * @param {number} playerId Target player id.
 * @param {ScryfallEmblemCard[]} choices Candidate Vanguard cards.
 * @returns {void}
 */
export const setPlayerVanguardChoices = (playerId: number, choices: ScryfallEmblemCard[]) => {
	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				return {
					...player,
					vanguardChoices: choices
				};
			}
			return player;
		});
	});
};

export const setPlayerTreacheryCard = (
	playerId: number,
	role: TreacheryRole | null,
	card: TreacheryCard | null
) => {
	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				return {
					...player,
					treacheryRole: role,
					treacheryCard: card
				};
			}
			return player;
		});
	});
};

/**
 * Marks whether a player's Treachery role/card has been revealed to them.
 * @param {number} playerId Target player id.
 * @param {boolean} seen Reveal state.
 * @returns {void}
 */
export const setPlayerTreacherySeen = (playerId: number, seen: boolean) => {
	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				return {
					...player,
					treacherySeen: seen
				};
			}
			return player;
		});
	});
};

const shuffleCards = <T>(array: T[]) => {
	return secureShuffle([...array]);
};

/**
 * Assigns random Vanguard cards for every active player according to settings.
 * Supports single-pick mode and draft-three mode.
 * @returns {Promise<void>}
 */
export const assignRandomVanguardsForGame = async () => {
	const settings = get(appSettings);
	const totalPlayers = settings.playerCount || 4;
	if (!settings.vanguardModeEnabled || totalPlayers <= 0) {
		players.update((currentPlayers) =>
			currentPlayers.map((player) => ({
				...player,
				vanguard: null,
				vanguardChoices: []
			}))
		);
		return;
	}

	const choicesPerPlayer = settings.vanguardDraftThree ? 3 : 1;
	const needed = totalPlayers * choicesPerPlayer;
	const pool = await searchVanguardCards('', Math.max(needed + 20, 80));
	if (!pool.length) return;

	const shuffled = shuffleCards(pool);
	if (shuffled.length < needed) return;

	const selectedByPlayer: Record<
		number,
		{ selected: ScryfallEmblemCard | null; choices: ScryfallEmblemCard[] }
	> = {};

	for (let playerIndex = 0; playerIndex < totalPlayers; playerIndex++) {
		const start = playerIndex * choicesPerPlayer;
		const choices = shuffled.slice(start, start + choicesPerPlayer);
		const selected = choices.length > 0 ? choices[secureRandomInt(0, choices.length - 1)] : null;
		selectedByPlayer[playerIndex + 1] = { selected, choices };
	}

	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id > totalPlayers) {
				return {
					...player,
					vanguard: null,
					vanguardChoices: []
				};
			}

			const assignment = selectedByPlayer[player.id];
			if (!assignment) return player;

			return {
				...player,
				vanguard: assignment.selected,
				vanguardChoices: assignment.choices
			};
		});
	});
};

/**
 * Assigns Treachery roles (and cards when not in Shogun variant) to active players.
 * Clears assignments when mode is disabled or player count is unsupported.
 * @returns {Promise<void>}
 */
export const assignRandomTreacheryForGame = async () => {
	const settings = get(appSettings);
	const totalPlayers = settings.playerCount || 4;
	const roleCounts = getRequiredTreacheryRoleCounts(totalPlayers);
	const isShogunVariant = !!settings.shogunVariantEnabled;

	if (!settings.treacheryModeEnabled || totalPlayers <= 0 || !roleCounts) {
		players.update((currentPlayers) =>
			currentPlayers.map((player) => ({
				...player,
				treacheryRole: null,
				treacheryCard: null,
				treacherySeen: false
			}))
		);
		return;
	}

	const rolePool: TreacheryRole[] = [
		...Array(roleCounts.leader).fill('leader'),
		...Array(roleCounts.guardian).fill('guardian'),
		...Array(roleCounts.assassin).fill('assassin'),
		...Array(roleCounts.traitor).fill('traitor')
	] as TreacheryRole[];

	const shuffledRoles = shuffleCards(rolePool);
	const assignRolesWithoutCards = () => {
		players.update((currentPlayers) => {
			return currentPlayers.map((player) => {
				if (player.id > totalPlayers) {
					return {
						...player,
						treacheryRole: null,
						treacheryCard: null,
						treacherySeen: false
					};
				}

				const role = shuffledRoles[player.id - 1] ?? null;
				return {
					...player,
					treacheryRole: role,
					treacheryCard: null,
					treacherySeen: false
				};
			});
		});
	};

	if (isShogunVariant) {
		assignRolesWithoutCards();
		return;
	}

	const catalog = await loadTreacheryCatalog();
	if (!catalog.length) {
		assignRolesWithoutCards();
		return;
	}

	const byRole: Record<TreacheryRole, TreacheryCatalogEntry[]> = {
		leader: shuffleCards(catalog.filter((entry) => entry.role === 'leader')),
		guardian: shuffleCards(catalog.filter((entry) => entry.role === 'guardian')),
		assassin: shuffleCards(catalog.filter((entry) => entry.role === 'assassin')),
		traitor: shuffleCards(catalog.filter((entry) => entry.role === 'traitor'))
	};
	const assignments: { playerId: number; role: TreacheryRole; entry: TreacheryCatalogEntry }[] = [];

	for (let playerIndex = 0; playerIndex < totalPlayers; playerIndex++) {
		const playerId = playerIndex + 1;
		const role = shuffledRoles[playerIndex];
		if (!role) continue;
		const nextCard = byRole[role].pop();
		if (!nextCard) continue;
		assignments.push({ playerId, role, entry: nextCard });
	}

	const detailList = await Promise.all(
		assignments.map(async (assignment) => {
			const card = await fetchTreacheryCardBySlug(assignment.entry);
			return {
				playerId: assignment.playerId,
				role: assignment.role,
				card
			};
		})
	);

	const byPlayerId = new Map(detailList.map((entry) => [entry.playerId, entry]));

	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id > totalPlayers) {
				return {
					...player,
					treacheryRole: null,
					treacheryCard: null,
					treacherySeen: false
				};
			}

			const assignment = byPlayerId.get(player.id);
			if (!assignment) {
				return {
					...player,
					treacheryRole: null,
					treacheryCard: null,
					treacherySeen: false
				};
			}

			return {
				...player,
				treacheryRole: assignment.role,
				treacheryCard: assignment.card,
				treacherySeen: false
			};
		});
	});
};

export const setPlayerBackgroundImage = (
	playerId: number,
	imageUrlOrPayload:
		| string
		| string[]
		| null
		| { imageUrl: string | null; artist?: string | null; set_name?: string | null }
) => {
	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				let image: string | string[] | null = null;
				let artist: string | null = null;
				let set_name: string | null = null;

				if (Array.isArray(imageUrlOrPayload)) {
					image = imageUrlOrPayload;
				} else if (typeof imageUrlOrPayload === 'string' || imageUrlOrPayload === null) {
					image = imageUrlOrPayload;
				} else {
					// payload object
					image = imageUrlOrPayload.imageUrl ?? null;
					artist = imageUrlOrPayload.artist ?? null;
					set_name = imageUrlOrPayload.set_name ?? null;
				}

				const shouldEnablePartnerMode = Array.isArray(image) && image.filter(Boolean).length >= 2;
				const statusEffects = player.statusEffects ? { ...player.statusEffects } : {};
				if (shouldEnablePartnerMode) {
					statusEffects.partnerMode = true;
				}

				return {
					...player,
					backgroundImage: image,
					backgroundArtist: artist,
					backgroundSet: set_name,
					statusEffects
				};
			}
			return player;
		});
	});
};

/**
 * Updates a boolean status flag (monarch, initiative, ko, dayNight, ...).
 * Enforces uniqueness for selected statuses and writes history when value changes.
 * @param {number} playerId Target player id.
 * @param {string} key Status key.
 * @param {boolean} value New flag value.
 * @returns {void}
 */
export const setPlayerStatusBoolean = (
	playerId: number,
	key: string,
	value: boolean,
	options?: { showCycleAnimation?: boolean; playSound?: boolean }
) => {
	const beforePlayers = get(players);
	const targetBefore = beforePlayers.find((player) => player.id === playerId);
	const previous = !!targetBefore?.statusEffects?.[key];
	const snapshot = getPlayerSnapshot(playerId);

	updatePlayersAndPlayEliminationSounds((currentPlayers) => {
		if (key === 'dayNight') {
			return currentPlayers.map((player) => {
				const statusEffects = player.statusEffects ? { ...player.statusEffects } : {};
				// @ts-ignore
				statusEffects.dayNight = value;
				return {
					...player,
					statusEffects
				};
			});
		}
		if (key === 'roturier') {
			return currentPlayers.map((player) => {
				const statusEffects = player.statusEffects ? { ...player.statusEffects } : {};
				statusEffects.roturier = value;
				return { ...player, statusEffects };
			});
		}

		// If setting a unique status (monarch/initiative) to true,
		// remove it from all other players so only one has it.
		const uniqueKeys = ['monarch', 'initiative'];

		return currentPlayers.map((player) => {
			const statusEffects = player.statusEffects ? { ...player.statusEffects } : {};

			if (player.id === playerId) {
				// set the requested value for the target player
				// @ts-ignore
				statusEffects[key] = value;
				// If toggling K.O., keep the isDead flag in sync
				if (key === 'ko') {
					return {
						...player,
						statusEffects,
						isDead: !!value
					};
				}
				return {
					...player,
					statusEffects
				};
			}

			// if we're enabling a unique key, ensure others don't have it
			if (value === true && uniqueKeys.indexOf(key) !== -1) {
				// @ts-ignore
				if (statusEffects[key]) {
					// @ts-ignore
					statusEffects[key] = false;
					return {
						...player,
						statusEffects
					};
				}
			}

			return player;
		});
	});

	if (key === 'dayNight') {
		setDayNightCycleEnabled(value);
	}
	if (key === 'roturier') {
		if (options?.playSound !== false) {
			setRoturierCycleEnabled(value, options?.showCycleAnimation ?? true);
		}
	}

	if (snapshot && previous !== value) {
		if (value) recordAchievementStatus(key);
		addGameHistoryEntry({
			playerId: snapshot.id,
			playerName: snapshot.playerName,
			kind: 'statusBoolean',
			payload: {
				key,
				from: previous,
				to: value
			}
		});

		if (options?.playSound !== false) {
			const isPositive = key === 'ko' ? !value : value;
			playGameplaySound(isPositive ? 'statusUp' : 'statusDown');
		}
	}
};

/**
 * Clears day/night marker from all players and disables global Day/Night tracking.
 * @returns {void}
 */
export const clearDayNightStatus = () => {
	let hadDayNight = false;
	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (!player.statusEffects?.dayNight) {
				return player;
			}
			hadDayNight = true;
			return {
				...player,
				statusEffects: {
					...player.statusEffects,
					dayNight: false
				}
			};
		});
	});

	setDayNightCycleEnabled(false);
	if (hadDayNight) {
		playGameplaySound('statusDown');
	}
};

/**
 * Clears the shared Roturier marker from all players and disables tracking.
 */
export const clearRoturierStatus = () => {
	let hadRoturier = false;
	players.update((currentPlayers) =>
		currentPlayers.map((player) => {
			if (!player.statusEffects?.roturier) return player;
			hadRoturier = true;
			return {
				...player,
				statusEffects: { ...player.statusEffects, roturier: false }
			};
		})
	);
	setRoturierCycleEnabled(false);
	if (hadRoturier) playGameplaySound('statusDown');
};

export const setPlayerStatusNumeric = (
	playerId: number,
	key: string,
	value: number,
	mergeKey?: string
) => {
	if (!Number.isFinite(value) || !Number.isSafeInteger(value)) return;
	const beforePlayers = get(players);
	const targetBefore = beforePlayers.find((player) => player.id === playerId);
	const previous = Number(targetBefore?.statusEffects?.[key] ?? 0);
	const snapshot = getPlayerSnapshot(playerId);
	const mergeableNumericStatuses = new Set(['energy', 'experience', 'rad', 'acorn', 'ticket']);
	const autoMergeKey =
		mergeKey ??
		(mergeableNumericStatuses.has(key) && Math.abs(value - previous) === 1
			? `status:${playerId}:${key}:${value > previous ? 'add' : 'subtract'}`
			: undefined);

	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				const statusEffects = player.statusEffects ? { ...player.statusEffects } : {};
				// @ts-ignore
				statusEffects[key] = value;
				return {
					...player,
					statusEffects
				};
			}
			return player;
		});
	});

	if (snapshot && previous !== value) {
		recordAchievementStatusLevel(key, value);
		addGameHistoryEntry({
			playerId: snapshot.id,
			playerName: snapshot.playerName,
			kind: 'statusNumeric',
			mergeKey: autoMergeKey,
			payload: {
				key,
				from: previous,
				to: value
			}
		});

		if (key !== 'ringBearer' && key !== 'startYourEngineSpeed') {
			playGameplaySound(value > previous ? 'statusUp' : 'statusDown');
		}
		if (value > previous) {
			if (key === 'ringBearer') {
				if (value === 4) playMaxRingLevelSound();
				else if (value >= 1 && value <= 3) playRingLevelUpSound();
			} else if (key === 'startYourEngineSpeed') {
				if (value === 4) playMaxSpeedSound();
				else playEngineRevSound();
			}
		} else if (value < previous && (key === 'ringBearer' || key === 'startYourEngineSpeed')) {
			playGameplaySound('statusDown');
		}
	}
};

/**
 * Toggles temporary highlight state used by seat selection/spin animations.
 * @param {number} playerId Target player id.
 * @param {boolean} highlighted Highlight state.
 * @returns {void}
 */
export const setPlayerHighlighted = (playerId: number, highlighted: boolean) => {
	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				return {
					...player,
					highlighted
				};
			}
			return player;
		});
	});
};

/**
 * Sets poison counters for a player and records the update in game history.
 * @param {number} playerId Target player id.
 * @param {number} amount Absolute poison counter value.
 * @param {string} [mergeKey] Optional history merge key.
 * @returns {void}
 */
export const setPlayerPoison = (playerId: number, amount: number, mergeKey?: string) => {
	const beforePlayers = get(players);
	const targetBefore = beforePlayers.find((player) => player.id === playerId);
	const previous = Number(targetBefore?.poison ?? 0);
	if (!Number.isFinite(amount)) return;
	amount = Math.max(0, Math.trunc(amount));
	const poisonLimit = getPoisonLethalLimit(get(appSettings).startingLifeTotal);
	const snapshot = getPlayerSnapshot(playerId);
	const autoMergeKey =
		mergeKey ??
		(Math.abs(amount - previous) === 1
			? `poison:${playerId}:${amount > previous ? 'add' : 'subtract'}`
			: undefined);

	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				return {
					...player,
					poison: amount
				};
			}
			return player;
		});
	});

	if (snapshot && previous !== amount) {
		addGameHistoryEntry({
			playerId: snapshot.id,
			playerName: snapshot.playerName,
			kind: 'poison',
			mergeKey: autoMergeKey,
			payload: {
				from: previous,
				to: amount
			}
		});

		playGameplaySound(amount > previous ? 'statusUp' : 'statusDown');
	}
	if (amount >= poisonLimit && previous < poisonLimit) {
		recordAchievementPoisonKill(playerId, get(appState).currentTurn);
	}
	recordAchievementPoisonCounter(amount);
};

export const setCommanderDamage = (
	playerId: number,
	fromPlayerId: number,
	amount: number,
	sourceIndex = 0,
	options?: {
		historyLifeDelta?: number;
		playSound?: boolean;
		recordSnapshot?: boolean;
		updateLifeTotal?: boolean;
	}
) => {
	const currentPlayers = get(players);
	const target = currentPlayers.find((p) => p.id === playerId);
	if (!target) return;
	const sourceSlot = sourceIndex === 1 ? 1 : 0;

	const snapshot = {
		id: target.id,
		playerName: target.playerName
	};
	const oldCommanderDamage = getCommanderDamageSourceValue(target, fromPlayerId, sourceSlot);
	const sourcePlayerName = currentPlayers.find((player) => player.id === fromPlayerId)?.playerName;
	const newAmount = clampCommanderDamageAmount(amount);
	const delta = newAmount - oldCommanderDamage;
	if (delta === 0) return;
	const shouldUpdateLifeTotal = options?.updateLifeTotal !== false;
	const projectedLifeTotal = target.lifeTotal - delta;
	const minAllowed = canUseNegativeLife(target, projectedLifeTotal) ? -MAX_LIFE_TOTAL : 0;
	const nextLifeTotal =
		projectedLifeTotal === Infinity
			? Infinity
			: Math.max(minAllowed, Math.min(MAX_LIFE_TOTAL, projectedLifeTotal));
	const actualLifeDelta =
		shouldUpdateLifeTotal && nextLifeTotal !== target.lifeTotal
			? nextLifeTotal - target.lifeTotal
			: 0;

	updatePlayersAndPlayEliminationSounds((existingPlayers) => {
		return existingPlayers.map((player) => {
			if (player.id !== playerId) return player;

			const playerSlots = Math.max(2, Math.min(8, existingPlayers.length));
			const commanderDamageBySource = getCommanderDamageBySourceForPlayer(player, playerSlots).map(
				(pair) => pair.slice(0, COMMANDER_DAMAGE_SOURCE_SLOTS)
			);
			commanderDamageBySource[fromPlayerId - 1][sourceSlot] = newAmount;
			const commanderDamage = commanderDamageBySource.map((pair) => pair[0] + pair[1]);

			return {
				...player,
				lifeTotal: shouldUpdateLifeTotal ? nextLifeTotal : player.lifeTotal,
				statusEffects: {
					...player.statusEffects,
					commanderDamage,
					commanderDamageBySource
				}
			};
		});
	});

	if (Math.abs(delta) > 0 && options?.playSound !== false) {
		if (delta > 0) playPunchSound();
		playGameplaySound(delta > 0 ? 'bigCommanderDown' : 'bigCommanderUp');
	}
	queueCommanderBurst(playerId, fromPlayerId, sourceSlot, delta);

	if (actualLifeDelta !== 0) {
		setTempLifeDiff(playerId, actualLifeDelta > 0 ? 'add' : 'subtract', Math.abs(actualLifeDelta));
		const updatedTarget = get(players).find((player) => player.id === playerId);
		if (updatedTarget) {
			recordPlayerLifeAchievement(playerId, nextLifeTotal);
		}
	}

	addGameHistoryEntry({
		playerId: snapshot.id,
		playerName: snapshot.playerName,
		kind: 'commanderDamage',
		payload: {
			fromPlayerId,
			fromPlayerName: sourcePlayerName,
			sourceIndex: sourceSlot + 1,
			from: oldCommanderDamage,
			to: newAmount,
			lifeDelta: options?.historyLifeDelta ?? actualLifeDelta
		}
	});

	if (options?.recordSnapshot !== false) {
		recordSnapshot(get(players));
	}
	recordAchievementCommanderDamage(newAmount);
};

export const applyCommanderCombatDamage = (
	playerId: number,
	fromPlayerId: number,
	amount: number,
	sourceIndex = 0,
	options?: {
		playSound?: boolean;
	}
) => {
	const currentPlayers = get(players);
	const target = currentPlayers.find((player) => player.id === playerId);
	if (!target) return;

	const currentCommanderDamage = getCommanderDamageSourceValue(target, fromPlayerId, sourceIndex);
	const nextCommanderDamage = clampCommanderDamageAmount(currentCommanderDamage + amount);
	const appliedDamage = nextCommanderDamage - currentCommanderDamage;
	if (appliedDamage === 0) return;

	const projectedLifeTotal = target.lifeTotal - appliedDamage;
	const minAllowed = canUseNegativeLife(target, projectedLifeTotal) ? -MAX_LIFE_TOTAL : 0;
	const nextLifeTotal =
		projectedLifeTotal === Infinity
			? Infinity
			: Math.max(minAllowed, Math.min(MAX_LIFE_TOTAL, projectedLifeTotal));
	const actualLifeDelta = nextLifeTotal === target.lifeTotal ? 0 : nextLifeTotal - target.lifeTotal;

	setCommanderDamage(playerId, fromPlayerId, nextCommanderDamage, sourceIndex, {
		...options,
		historyLifeDelta: actualLifeDelta,
		recordSnapshot: false,
		updateLifeTotal: false
	});

	if (actualLifeDelta !== 0) {
		updatePlayersAndPlayEliminationSounds((existingPlayers) =>
			existingPlayers.map((player) =>
				player.id === playerId
					? {
							...player,
							lifeTotal: nextLifeTotal
						}
					: player
			)
		);
		setTempLifeDiff(playerId, actualLifeDelta > 0 ? 'add' : 'subtract', Math.abs(actualLifeDelta));
		const updatedTarget = get(players).find((player) => player.id === playerId);
		if (updatedTarget) {
			recordPlayerLifeAchievement(playerId, nextLifeTotal);
		}
	}

	recordSnapshot(get(players));
};

/**
 * Extracts image/artist/set metadata from raw Scryfall card payload.
 * @param {any} data Raw Scryfall card object.
 * @returns {{ imageUrl: string; artist: string | null; set_name: string | null } | null} Normalized background payload.
 */
const extractScryfallImagePayload = (data: any) => {
	// try common image locations
	let imageUrl: string | null = null;
	if (data.image_uris && data.image_uris.art_crop) {
		imageUrl = data.image_uris.art_crop;
	} else if (data.image_uris && data.image_uris.large) {
		imageUrl = data.image_uris.large;
	} else if (data.image_uris && data.image_uris.normal) {
		imageUrl = data.image_uris.normal;
	} else if (data.card_faces && data.card_faces[0] && data.card_faces[0].image_uris) {
		imageUrl =
			data.card_faces[0].image_uris.art_crop ||
			data.card_faces[0].image_uris.large ||
			data.card_faces[0].image_uris.normal ||
			null;
	}

	const artist =
		data.artist ??
		(data.card_faces && data.card_faces[0] && data.card_faces[0].artist_name) ??
		null;
	const set_name = data.set_name ?? null;

	if (!imageUrl) return null;

	return { imageUrl, artist, set_name };
};

// Try to fetch a random card image from Scryfall matching a given name.
// Returns a payload compatible with `setPlayerBackgroundImage` helper or null on failure.
/**
 * Searches Scryfall random endpoint for a thematic background matching player name.
 * Tries several fallback queries centered on commanders/planeswalkers.
 * @param {string} name Player name used as search hint.
 * @returns {Promise<{ imageUrl: string; artist: string | null; set_name: string | null } | null>} Background payload or `null`.
 */
const fetchScryfallImageForName = async (name: string) => {
	if (typeof window === 'undefined' || !name) return null;

	const queries = [
		`type:planeswalker type:"${name}" game:paper`,
		`is:commander "${name}" game:paper`,
		`"${name}" (type:planeswalker or is:commander) game:paper`,
		`type:planeswalker game:paper`,
		`(is:commander or type:planeswalker) game:paper`
	];

	try {
		for (const query of queries) {
			const q = encodeURIComponent(query);
			const url = `https://api.scryfall.com/cards/random?q=${q}`;
			for (let attempt = 0; attempt < 2; attempt++) {
				const res = await fetch(url);
				if (!res.ok) {
					continue;
				}
				const data = await res.json();
				const payload = extractScryfallImagePayload(data);
				if (payload && payload.imageUrl) {
					return payload;
				}
			}
		}

		return null;
	} catch (e) {
		// network or parsing failure, ignore and continue
		return null;
	}
};

// If no saved players existed and we're in the browser, attempt to populate
// a thematic background image for each randomly-generated player name.
if (typeof window !== 'undefined') {
	try {
		// const raw = localStorage.getItem('players');
		const raw = undefined;
		if (!raw) {
			// run async initialisation without blocking module load
			(async () => {
				const current = get(players);
				for (const p of current) {
					if (!p.backgroundImage && p.playerName) {
						const payload = await fetchScryfallImageForName(p.playerName);
						if (payload && payload.imageUrl) {
							setPlayerBackgroundImage(p.id, payload);
						}
					}
				}
			})();
		}
	} catch (e) {
		// ignore
	}
}

// Object to store timeout references for each player
const resetTimers: { [key: number]: ReturnType<typeof setTimeout> } = {};

/**
 * Resets game state for a new match (life, statuses, timers, history, optional profile reset/seat shuffle).
 * Can prompt user for extra options before applying the reset.
 * @param {boolean} alreadyConfirmed Skip confirmation modal when `true`.
 * @returns {Promise<void>}
 */
export const detectWinnerIndex = (activePlayerCount: number): number | null => {
	const survivors = get(players)
		.slice(0, activePlayerCount)
		.map((player, index) => ({ player, index }))
		.filter(({ player }) => !isEliminated(player));
	return survivors.length === 1 ? survivors[0].index : null;
};

export const getNextStartingPlayerChoice = (winnerIndex: number | null): number => {
	if (winnerIndex === 0) return 1;
	if (winnerIndex === 1) return 0;
	return 2;
};

export const resetLifeTotals = async (alreadyConfirmed: boolean) => {
	let resetProfiles = false;
	let randomizeSeats = false;
	let clearProfiles = false;
	let randomizeProfiles = false;
	// For 2-player mode: 0 = Player 1 starts, 1 = Player 2 starts, 2 = Random
	let startingPlayerChoice: number = 2;
	const playerCount = get(appSettings).playerCount;
	const isTwoPlayerMode = playerCount === 2;
	let winnerIndex = detectWinnerIndex(playerCount);
	const latestLifeSnapshot = get(lifeHistory)[get(lifeHistory).length - 1];
	if (winnerIndex === null && latestLifeSnapshot) {
		const currentPlayers = get(players);
		const snapshotSurvivors = latestLifeSnapshot.players
			.slice(0, playerCount)
			.map((player, index) => ({ player, index }))
			.filter(
				({ player, index }) =>
					player.life > 0 &&
					currentPlayers[index] !== undefined &&
					!isEliminated(currentPlayers[index])
			);
		if (snapshotSurvivors.length === 1) {
			winnerIndex = snapshotSurvivors[0].index;
		}
	}

	if (!alreadyConfirmed) {
		const confirmOptions: {
			checkboxLabel: string[];
			checkboxDefaultValue: boolean[];
			radioGroupLabel?: string;
			radioOptions?: string[];
			radioDefaultValue?: number;
			winnerRadioGroupLabel?: string;
			winnerRadioOptions?: string[];
			winnerRadioDefaultValue?: number;
		} = {
			checkboxLabel: [
				get(_)('reset_player_profiles_checkbox') || 'Also reset player profiles (colors)',
				get(_)('reset_player_profiles_checkbox_plus_randomize_seats') ||
					'Also randomize player seats?',
				get(_)('reset_player_profiles_checkbox_plus_clear_profile') ||
					'Also clear player profiles (name and background)?'
			],
			checkboxDefaultValue: [false, false, false]
		};

		if (isTwoPlayerMode) {
			const currentPlayers = get(players);
			const player1Name =
				currentPlayers[0]?.playerName || (get(_)('player') ? `${get(_)('player')} 1` : 'Player 1');
			const player2Name =
				currentPlayers[1]?.playerName || (get(_)('player') ? `${get(_)('player')} 2` : 'Player 2');
			confirmOptions.radioGroupLabel = get(_)('reset_game_who_starts') || 'Who should start?';
			confirmOptions.radioOptions = [
				(get(_)('reset_game_player1_starts') || '{player} starts').replace('{player}', player1Name),
				(get(_)('reset_game_player2_starts') || '{player} starts').replace('{player}', player2Name),
				get(_)('reset_game_random_start') || 'Random'
			];
			confirmOptions.radioDefaultValue = getNextStartingPlayerChoice(winnerIndex);
		}

		const currentPlayers = get(players).slice(0, playerCount);
		confirmOptions.winnerRadioGroupLabel =
			get(_)('reset_game_who_won') || 'Who won the previous game?';
		confirmOptions.winnerRadioOptions = [
			...currentPlayers.map((player) => {
				const template = get(_)('reset_game_player_won');
				return template && template !== 'reset_game_player_won'
					? template.replace('{player}', player.playerName)
					: `${player.playerName} won`;
			}),
			get(_)('reset_game_draw') || 'Draw'
		];
		confirmOptions.winnerRadioDefaultValue = winnerIndex ?? playerCount;

		const result = await showConfirm(
			get(_)('window_confirm_reset_game') || 'Are you sure you want to continue?',
			confirmOptions
		);

		if (typeof result === 'boolean') {
			// Backwards compatibility: if result is just a boolean, use it as confirmation
			if (!result) {
				return;
			}
		} else {
			// New behavior: result is an object with confirmed and checkboxValue
			if (!result.confirmed) {
				return;
			}
			if (Array.isArray(result.checkboxValue) && result.checkboxValue.length >= 1) {
				resetProfiles = result.checkboxValue[0] || false;
			}
			if (Array.isArray(result.checkboxValue) && result.checkboxValue.length >= 2) {
				randomizeSeats = result.checkboxValue[1] || false;
			}
			if (Array.isArray(result.checkboxValue) && result.checkboxValue.length >= 3) {
				clearProfiles = result.checkboxValue[2] || false;
			}
			if (Array.isArray(result.checkboxValue) && result.checkboxValue.length >= 4) {
				randomizeProfiles = result.checkboxValue[3] || false;
			}
			if (typeof result.checkboxValue === 'boolean') {
				// Backwards compatibility: if checkboxValue is just a boolean, use it to decide whether to reset profiles
				resetProfiles = result.checkboxValue ?? false;
			}
			if (isTwoPlayerMode && typeof result.radioValue === 'number') {
				startingPlayerChoice = result.radioValue;
			}
			if (typeof result.winnerRadioValue === 'number') {
				winnerIndex =
					result.winnerRadioValue >= 0 && result.winnerRadioValue < playerCount
						? result.winnerRadioValue
						: null;
			}
		}
	}

	const startingLifeTotal = get(appSettings).startingLifeTotal;
	if (winnerIndex !== null) {
		recordAchievementMatchWinner();
	}
	const shouldKeepGlobalTimerRunning =
		isTwoPlayerMode && get(appSettings).globalGameTimerEnabled && startingPlayerChoice !== 2;

	// Snapshot the completed game before any history is cleared so statistics survive the reset.
	const currentLifeHistory = get(lifeHistory);
	const currentTurnStats = get(turnTimeStats);
	const currentAppState = get(appState);
	if (currentLifeHistory.length >= 2) {
		if (winnerIndex === null) {
			recordAchievementPerfectDraw();
		}
		const firstSnapshot = currentLifeHistory[0];
		const lastSnapshot = currentLifeHistory[currentLifeHistory.length - 1];
		const startTs = firstSnapshot.timestamp;
		const endTs = lastSnapshot.timestamp;
		const durationSeconds = Math.max(0, Math.round((endTs - startTs) / 1000));
		const activePlayerCount = get(appSettings).playerCount;
		const playerStats = firstSnapshot.players.slice(0, activePlayerCount).map((p, idx) => ({
			name: p.name,
			lifeAtEnd: lastSnapshot.players[idx]?.life ?? p.life,
			turnSeconds: currentTurnStats.playerSeconds[idx] ?? 0
		}));
		recordCompletedGame({
			timestamp: endTs,
			startTimestamp: startTs,
			durationSeconds,
			playerCount: activePlayerCount,
			startingLife: startingLifeTotal,
			startingPlayerIndex: currentAppState.startingPlayerIndex,
			endingTurnCount:
				typeof currentAppState.turnCount === 'number' && currentAppState.turnCount > 0
					? currentAppState.turnCount
					: null,
			playerStats,
			winnerIndex
		});
	}

	removeFirstPlace();
	resetResources();
	clearGameHistory();
	clearLifeHistory();
	resetTurnTimeStats();
	resetAchievementTurnTracking();
	addGameHistoryEntry({
		playerId: 0,
		playerName: '',
		kind: 'gameRestart',
		payload: {}
	});

	// reset current turn and turn count
	setCurrentTurn(0, false);
	for (const timer of breakingGlassResetTimers.values()) clearTimeout(timer);
	breakingGlassResetTimers.clear();
	if (!shouldKeepGlobalTimerRunning) {
		globalGameTimer.resetForNewGame();
	}
	setDayNightCycleEnabled(false);
	setRoturierCycleEnabled(false);
	appState.update((data) => ({
		...data,
		currentTurn: -1,
		turnCount: 0,
		startingPlayerIndex: null
	}));
	vibrate(30);

	// reset the lifeChangeHistoryResetKey to trigger any dependent components to reset their history
	lifeChangeHistoryResetKey.update((value) => value + 1);

	// Reset life totals and optionally profiles for all players
	const randomProfileNames = randomizeProfiles ? generateUniqueRandomPlayerNames(playerCount) : [];
	players.update((currentPlayers) => {
		return currentPlayers.map((player, index) => {
			// Clear any existing timer for this player
			if (resetTimers[player.id]) {
				clearTimeout(resetTimers[player.id]);
				delete resetTimers[player.id]; // Remove the timer reference
			}

			const updatedPlayer = {
				...player,
				lifeTotal: startingLifeTotal,
				breakingGlassDamage: 0,
				breakingGlassRoots: [],
				tempLifeDiff: 0, // Reset tempLifeDiff to 0
				poison: 0,
				vanguard: null,
				vanguardChoices: [],
				treacheryRole: null,
				treacheryCard: null,
				treacherySeen: false,
				usualTokens: {},
				statusEffects: {
					commanderDamage: [], // Reset commander damage totals (legacy compatibility)
					commanderDamageBySource: [], // Reset partner commander damage sources
					partnerMode: false
				}
			};

			// If resetProfiles is enabled, reset color and backgroundImage to defaults
			if (resetProfiles) {
				// The .color is randomly chosen among two lists of options as when generating default players
				const first_choices = ['white', 'blue', 'black', 'red', 'green'];
				const second_choices = [
					'mud',
					'metalicgray',
					'gold',
					'purple',
					'pink',
					'orange',
					'lightgreen'
				];
				const color = `${first_choices[secureRandomInt(0, first_choices.length - 1)]},${second_choices[secureRandomInt(0, second_choices.length - 1)]}`;

				updatedPlayer.color = color;
				updatedPlayer.backgroundImage = null;
			}

			if (randomizeProfiles && index < playerCount) {
				const first_choices = ['white', 'blue', 'black', 'red', 'green'];
				const second_choices = [
					'mud',
					'metalicgray',
					'gold',
					'purple',
					'pink',
					'orange',
					'lightgreen'
				];
				updatedPlayer.playerName =
					randomProfileNames[index] || `${get(_)('player') || 'Player'} ${player.id}`;
				updatedPlayer.color = `${first_choices[secureRandomInt(0, first_choices.length - 1)]},${second_choices[secureRandomInt(0, second_choices.length - 1)]}`;
				updatedPlayer.backgroundImage = null;
				updatedPlayer.backgroundArtist = null;
				updatedPlayer.backgroundSet = null;
			}

			// If clearProfiles is enabled, reset color to white and backgroundImage to null, regardless of resetProfiles value
			if (clearProfiles) {
				updatedPlayer.color = 'white';
				updatedPlayer.backgroundImage = null;
				updatedPlayer.playerName = get(_)('player')
					? `${get(_)('player')} ${player.id}`
					: `Player ${player.id}`;
			}

			return updatedPlayer;
		});
	});

	if (randomizeProfiles) {
		const randomizedPlayers = get(players).slice(0, playerCount);
		for (const player of randomizedPlayers) {
			const payload = await fetchScryfallImageForName(player.playerName);
			if (payload?.imageUrl) {
				setPlayerBackgroundImage(player.id, payload);
			}
		}
	}

	// Shuffle the array of players, if randomizeSeats is enabled
	if (randomizeSeats) {
		players.update((currentPlayers) => {
			// only shuffle the active players, keep the useless slots at the end of the list
			const activeCount = get(appSettings).playerCount || 4;
			const activePlayers = currentPlayers.slice(0, activeCount);
			const inactivePlayers = currentPlayers.slice(activeCount);
			return [...shuffle(activePlayers), ...inactivePlayers];
		});
		// Seat-based components and handlers use 1-based player ids.
		// After shuffling, reassign ids to match the new seat positions.
		players.update((currentPlayers) => {
			return currentPlayers.map((player, index) => {
				return {
					...player,
					id: index + 1
				};
			});
		});
	}

	await assignRandomVanguardsForGame();
	await assignRandomTreacheryForGame();
	dismissFirstPlayerTouchSelection();

	if (isTwoPlayerMode && startingPlayerChoice !== 2) {
		// Directly set the chosen player as the starting player (no spin animation)
		setFirstPlayer(startingPlayerChoice);
	} else if (!isTwoPlayerMode && playerCount >= 3 && playerCount <= 8) {
		if (!startFirstPlayerTouchSelectionRound()) {
			spinToSelectFirstPlayer();
		}
	} else {
		spinToSelectFirstPlayer();
	}

	playGameplaySound('gameReset');

	recordImmediateSnapshot(get(players));
};

/**
 * Mélange un tableau de manière efficace et impartiale.
 * @param {Array} array - Le tableau à mélanger (modifié en place).
 */
function shuffle(array: any[]) {
	return secureShuffle(array);
}

/**
 * Applies a relative life delta to a player and records it in history.
 * @param {number} playerId Target player id.
 * @param {number} amount Signed delta to add to current life total.
 * @returns {void}
 */
export const setPlayerLifeTotal = (playerId: number, amount: number) => {
	if (!Number.isFinite(amount) || !Number.isSafeInteger(amount)) return;
	const beforePlayers = get(players);
	const targetBefore = beforePlayers.find((player) => player.id === playerId);
	if (!targetBefore) return;
	const oldLifeTotal = targetBefore.lifeTotal;
	const snapshot = {
		id: targetBefore.id,
		playerName: targetBefore.playerName
	};

	updatePlayersAndPlayEliminationSounds((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				return {
					...player,
					lifeTotal:
						player.lifeTotal === Infinity
							? Infinity
							: Math.max(-MAX_LIFE_TOTAL, Math.min(MAX_LIFE_TOTAL, player.lifeTotal + amount))
				};
			}
			return player;
		});
	});

	const newLifeTotal = get(players).find((player) => player.id === playerId)?.lifeTotal;
	if (newLifeTotal !== undefined && newLifeTotal !== oldLifeTotal) {
		const lifeAchievementTarget = get(players).find((player) => player.id === playerId);
		recordPlayerLifeAchievement(playerId, newLifeTotal);
		if (amount > 0) {
			recordAchievementLifeGain(
				playerId,
				amount,
				get(appState).currentTurn,
				oldLifeTotal,
				newLifeTotal
			);
		} else {
			recordAchievementDamageDealt(Math.abs(amount), get(appState).currentTurn);
		}
		const updatedTarget = get(players).find((player) => player.id === playerId);
		if (updatedTarget && isEliminated(updatedTarget)) {
			recordAchievementElimination(playerId, get(appState).currentTurn);
		}
		if (amount >= 10) triggerFunMessage('bigLifeGain', playerId);
		if (amount <= -10) triggerFunMessage('bigLifeDamage', playerId);
		addGameHistoryEntry({
			playerId: snapshot.id,
			playerName: snapshot.playerName,
			kind: amount > 0 ? 'positiveLife' : 'negativeLife',
			payload: {
				from: oldLifeTotal,
				to: newLifeTotal
			}
		});
		recordSnapshot(get(players));
	}
};

// Set the player's life total to an absolute value (clamped according to settings)
export const addPlayerBreakingGlassDamage = (playerId: number, damage: number) => {
	if (!Number.isFinite(damage) || damage <= 0) return;
	const roundedDamage = Math.max(0, Math.round(damage));
	players.update((currentPlayers) =>
		currentPlayers.map((player) =>
			player.id === playerId
				? {
						...player,
						breakingGlassDamage: Math.min(
							999,
							Math.max(0, player.breakingGlassDamage ?? 0) + roundedDamage
						)
					}
				: player
		)
	);
};

/**
 * Sets absolute life total for one player, clamped by game rules.
 * Also computes a temporary visual delta and records history entry when value changes.
 * @param {number} playerId Target player id.
 * @param {number} value Desired absolute life total.
 * @returns {void}
 */
export const setPlayerLifeAbsolute = (playerId: number, value: number) => {
	const currentPlayers = get(players);
	const player = currentPlayers.find((p) => p.id === playerId);
	if (!player) return;

	if (value !== Infinity && !Number.isSafeInteger(value)) {
		console.error('Invalid life total:', value);
		return;
	}
	const minAllowed = canUseNegativeLife(player, value) ? -MAX_LIFE_TOTAL : 0;

	const newLifeTotal = value === Infinity ? Infinity : Math.max(minAllowed, value);
	if (newLifeTotal === player.lifeTotal) return;
	const diff = newLifeTotal - player.lifeTotal;
	const snapshot = {
		id: player.id,
		playerName: player.playerName
	};

	// Update the life total
	updatePlayersAndPlayEliminationSounds((currentPlayers) => {
		return currentPlayers.map((p) => {
			if (p.id === playerId) {
				return {
					...p,
					lifeTotal: newLifeTotal,
					breakingGlassDamage:
						diff < 0
							? Math.min(999, Math.max(0, p.breakingGlassDamage ?? 0) + Math.abs(diff))
							: p.breakingGlassDamage
				};
			}
			return p;
		});
	});
	if (diff < 0) schedulePlayerBreakingGlassReset(playerId);

	// Show a temporary diff indicator similar to incremental changes
	if (diff !== 0) {
		const lifeChangedTarget = get(players).find((candidate) => candidate.id === playerId);
		if (lifeChangedTarget) {
			recordPlayerLifeAchievement(playerId, newLifeTotal);
		}
		if (diff > 0) {
			recordAchievementLifeGain(
				playerId,
				diff,
				get(appState).currentTurn,
				player.lifeTotal,
				newLifeTotal
			);
		} else {
			recordAchievementDamageDealt(Math.abs(diff), get(appState).currentTurn);
		}
		const updatedTarget = get(players).find((player) => player.id === playerId);
		if (updatedTarget && isEliminated(updatedTarget)) {
			recordAchievementElimination(playerId, get(appState).currentTurn);
		}
		if (diff >= 10) triggerFunMessage('bigLifeGain', playerId);
		if (diff <= -10) triggerFunMessage('bigLifeDamage', playerId);
		addGameHistoryEntry({
			playerId: snapshot.id,
			playerName: snapshot.playerName,
			kind: diff > 0 ? 'positiveLife' : 'negativeLife',
			payload: {
				from: player.lifeTotal,
				to: newLifeTotal
			}
		});

		if (Number.isFinite(diff)) {
			playLifeTapBurstSound(Math.abs(diff), diff > 0 ? 'heal' : 'damage');
			setTempLifeDiff(playerId, diff > 0 ? 'add' : 'subtract', Math.abs(diff));
		}

		recordSnapshot(get(players));
	}
};

type LifeBurstState = {
	count: number;
	timer: ReturnType<typeof setTimeout> | null;
};

const LIFE_BURST_DEBOUNCE_MS = 650;
const lifeBurstMap = new Map<string, LifeBurstState>();

const flushLifeBurst = (key: string, lifeType: App.Player.LifeMoveType) => {
	const burst = lifeBurstMap.get(key);
	if (!burst) return;
	if (burst.timer) {
		clearTimeout(burst.timer);
	}
	lifeBurstMap.delete(key);

	if (burst.count <= 0) return;
	playLifeTapBurstSound(burst.count, lifeType === 'subtract' ? 'damage' : 'heal');
	if (burst.count >= 10) {
		const playerId = Number(key.split(':')[0]);
		if (Number.isSafeInteger(playerId)) {
			triggerFunMessage(lifeType === 'subtract' ? 'bigLifeDamage' : 'bigLifeGain', playerId);
		}
	}
};

const queueLifeBurst = (playerId: number, lifeType: App.Player.LifeMoveType, increment: number) => {
	const key = `${playerId}:${lifeType}`;
	const existing = lifeBurstMap.get(key);
	const nextCount = (existing?.count ?? 0) + increment;
	if (existing?.timer) {
		clearTimeout(existing.timer);
	}
	const timer = setTimeout(() => {
		flushLifeBurst(key, lifeType);
	}, LIFE_BURST_DEBOUNCE_MS);
	lifeBurstMap.set(key, {
		count: nextCount,
		timer
	});
};

type CommanderBurstState = {
	count: number;
	timer: ReturnType<typeof setTimeout> | null;
};

const COMMANDER_BURST_DEBOUNCE_MS = 650;
const commanderBurstMap = new Map<string, CommanderBurstState>();

const flushCommanderBurst = (key: string) => {
	const burst = commanderBurstMap.get(key);
	if (!burst) return;
	if (burst.timer) clearTimeout(burst.timer);
	commanderBurstMap.delete(key);

	if (burst.count >= 5) {
		const playerId = Number(key.split(':')[0]);
		if (Number.isSafeInteger(playerId)) {
			triggerFunMessage('commanderDamage', playerId);
		}
	}
};

const queueCommanderBurst = (
	playerId: number,
	fromPlayerId: number,
	sourceSlot: number,
	delta: number
) => {
	const direction = delta > 0 ? 'up' : 'down';
	const key = `${playerId}:${fromPlayerId}:${sourceSlot}:${direction}`;
	const existing = commanderBurstMap.get(key);
	const nextCount = (existing?.count ?? 0) + Math.abs(delta);
	if (existing?.timer) clearTimeout(existing.timer);

	const timer = setTimeout(() => {
		flushCommanderBurst(key);
	}, COMMANDER_BURST_DEBOUNCE_MS);
	commanderBurstMap.set(key, {
		count: nextCount,
		timer
	});
};

export const manageLifeTotal = (
	type: App.Player.LifeMoveType,
	playerId: number,
	amount: number = 1
) => {
	if (!Number.isFinite(amount) || !Number.isSafeInteger(amount)) return;
	const beforePlayers = get(players);
	const targetBefore = beforePlayers.find((player) => player.id === playerId);
	if (!targetBefore) return;

	// removeFirstPlace();
	if (amount <= 1) {
		vibrate(10);
	} else {
		vibrate(40);
	}

	updatePlayersAndPlayEliminationSounds((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				let newLifeTotal = player.lifeTotal;

				if (type === 'add') {
					newLifeTotal += amount;
				} else if (type === 'subtract') {
					newLifeTotal -= amount;
				}

				// Ensure the life total is within acceptable bounds
				// allow negative life totals when enabled globally or per-player
				const minAllowed = canUseNegativeLife(player, newLifeTotal) ? -MAX_LIFE_TOTAL : 0;
				if (newLifeTotal !== Infinity) {
					newLifeTotal = Math.max(minAllowed, Math.min(MAX_LIFE_TOTAL, newLifeTotal));
				}
				const lifeDamage = type === 'subtract' ? Math.max(0, player.lifeTotal - newLifeTotal) : 0;

				return {
					...player,
					lifeTotal: newLifeTotal,
					breakingGlassDamage:
						lifeDamage > 0
							? Math.min(999, Math.max(0, player.breakingGlassDamage ?? 0) + lifeDamage)
							: player.breakingGlassDamage
				};
			}
			return player;
		});
	});

	const targetAfter = get(players).find((player) => player.id === playerId);
	if (targetAfter && targetAfter.lifeTotal !== targetBefore.lifeTotal) {
		if (type === 'subtract') schedulePlayerBreakingGlassReset(playerId);
		recordPlayerLifeAchievement(playerId, targetAfter.lifeTotal);
		if (type === 'add') {
			recordAchievementLifeGain(
				playerId,
				amount,
				get(appState).currentTurn,
				targetBefore.lifeTotal,
				targetAfter.lifeTotal
			);
		} else if (type === 'subtract') {
			recordAchievementDamageDealt(amount, get(appState).currentTurn);
		}
		if (isEliminated(targetAfter)) {
			recordAchievementElimination(playerId, get(appState).currentTurn);
		}
		setTempLifeDiff(playerId, type, Math.abs(targetAfter.lifeTotal - targetBefore.lifeTotal));
		queueLifeBurst(playerId, type, amount);

		addGameHistoryEntry({
			playerId: targetAfter.id,
			playerName: targetAfter.playerName,
			kind: type === 'add' ? 'positiveLife' : 'negativeLife',
			mergeKey: `life:${targetAfter.id}:${type}`,
			payload: {
				from: targetBefore.lifeTotal,
				to: targetAfter.lifeTotal
			}
		});
		recordSnapshot(get(players));
	}
};

/**
 * Updates displayed player name.
 * @param {number} playerId Target player id.
 * @param {string} playerName New player name.
 * @returns {void}
 */
export const setPlayerName = (playerId: number, playerName: string) => {
	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				return {
					...player,
					playerName: playerName
				};
			}
			return player;
		});
	});
};

/**
 * Rewrites player ids to remain 1-based seat indexes after reorder/swap operations.
 * @param {App.Player.Data[]} list Player array in visual seat order.
 * @returns {App.Player.Data[]} Same list with normalized seat ids.
 */
const normalizeSeatIds = (list: App.Player.Data[]) => {
	return list.map((player, index) => ({
		...player,
		id: index + 1
	}));
};

/**
 * Remaps commander-damage arrays when two seat indices are swapped.
 * Damage entries are indexed by source seat, so they must be swapped globally too.
 * @param {App.Player.Data[]} list Player array after seat swap.
 * @param {number} fromIndex Source seat index (0-based).
 * @param {number} toIndex Target seat index (0-based).
 * @param {number} activeCount Number of active seats.
 * @returns {App.Player.Data[]} Players with remapped commander damage data.
 */
const remapCommanderDamageForSeatSwap = (
	list: App.Player.Data[],
	fromIndex: number,
	toIndex: number,
	activeCount: number
) => {
	return list.map((player) => {
		const statusEffects = player.statusEffects;
		if (!statusEffects) return player;

		let changed = false;
		const nextStatusEffects = { ...statusEffects };

		if (Array.isArray(statusEffects.commanderDamageBySource)) {
			const targetLength = Math.max(activeCount, statusEffects.commanderDamageBySource.length);
			const remappedBySource = Array.from({ length: targetLength }, (_, index) =>
				normalizeCommanderDamagePair(statusEffects.commanderDamageBySource?.[index])
			);
			[remappedBySource[fromIndex], remappedBySource[toIndex]] = [
				remappedBySource[toIndex],
				remappedBySource[fromIndex]
			];

			nextStatusEffects.commanderDamageBySource = remappedBySource;
			nextStatusEffects.commanderDamage = remappedBySource.map((pair) => pair[0] + pair[1]);
			changed = true;
		} else if (Array.isArray(statusEffects.commanderDamage)) {
			const targetLength = Math.max(activeCount, statusEffects.commanderDamage.length);
			const remappedLegacy = Array.from({ length: targetLength }, (_, index) =>
				clampCommanderDamageAmount(Number(statusEffects.commanderDamage?.[index] ?? 0))
			);
			[remappedLegacy[fromIndex], remappedLegacy[toIndex]] = [
				remappedLegacy[toIndex],
				remappedLegacy[fromIndex]
			];

			nextStatusEffects.commanderDamage = remappedLegacy;
			changed = true;
		}

		if (!changed) return player;

		return {
			...player,
			statusEffects: nextStatusEffects
		};
	});
};

// Swap exactly two player seats (0-based indices).
// This keeps seat-based ids consistent with visual positions.
/**
 * Swaps two active seats by index and renormalizes player ids.
 * @param {number} fromIndex Source seat index (0-based).
 * @param {number} toIndex Target seat index (0-based).
 * @returns {void}
 */
export const swapPlayersSeats = (fromIndex: number, toIndex: number) => {
	players.update((currentPlayers) => {
		const n = currentPlayers.length;
		const activeCount = get(appSettings).playerCount || n;
		if (fromIndex < 0 || toIndex < 0 || fromIndex >= activeCount || toIndex >= activeCount) {
			return currentPlayers;
		}
		if (fromIndex === toIndex) return currentPlayers;

		const newPlayers = currentPlayers.slice();
		[newPlayers[fromIndex], newPlayers[toIndex]] = [newPlayers[toIndex], newPlayers[fromIndex]];
		const remappedPlayers = remapCommanderDamageForSeatSwap(
			newPlayers,
			fromIndex,
			toIndex,
			activeCount
		);
		return normalizeSeatIds(remappedPlayers);
	});
};

// Reorder players array by moving element at fromIndex to toIndex (0-based indices)
/**
 * Reorders seats by delegating to swap behavior used by draggable UI.
 * @param {number} fromIndex Source seat index.
 * @param {number} toIndex Destination seat index.
 * @returns {void}
 */
export const reorderPlayers = (fromIndex: number, toIndex: number) => {
	swapPlayersSeats(fromIndex, toIndex);
};

export const setTempLifeDiff = (
	playerId: number,
	type: App.Player.LifeMoveType,
	amount: number
) => {
	players.update((currentPlayers) => {
		return currentPlayers.map((player) => {
			if (player.id === playerId) {
				let tempLifeDiff = player.tempLifeDiff;
				if (type === 'add') {
					tempLifeDiff += amount;
				} else if (type === 'subtract') {
					tempLifeDiff -= amount;
				}

				if (resetTimers[playerId]) {
					clearTimeout(resetTimers[playerId]);
				}

				resetTimers[playerId] = setTimeout(() => {
					players.update((currentPlayers) => {
						return currentPlayers.map((p) => {
							if (p.id === playerId) {
								return {
									...p,
									tempLifeDiff: 0
								};
							}
							return p;
						});
					});
				}, 3000);

				return {
					...player,
					tempLifeDiff
				};
			}
			return player;
		});
	});
};

/**
 * Clears the `isFirst` flag for all players.
 * @returns {void}
 */
export const removeFirstPlace = () => {
	players.update((currentPlayers) => {
		return currentPlayers.map((player) => ({
			...player,
			isFirst: false
		}));
	});
};

export const spinning = writable(false);

type FirstPlayerTouchPhase = 'idle' | 'collecting' | 'animating' | 'winner';

type FirstPlayerTouchSelectionState = {
	phase: FirstPlayerTouchPhase;
	requiredPlayers: number;
	activePointersByPlayerId: Record<number, number>;
	winnerPlayerId: number | null;
};

const firstPlayerTouchSelectionInitialState: FirstPlayerTouchSelectionState = {
	phase: 'idle',
	requiredPlayers: 0,
	activePointersByPlayerId: {},
	winnerPlayerId: null
};

const FIRST_PLAYER_TOUCH_ANIMATION_MS_MIN = 2000;
const FIRST_PLAYER_TOUCH_ANIMATION_MS_MAX = 3000;
const FIRST_PLAYER_TOUCH_WINNER_DISPLAY_MS = 5000;

let firstPlayerTouchAnimationTimeout: ReturnType<typeof setTimeout> | null = null;
let firstPlayerTouchWinnerDisplayTimeout: ReturnType<typeof setTimeout> | null = null;

export const firstPlayerTouchSelection = writable<FirstPlayerTouchSelectionState>(
	firstPlayerTouchSelectionInitialState
);

const clearFirstPlayerTouchSelectionTimers = () => {
	if (firstPlayerTouchAnimationTimeout) {
		clearTimeout(firstPlayerTouchAnimationTimeout);
		firstPlayerTouchAnimationTimeout = null;
	}
	if (firstPlayerTouchWinnerDisplayTimeout) {
		clearTimeout(firstPlayerTouchWinnerDisplayTimeout);
		firstPlayerTouchWinnerDisplayTimeout = null;
	}
};

export const dismissFirstPlayerTouchSelection = () => {
	clearFirstPlayerTouchSelectionTimers();
	firstPlayerTouchSelection.set(firstPlayerTouchSelectionInitialState);
};

export const startFirstPlayerTouchSelectionRound = () => {
	const settings = get(appSettings);
	const requiredPlayers = settings.playerCount;
	if (!settings.requireTouchBeforeRandomStart) {
		dismissFirstPlayerTouchSelection();
		return false;
	}
	if (requiredPlayers < 3 || requiredPlayers > 8) {
		dismissFirstPlayerTouchSelection();
		return false;
	}

	clearFirstPlayerTouchSelectionTimers();
	firstPlayerTouchSelection.set({
		phase: 'collecting',
		requiredPlayers,
		activePointersByPlayerId: {},
		winnerPlayerId: null
	});

	return true;
};

const resolveFirstPlayerTouchSelectionWinner = (
	state: FirstPlayerTouchSelectionState = get(firstPlayerTouchSelection)
) => {
	if (state.phase !== 'animating') return;
	const participantPlayerIds = Object.keys(state.activePointersByPlayerId)
		.map((id) => Number(id))
		.filter((id) => Number.isFinite(id));
	if (participantPlayerIds.length === 0) {
		dismissFirstPlayerTouchSelection();
		return;
	}

	const winnerPlayerId =
		participantPlayerIds[secureRandomInt(0, participantPlayerIds.length - 1)] ?? null;

	if (winnerPlayerId === null) {
		dismissFirstPlayerTouchSelection();
		return;
	}

	setFirstPlayer(winnerPlayerId - 1);
	vibrate(24);
	firstPlayerTouchSelection.set({
		...state,
		phase: 'winner',
		winnerPlayerId
	});

	firstPlayerTouchWinnerDisplayTimeout = setTimeout(() => {
		dismissFirstPlayerTouchSelection();
	}, FIRST_PLAYER_TOUCH_WINNER_DISPLAY_MS);
};

export const registerFirstPlayerSelectionTouch = (playerId: number, pointerId: number) => {
	const state = get(firstPlayerTouchSelection);
	if (state.phase !== 'collecting') return;
	if (playerId < 1 || playerId > state.requiredPlayers) return;
	if (state.activePointersByPlayerId[playerId] !== undefined) return;
	if (Object.values(state.activePointersByPlayerId).includes(pointerId)) return;

	const nextActivePointersByPlayerId = {
		...state.activePointersByPlayerId,
		[playerId]: pointerId
	};
	const activeCount = Object.keys(nextActivePointersByPlayerId).length;

	if (activeCount >= state.requiredPlayers) {
		const animationMs =
			FIRST_PLAYER_TOUCH_ANIMATION_MS_MIN +
			secureRandomInt(0, FIRST_PLAYER_TOUCH_ANIMATION_MS_MAX - FIRST_PLAYER_TOUCH_ANIMATION_MS_MIN);
		const animatingState: FirstPlayerTouchSelectionState = {
			...state,
			phase: 'animating',
			activePointersByPlayerId: nextActivePointersByPlayerId
		};
		clearFirstPlayerTouchSelectionTimers();
		firstPlayerTouchSelection.set(animatingState);
		firstPlayerTouchAnimationTimeout = setTimeout(() => {
			resolveFirstPlayerTouchSelectionWinner(animatingState);
		}, animationMs);
		return;
	}

	firstPlayerTouchSelection.set({
		...state,
		activePointersByPlayerId: nextActivePointersByPlayerId
	});
};

export const releaseFirstPlayerSelectionTouch = (pointerId: number) => {
	const state = get(firstPlayerTouchSelection);
	if (state.phase !== 'collecting') return;
	if (!Object.values(state.activePointersByPlayerId).includes(pointerId)) return;

	// Any early release before all players are holding should reset the entire round.
	firstPlayerTouchSelection.set({
		...state,
		activePointersByPlayerId: {}
	});
};

export const skipFirstPlayerTouchSelection = () => {
	const state = get(firstPlayerTouchSelection);
	if (state.phase === 'idle') return;
	dismissFirstPlayerTouchSelection();
	if (state.phase === 'collecting' || state.phase === 'animating') {
		spinToSelectFirstPlayer();
	}
};

const pickRandomSeatIndex = (totalPlayers: number): number => {
	if (totalPlayers <= 0) return 0;
	const settings = get(appSettings);
	if (!settings.useWeightedStartingPlayer) {
		return secureRandomInt(0, totalPlayers - 1);
	}
	return pickWeightedIndex(settings.startingPlayerProbabilities ?? [], totalPlayers);
};

/**
 * Marks one seat as starting player and aligns turn state accordingly.
 * @param {number} playerIndex Starting player seat index (0-based).
 * @returns {void}
 */
export const setFirstPlayer = (playerIndex: number) => {
	players.update((currentPlayers) => {
		return currentPlayers.map((player, index) => ({
			...player,
			isFirst: index === playerIndex,
			highlighted: false,
			isDead: false
		}));
	});
	setCurrentTurn(playerIndex, true, true);
};

/**
 * Runs animated seat-highlighting roulette and chooses the starting player.
 * Uses weighted probabilities when enabled in settings.
 * @returns {void}
 */
export const spinToSelectFirstPlayer = () => {
	const totalPlayers = get(appSettings).playerCount;
	if (totalPlayers === 0) return;
	const chosenIndex = pickRandomSeatIndex(totalPlayers);

	if (totalPlayers != 2) {
		playFirstPlayerSelectionSound();
	}
	spinning.set(true);
	let currentIndex = 0;
	const extraRounds = secureRandomInt(7, 10);
	let spinCount = extraRounds * totalPlayers + chosenIndex + 1;
	let intervalTime = 25;
	const finalPauseTime = 100;

	/**
	 * Executes one animation step of the starting-player roulette.
	 * @returns {void}
	 */
	const spin = () => {
		players.update((currentPlayers) => {
			return currentPlayers.map((player, index) => {
				return {
					...player,
					highlighted: index === currentIndex % totalPlayers
				};
			});
		});

		currentIndex++;
		spinCount--;

		if (spinCount > 0) {
			intervalTime += 10;
			setTimeout(spin, intervalTime);
		} else {
			setTimeout(() => {
				stopFirstPlayerSelectionSound();
				spinning.set(false);
				players.update((currentPlayers) => {
					return currentPlayers.map((player, index) => {
						return {
							...player,
							isFirst: index === (currentIndex - 1) % totalPlayers,
							highlighted: false,
							isDead: false
						};
					});
				});
				// set the current turn to the selected starting player
				setCurrentTurn((currentIndex - 1 + totalPlayers) % totalPlayers, true, true);
			}, finalPauseTime);
		}
	};

	spin();
};

/**
 * Runs a short roulette animation and selects a random active player for modal display.
 * @returns {void}
 */
export const spinToSelectRandomPlayer = () => {
	const totalPlayers = get(appSettings).playerCount;
	if (totalPlayers === 0) return;
	const chosenIndex = pickRandomSeatIndex(totalPlayers);

	spinning.set(true);
	let currentIndex = 0;
	const extraRounds = secureRandomInt(2, 3);
	let spinCount = extraRounds * totalPlayers + chosenIndex + 1;
	let intervalTime = 10;
	const finalPauseTime = 100;

	/**
	 * Executes one animation step for random-player roulette.
	 * @returns {void}
	 */
	const spin = () => {
		players.update((currentPlayers) => {
			return currentPlayers.map((player, index) => {
				return {
					...player,
					highlighted: index === currentIndex % totalPlayers
				};
			});
		});

		currentIndex++;
		spinCount--;

		if (spinCount > 0) {
			intervalTime += 10;
			setTimeout(spin, intervalTime);
		} else {
			setTimeout(() => {
				spinning.set(false);
				players.update((currentPlayers) => {
					return currentPlayers.map((player, index) => {
						return {
							...player,
							highlighted: false
						};
					});
				});
				const chosenIndex = (currentIndex - 1) % totalPlayers;
				selectRandomPlayer(chosenIndex);
			}, finalPauseTime);
		}
	};

	return spin();
};
