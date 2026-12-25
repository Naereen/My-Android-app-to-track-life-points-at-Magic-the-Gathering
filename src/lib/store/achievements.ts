import { get, writable } from 'svelte/store';
import { persist } from './persist';
import {
	DUNGEON_ROOM_ZONES,
	OFFICIAL_FOUR_DUNGEONS,
	type OfficialFourDungeonId
} from '$lib/data/dungeonZones';

export type AchievementId =
	| 'first_blood'
	| 'triple_threat'
	| 'life_well_lived'
	| 'sneaky_snake'
	| 'turn_veteran'
	| 'match_winner'
	| 'phoenix_rising'
	| 'glass_cannon'
	| 'century_club'
	| 'poison_professional'
	| 'commander_veteran'
	| 'monarch_maker'
	| 'status_collector'
	| 'turn_marathoner'
	| 'ten_match_wins'
	| 'no_mercy'
	| 'perfect_draw'
	| 'krarks_thumb'
	| 'day_night_full_cycle'
	| 'roturier_full_cycle'
	| 'infinite_life'
	| 'negative_life_survival'
	| 'player_panel_drag_drop'
	| 'game_log_undo'
	| 'life_total_chart'
	| 'turn_timers_stats'
	| 'statistics_cleanup'
	| 'p2p_connection'
	| 'broadcast_relay_server'
	| 'emblem_modal'
	| 'dungeon_modal'
	| 'dungeon_meeple_move'
	| 'dungeon_first_start'
	| 'dungeon_first_finish'
	| 'dungeon_explore_all_four'
	| 'dungeon_finish_all_four'
	| 'scryfall_search'
	| 'scryfall_rulings'
	| 'scryfall_editions'
	| 'scryfall_legality'
	| 'shogun_treachery_roles'
	| 'vanguard_roles'
	| 'bounty_claim'
	| 'planechase_die'
	| 'archenemy_scheme'
	| 'turn_timer_overtime'
	| 'game_timer_overtime'
	| 'ring_level_4'
	| 'speed_level_4'
	| 'curious_mage'
	| 'ruby_storm_specialist'
	| 'long_turn';

export type AchievementDefinition = {
	id: AchievementId;
	icon: string;
	titleKey: string;
	descriptionKey: string;
};

export const achievements: AchievementDefinition[] = [
	{
		id: 'first_blood',
		icon: '⚔️',
		titleKey: 'achievement_first_blood_title',
		descriptionKey: 'achievement_first_blood_description'
	},
	{
		id: 'triple_threat',
		icon: '💥',
		titleKey: 'achievement_triple_threat_title',
		descriptionKey: 'achievement_triple_threat_description'
	},
	{
		id: 'life_well_lived',
		icon: '💚',
		titleKey: 'achievement_life_well_lived_title',
		descriptionKey: 'achievement_life_well_lived_description'
	},
	{
		id: 'sneaky_snake',
		icon: '🐍',
		titleKey: 'achievement_sneaky_snake_title',
		descriptionKey: 'achievement_sneaky_snake_description'
	},
	{
		id: 'turn_veteran',
		icon: '🏆',
		titleKey: 'achievement_turn_veteran_title',
		descriptionKey: 'achievement_turn_veteran_description'
	},
	{
		id: 'match_winner',
		icon: '👑',
		titleKey: 'achievement_match_winner_title',
		descriptionKey: 'achievement_match_winner_description'
	},
	{
		id: 'phoenix_rising',
		icon: '🔥',
		titleKey: 'achievement_phoenix_rising_title',
		descriptionKey: 'achievement_phoenix_rising_description'
	},
	{
		id: 'glass_cannon',
		icon: '🔫',
		titleKey: 'achievement_glass_cannon_title',
		descriptionKey: 'achievement_glass_cannon_description'
	},
	{
		id: 'century_club',
		icon: '💯',
		titleKey: 'achievement_century_club_title',
		descriptionKey: 'achievement_century_club_description'
	},
	{
		id: 'poison_professional',
		icon: '☠️',
		titleKey: 'achievement_poison_professional_title',
		descriptionKey: 'achievement_poison_professional_description'
	},
	{
		id: 'commander_veteran',
		icon: '🛡️',
		titleKey: 'achievement_commander_veteran_title',
		descriptionKey: 'achievement_commander_veteran_description'
	},
	{
		id: 'monarch_maker',
		icon: '🤴',
		titleKey: 'achievement_monarch_maker_title',
		descriptionKey: 'achievement_monarch_maker_description'
	},
	{
		id: 'status_collector',
		icon: '✨',
		titleKey: 'achievement_status_collector_title',
		descriptionKey: 'achievement_status_collector_description'
	},
	{
		id: 'turn_marathoner',
		icon: '🗓️',
		titleKey: 'achievement_turn_marathoner_title',
		descriptionKey: 'achievement_turn_marathoner_description'
	},
	{
		id: 'ten_match_wins',
		icon: '🌟',
		titleKey: 'achievement_ten_match_wins_title',
		descriptionKey: 'achievement_ten_match_wins_description'
	},
	{
		id: 'no_mercy',
		icon: '🪦',
		titleKey: 'achievement_no_mercy_title',
		descriptionKey: 'achievement_no_mercy_description'
	},
	{
		id: 'perfect_draw',
		icon: '🤝',
		titleKey: 'achievement_perfect_draw_title',
		descriptionKey: 'achievement_perfect_draw_description'
	},
	{
		id: 'krarks_thumb',
		icon: '👍',
		titleKey: 'achievement_krarks_thumb_title',
		descriptionKey: 'achievement_krarks_thumb_description'
	},
	{
		id: 'day_night_full_cycle',
		icon: '🌗',
		titleKey: 'achievement_day_night_full_cycle_title',
		descriptionKey: 'achievement_day_night_full_cycle_description'
	},
	{
		id: 'roturier_full_cycle',
		icon: '🌾',
		titleKey: 'achievement_roturier_full_cycle_title',
		descriptionKey: 'achievement_roturier_full_cycle_description'
	},
	{
		id: 'infinite_life',
		icon: '♾️',
		titleKey: 'achievement_infinite_life_title',
		descriptionKey: 'achievement_infinite_life_description'
	},
	{
		id: 'negative_life_survival',
		icon: '🛡️',
		titleKey: 'achievement_negative_life_survival_title',
		descriptionKey: 'achievement_negative_life_survival_description'
	},
	{
		id: 'player_panel_drag_drop',
		icon: '🖐️',
		titleKey: 'achievement_player_panel_drag_drop_title',
		descriptionKey: 'achievement_player_panel_drag_drop_description'
	},
	{
		id: 'game_log_undo',
		icon: '🕰️',
		titleKey: 'achievement_game_log_undo_title',
		descriptionKey: 'achievement_game_log_undo_description'
	},
	{
		id: 'life_total_chart',
		icon: '📈',
		titleKey: 'achievement_life_total_chart_title',
		descriptionKey: 'achievement_life_total_chart_description'
	},
	{
		id: 'turn_timers_stats',
		icon: '⏱️',
		titleKey: 'achievement_turn_timers_stats_title',
		descriptionKey: 'achievement_turn_timers_stats_description'
	},
	{
		id: 'statistics_cleanup',
		icon: '🧹',
		titleKey: 'achievement_statistics_cleanup_title',
		descriptionKey: 'achievement_statistics_cleanup_description'
	},
	{
		id: 'p2p_connection',
		icon: '📡',
		titleKey: 'achievement_p2p_connection_title',
		descriptionKey: 'achievement_p2p_connection_description'
	},
	{
		id: 'broadcast_relay_server',
		icon: '📻',
		titleKey: 'achievement_broadcast_relay_server_title',
		descriptionKey: 'achievement_broadcast_relay_server_description'
	},
	{
		id: 'emblem_modal',
		icon: '🔰',
		titleKey: 'achievement_emblem_modal_title',
		descriptionKey: 'achievement_emblem_modal_description'
	},
	{
		id: 'dungeon_modal',
		icon: '🏰',
		titleKey: 'achievement_dungeon_modal_title',
		descriptionKey: 'achievement_dungeon_modal_description'
	},
	{
		id: 'dungeon_meeple_move',
		icon: '♟️',
		titleKey: 'achievement_dungeon_meeple_move_title',
		descriptionKey: 'achievement_dungeon_meeple_move_description'
	},
	{
		id: 'dungeon_first_start',
		icon: '🗺️',
		titleKey: 'achievement_dungeon_first_start_title',
		descriptionKey: 'achievement_dungeon_first_start_description'
	},
	{
		id: 'dungeon_first_finish',
		icon: '🏁',
		titleKey: 'achievement_dungeon_first_finish_title',
		descriptionKey: 'achievement_dungeon_first_finish_description'
	},
	{
		id: 'dungeon_explore_all_four',
		icon: '🧭',
		titleKey: 'achievement_dungeon_explore_all_four_title',
		descriptionKey: 'achievement_dungeon_explore_all_four_description'
	},
	{
		id: 'dungeon_finish_all_four',
		icon: '🏆',
		titleKey: 'achievement_dungeon_finish_all_four_title',
		descriptionKey: 'achievement_dungeon_finish_all_four_description'
	},
	{
		id: 'scryfall_search',
		icon: '🔎',
		titleKey: 'achievement_scryfall_search_title',
		descriptionKey: 'achievement_scryfall_search_description'
	},
	{
		id: 'scryfall_rulings',
		icon: '📜',
		titleKey: 'achievement_scryfall_rulings_title',
		descriptionKey: 'achievement_scryfall_rulings_description'
	},
	{
		id: 'scryfall_editions',
		icon: '🗂️',
		titleKey: 'achievement_scryfall_editions_title',
		descriptionKey: 'achievement_scryfall_editions_description'
	},
	{
		id: 'scryfall_legality',
		icon: '⚖️',
		titleKey: 'achievement_scryfall_legality_title',
		descriptionKey: 'achievement_scryfall_legality_description'
	},
	{
		id: 'shogun_treachery_roles',
		icon: '🎭',
		titleKey: 'achievement_shogun_treachery_roles_title',
		descriptionKey: 'achievement_shogun_treachery_roles_description'
	},
	{
		id: 'vanguard_roles',
		icon: '🦸',
		titleKey: 'achievement_vanguard_roles_title',
		descriptionKey: 'achievement_vanguard_roles_description'
	},
	{
		id: 'bounty_claim',
		icon: '🎯',
		titleKey: 'achievement_bounty_claim_title',
		descriptionKey: 'achievement_bounty_claim_description'
	},
	{
		id: 'planechase_die',
		icon: '🎲',
		titleKey: 'achievement_planechase_die_title',
		descriptionKey: 'achievement_planechase_die_description'
	},
	{
		id: 'archenemy_scheme',
		icon: '🃏',
		titleKey: 'achievement_archenemy_scheme_title',
		descriptionKey: 'achievement_archenemy_scheme_description'
	},
	{
		id: 'turn_timer_overtime',
		icon: '⏰',
		titleKey: 'achievement_turn_timer_overtime_title',
		descriptionKey: 'achievement_turn_timer_overtime_description'
	},
	{
		id: 'game_timer_overtime',
		icon: '⌛',
		titleKey: 'achievement_game_timer_overtime_title',
		descriptionKey: 'achievement_game_timer_overtime_description'
	},
	{
		id: 'ring_level_4',
		icon: '💍',
		titleKey: 'achievement_ring_level_4_title',
		descriptionKey: 'achievement_ring_level_4_description'
	},
	{
		id: 'speed_level_4',
		icon: '🏁',
		titleKey: 'achievement_speed_level_4_title',
		descriptionKey: 'achievement_speed_level_4_description'
	},
	{
		id: 'curious_mage',
		icon: '🧙',
		titleKey: 'achievement_curious_mage_title',
		descriptionKey: 'achievement_curious_mage_description'
	},
	{
		id: 'ruby_storm_specialist',
		icon: '🔴',
		titleKey: 'achievement_ruby_storm_specialist_title',
		descriptionKey: 'achievement_ruby_storm_specialist_description'
	},
	{
		id: 'long_turn',
		icon: '⚡',
		titleKey: 'achievement_long_turn_title',
		descriptionKey: 'achievement_long_turn_description'
	}
];

export const wonAchievements = persist<AchievementId[]>('achievements', []);
export const achievementUnlockDates = persist<Record<AchievementId, string>>(
	'achievementUnlockDates',
	{} as Record<AchievementId, string>
);
export const achievementProgress = persist<Record<string, unknown>>('achievementProgress', {});
export const achievementNotification = writable<AchievementId | null>(null);

let turnLifeGain = new Map<number, number>();
let turnEliminations = new Set<number>();
let turnPoisonKills = new Set<number>();
let turnDamageDealt = 0;
let turnStatuses = new Set<string>();
const platinumAngelTimers = new Map<number, ReturnType<typeof setTimeout>>();
export const PLATINUM_ANGEL_DELAY_MS = 10_000;

const isKnownAchievement = (value: unknown): value is AchievementId =>
	achievements.some((achievement) => achievement.id === value);

const restoredAchievements = get(wonAchievements);
if (Array.isArray(restoredAchievements)) {
	const validAchievements = restoredAchievements.filter(isKnownAchievement);
	if (validAchievements.length !== restoredAchievements.length) {
		wonAchievements.set(validAchievements);
	}
	const restoredDates = get(achievementUnlockDates);
	const migrationDate = new Date().toISOString();
	let datesChanged = false;
	const nextDates = { ...restoredDates };
	for (const id of validAchievements) {
		if (!nextDates[id]) {
			nextDates[id] = migrationDate;
			datesChanged = true;
		}
	}
	if (datesChanged) achievementUnlockDates.set(nextDates);
} else {
	wonAchievements.set([]);
}

export const unlockAchievement = (id: AchievementId): boolean => {
	const won = get(wonAchievements);
	if (won.includes(id)) return false;
	wonAchievements.set([...won, id]);
	achievementUnlockDates.update((dates) => ({
		...dates,
		[id]: new Date().toISOString()
	}));
	achievementNotification.set(id);
	return true;
};

export const resetAchievement = (id: AchievementId): void => {
	const remainingAchievements = get(wonAchievements).filter(
		(achievementId) => achievementId !== id
	);
	wonAchievements.set(remainingAchievements);
	achievementUnlockDates.update((dates) => {
		const nextDates = { ...dates };
		delete nextDates[id];
		return nextDates;
	});
	if (id === 'ten_match_wins') {
		achievementProgress.update((progress) => ({ ...progress, matchWins: 0 }));
	}
};

export const beginAchievementTurn = (turnIndex: number) => {
	void turnIndex;
	turnLifeGain = new Map<number, number>();
	turnEliminations = new Set<number>();
	turnPoisonKills = new Set<number>();
	turnDamageDealt = 0;
	turnStatuses = new Set<string>();
};

export const resetAchievementTurnTracking = () => {
	beginAchievementTurn(-1);
};

export const recordAchievementLifeGain = (
	playerId: number,
	amount: number,
	currentTurnIndex: number,
	beforeLife?: number,
	afterLife?: number
) => {
	if (amount <= 0 || currentTurnIndex < 0) return;
	const playerLifeGain = (turnLifeGain.get(playerId) ?? 0) + amount;
	turnLifeGain.set(playerId, playerLifeGain);
	if (typeof beforeLife === 'number' && typeof afterLife === 'number') {
		if (beforeLife <= 10 && afterLife - beforeLife >= 30) {
			unlockAchievement('phoenix_rising');
		}
		if (afterLife >= 100) {
			unlockAchievement('century_club');
		}
	}
	if (playerLifeGain >= 40) {
		unlockAchievement('life_well_lived');
	}
};

export const recordAchievementElimination = (playerId: number, currentTurnIndex: number) => {
	if (currentTurnIndex < 0 || playerId - 1 === currentTurnIndex) return;
	turnEliminations.add(playerId);
	unlockAchievement('first_blood');
	if (turnEliminations.size >= 4) {
		unlockAchievement('no_mercy');
	}
	if (turnEliminations.size >= 3) {
		unlockAchievement('triple_threat');
	}
};

export const recordAchievementPoisonKill = (playerId: number, currentTurnIndex: number) => {
	if (currentTurnIndex < 0 || playerId - 1 === currentTurnIndex) return;
	turnPoisonKills.add(playerId);
	recordAchievementElimination(playerId, currentTurnIndex);
	if (turnPoisonKills.size >= 3) {
		unlockAchievement('sneaky_snake');
	}
};

export const recordAchievementTurnCount = (turnCount: number) => {
	if (turnCount >= 50) {
		unlockAchievement('turn_veteran');
	}
	if (turnCount >= 100) {
		unlockAchievement('turn_marathoner');
	}
};

export const recordAchievementMatchWinner = () => {
	unlockAchievement('match_winner');
	achievementProgress.update((progress) => {
		const wins = (typeof progress.matchWins === 'number' ? progress.matchWins : 0) + 1;
		if (wins >= 10) unlockAchievement('ten_match_wins');
		return { ...progress, matchWins: wins };
	});
};

export const recordAchievementPerfectDraw = () => {
	unlockAchievement('perfect_draw');
};

export const recordAchievementDamageDealt = (amount: number, currentTurnIndex: number) => {
	if (amount <= 0 || currentTurnIndex < 0) return;
	turnDamageDealt += amount;
	if (turnDamageDealt >= 20) unlockAchievement('glass_cannon');
};

export const recordAchievementPoisonCounter = (amount: number) => {
	if (amount >= 10) unlockAchievement('poison_professional');
};

export const recordAchievementCommanderDamage = (amount: number) => {
	if (amount >= 21) unlockAchievement('commander_veteran');
};

export const recordAchievementStatus = (key: string) => {
	if (key === 'monarch') unlockAchievement('monarch_maker');
	turnStatuses.add(key);
	if (turnStatuses.size >= 3) unlockAchievement('status_collector');
};

export const recordAchievementStatusLevel = (key: string, level: number) => {
	if (!Number.isFinite(level) || level !== 4) return;
	if (key === 'ringBearer') unlockAchievement('ring_level_4');
	if (key === 'startYourEngineSpeed') unlockAchievement('speed_level_4');
};

export const recordAchievementRingLevel4 = (level: number) =>
	recordAchievementStatusLevel('ringBearer', level);

export const recordAchievementSpeedLevel4 = (level: number) =>
	recordAchievementStatusLevel('startYourEngineSpeed', level);

type ProgressSetState = { [key: string]: string[] };

const getStringArray = (progress: Record<string, unknown>, key: string): string[] => {
	const value = progress[key];
	return Array.isArray(value)
		? value.filter((item): item is string => typeof item === 'string')
		: [];
};

const updateStringSet = (key: string, value: string, requiredValues?: readonly string[]) => {
	achievementProgress.update((progress) => {
		const values = new Set(getStringArray(progress, key));
		values.add(value);
		const next = [...values];
		if (requiredValues) {
			if (requiredValues.every((required) => values.has(required))) {
				if (key === 'vanguardRoles') unlockAchievement('vanguard_roles');
				else unlockAchievement('shogun_treachery_roles');
			}
		} else if (key === 'vanguardRoles' && values.size >= 16) {
			unlockAchievement('vanguard_roles');
		} else if (
			key === 'treacheryRoles' &&
			['leader', 'guardian', 'assassin', 'traitor'].every((role) => values.has(role))
		) {
			unlockAchievement('shogun_treachery_roles');
		}
		return { ...progress, [key]: next };
	});
};

export const recordAchievementKrarksThumb = (thumbCount: number) => {
	if (thumbCount >= 1) unlockAchievement('krarks_thumb');
};

let dayNightCyclePhase: 'day' | 'night' = 'day';
export const recordAchievementDayNightPhase = (phase: 'day' | 'night') => {
	if (phase === 'night' && dayNightCyclePhase === 'day') dayNightCyclePhase = 'night';
	else if (phase === 'day' && dayNightCyclePhase === 'night') {
		dayNightCyclePhase = 'day';
		unlockAchievement('day_night_full_cycle');
	} else if (phase === 'day') dayNightCyclePhase = 'day';
};

let roturierCyclePhase: 'none' | 'culture' | 'recolte' = 'none';
export const recordAchievementRoturierPhase = (phase: 'none' | 'culture' | 'recolte') => {
	if (phase === 'none') {
		roturierCyclePhase = 'none';
	} else if (phase === 'recolte' && roturierCyclePhase === 'culture') {
		roturierCyclePhase = 'recolte';
	} else if (phase === 'culture' && roturierCyclePhase === 'recolte') {
		roturierCyclePhase = 'culture';
		unlockAchievement('roturier_full_cycle');
	} else if (phase === 'culture') {
		roturierCyclePhase = 'culture';
	}
};

export const recordAchievementLifeChange = (
	lifeTotal: number,
	isAlive = true,
	allowNegativeLife = false,
	explicitInfinite = lifeTotal === Infinity,
	playerId?: number,
	isStillAlive?: () => boolean
) => {
	if (explicitInfinite || lifeTotal === Infinity) unlockAchievement('infinite_life');
	const timerKey = playerId ?? -1;
	const existingTimer = platinumAngelTimers.get(timerKey);
	if (existingTimer) {
		clearTimeout(existingTimer);
		platinumAngelTimers.delete(timerKey);
	}
	if (allowNegativeLife && isAlive && lifeTotal < 0) {
		const timer = setTimeout(() => {
			platinumAngelTimers.delete(timerKey);
			if (isStillAlive ? isStillAlive() : isAlive) {
				unlockAchievement('negative_life_survival');
			}
		}, PLATINUM_ANGEL_DELAY_MS);
		platinumAngelTimers.set(timerKey, timer);
	}
};

export const recordAchievementInfiniteLife = () => unlockAchievement('infinite_life');
export const recordAchievementNegativeLife = (
	lifeTotal: number,
	isAlive: boolean,
	allowNegativeLife = false
) => {
	recordAchievementLifeChange(lifeTotal, isAlive, allowNegativeLife);
};

export const recordAchievementDragAndDrop = () => unlockAchievement('player_panel_drag_drop');
export const recordAchievementLogUndo = () => unlockAchievement('game_log_undo');
export const recordAchievementLifeChart = () => unlockAchievement('life_total_chart');
export const recordAchievementTurnTimerStats = () => unlockAchievement('turn_timers_stats');
export const recordAchievementStatisticsCleanup = () => unlockAchievement('statistics_cleanup');
export const recordAchievementP2PConnection = () => unlockAchievement('p2p_connection');
export const recordAchievementRelayServer = () => unlockAchievement('broadcast_relay_server');
export const recordAchievementEmblem = (isDungeon: boolean) => {
	if (isDungeon) unlockAchievement('dungeon_modal');
	else unlockAchievement('emblem_modal');
};
export const recordAchievementDungeon = () => unlockAchievement('dungeon_modal');
export const recordAchievementDungeonMeepleMove = (positionChanged: boolean) => {
	if (positionChanged) unlockAchievement('dungeon_meeple_move');
};

export const getDungeonExploredProgress = (): readonly OfficialFourDungeonId[] => {
	const progress = get(achievementProgress);
	const explored = getStringArray(progress, 'dungeonExploredDungeons');
	const officialSet = new Set<string>(OFFICIAL_FOUR_DUNGEONS);
	return explored
		.filter((dungeonId): dungeonId is OfficialFourDungeonId => officialSet.has(dungeonId))
		.filter((dungeonId, index, all) => all.indexOf(dungeonId) === index);
};

export const getDungeonFinishedProgress = (): readonly OfficialFourDungeonId[] => {
	const progress = get(achievementProgress);
	const finished = getStringArray(progress, 'dungeonFinishedDungeons');
	const officialSet = new Set<string>(OFFICIAL_FOUR_DUNGEONS);
	return finished
		.filter((dungeonId): dungeonId is OfficialFourDungeonId => officialSet.has(dungeonId))
		.filter((dungeonId, index, all) => all.indexOf(dungeonId) === index);
};

export const recordAchievementDungeonRoomVisit = (
	dungeonId: string | null | undefined,
	roomId: string | null | undefined
): void => {
	if (!dungeonId || !roomId) return;
	if (!OFFICIAL_FOUR_DUNGEONS.includes(dungeonId as OfficialFourDungeonId)) return;
	const room = DUNGEON_ROOM_ZONES[dungeonId]?.find((candidate) => candidate.id === roomId);
	if (!room || room.isWaitingRoom) return;

	achievementProgress.update((progress) => {
		const officialSet = new Set<string>(OFFICIAL_FOUR_DUNGEONS);
		const explored = new Set(
			getStringArray(progress, 'dungeonExploredDungeons').filter((value) => officialSet.has(value))
		);
		const finished = new Set(
			getStringArray(progress, 'dungeonFinishedDungeons').filter((value) => officialSet.has(value))
		);

		explored.add(dungeonId);
		if (room.isFinal) finished.add(dungeonId);

		const next = {
			...progress,
			dungeonExploredDungeons: [...explored],
			dungeonFinishedDungeons: [...finished]
		};

		unlockAchievement('dungeon_first_start');
		if (room.isFinal) unlockAchievement('dungeon_first_finish');
		if (explored.size >= OFFICIAL_FOUR_DUNGEONS.length) {
			unlockAchievement('dungeon_explore_all_four');
		}
		if (finished.size >= OFFICIAL_FOUR_DUNGEONS.length) {
			unlockAchievement('dungeon_finish_all_four');
		}
		return next;
	});
};

export const recordAchievementScryfallSearch = () => {
	achievementProgress.update((progress) => ({ ...progress, scryfallSearched: true }));
	unlockAchievement('scryfall_search');
};
export const recordAchievementScryfallRulings = () => {
	achievementProgress.update((progress) => {
		if (progress.scryfallSearched === true) unlockAchievement('scryfall_rulings');
		return progress;
	});
};
export const recordAchievementScryfallEditions = () => {
	achievementProgress.update((progress) => {
		if (progress.scryfallSearched === true) unlockAchievement('scryfall_editions');
		return progress;
	});
};
export const recordAchievementScryfallLegality = () => {
	achievementProgress.update((progress) => {
		if (progress.scryfallSearched === true) unlockAchievement('scryfall_legality');
		return progress;
	});
};

export const recordAchievementShogunOrTreacheryRole = (role: string) => {
	updateStringSet('treacheryRoles', role);
};
export const recordAchievementRoleViewed = (
	category: 'shogun' | 'treachery' | 'vanguard',
	role: string
) => {
	if (category === 'vanguard') recordAchievementVanguardRole(role);
	else recordAchievementShogunOrTreacheryRole(role);
};
export const recordAchievementVanguardRole = (role: string, requiredRoles?: readonly string[]) => {
	updateStringSet('vanguardRoles', role, requiredRoles);
};

export const recordAchievementBountyClaim = () => unlockAchievement('bounty_claim');
export const recordAchievementPlanechaseRoll = () => unlockAchievement('planechase_die');
export const recordAchievementArchenemyScheme = () => unlockAchievement('archenemy_scheme');
export const recordAchievementManaCounterOpen = () => unlockAchievement('curious_mage');
export const recordAchievementRedMana = (amount: number) => {
	if (amount >= 3) unlockAchievement('ruby_storm_specialist');
};
export const recordAchievementStormCounter = (amount: number) => {
	if (amount >= 4) unlockAchievement('long_turn');
};

export const recordAchievementTimerOvertime = (
	type: 'turn' | 'game',
	previousRemaining: number,
	nextRemaining: number,
	enabled = true
) => {
	if (!enabled) return;
	if (previousRemaining > 0 && nextRemaining <= 0) {
		unlockAchievement(type === 'turn' ? 'turn_timer_overtime' : 'game_timer_overtime');
	}
};

export const dismissAchievementNotification = () => {
	achievementNotification.set(null);
};

export const resetAchievements = () => {
	for (const timer of platinumAngelTimers.values()) clearTimeout(timer);
	platinumAngelTimers.clear();
	wonAchievements.set([]);
	achievementUnlockDates.set({} as Record<AchievementId, string>);
	achievementProgress.set({});
	achievementNotification.set(null);
	dayNightCyclePhase = 'day';
	roturierCyclePhase = 'none';
	resetAchievementTurnTracking();
};
