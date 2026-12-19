import { get, writable } from 'svelte/store';
import { persist } from './persist';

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
	| 'perfect_draw';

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
	}
];

export const wonAchievements = persist<AchievementId[]>('achievements', []);
export const achievementUnlockDates = persist<Record<AchievementId, string>>(
	'achievementUnlockDates',
	{} as Record<AchievementId, string>
);
export const achievementProgress = persist<Record<string, number>>('achievementProgress', {});
export const achievementNotification = writable<AchievementId | null>(null);

let turnLifeGain = new Map<number, number>();
let turnEliminations = new Set<number>();
let turnPoisonKills = new Set<number>();
let turnDamageDealt = 0;
let turnStatuses = new Set<string>();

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
	if (turnEliminations.size >= 5) {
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
		const wins = (progress.matchWins ?? 0) + 1;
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

export const dismissAchievementNotification = () => {
	achievementNotification.set(null);
};

export const resetAchievements = () => {
	wonAchievements.set([]);
	achievementUnlockDates.set({} as Record<AchievementId, string>);
	achievementProgress.set({});
	achievementNotification.set(null);
	resetAchievementTurnTracking();
};
