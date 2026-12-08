import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';

const storage = new Map<string, string>();

vi.stubGlobal('window', {});
vi.stubGlobal('localStorage', {
	getItem: (key: string) => storage.get(key) ?? null,
	setItem: (key: string, value: string) => storage.set(key, value),
	removeItem: (key: string) => storage.delete(key),
	clear: () => storage.clear()
});

import {
	beginAchievementTurn,
	resetAchievements,
	recordAchievementLifeGain,
	recordAchievementElimination,
	recordAchievementPoisonKill,
	recordAchievementTurnCount,
	recordAchievementDamageDealt,
	recordAchievementPoisonCounter,
	recordAchievementCommanderDamage,
	recordAchievementStatus,
	recordAchievementMatchWinner,
	resetAchievement,
	unlockAchievement,
	wonAchievements,
	achievementUnlockDates
} from './achievements';

describe('achievements', () => {
	beforeEach(() => {
		resetAchievements();
		storage.clear();
		beginAchievementTurn(0);
	});

	it('unlocks life gain achievements within one turn', () => {
		recordAchievementLifeGain(1, 25, 0);
		expect(get(wonAchievements)).not.toContain('life_well_lived');

		recordAchievementLifeGain(1, 15, 0);
		expect(get(wonAchievements)).toContain('life_well_lived');
	});

	it('counts unique eliminations and poison kills', () => {
		recordAchievementElimination(2, 0);
		recordAchievementElimination(3, 0);
		recordAchievementElimination(4, 0);
		expect(get(wonAchievements)).toContain('triple_threat');

		resetAchievements();
		beginAchievementTurn(0);
		recordAchievementPoisonKill(2, 0);
		recordAchievementPoisonKill(3, 0);
		recordAchievementPoisonKill(4, 0);
		expect(get(wonAchievements)).toContain('sneaky_snake');
	});

	it('unlocks the veteran achievement at 50 turns', () => {
		recordAchievementTurnCount(50);
		expect(get(wonAchievements)).toContain('turn_veteran');
	});

	it('unlocks rich combat and status achievements', () => {
		recordAchievementDamageDealt(20, 0);
		recordAchievementPoisonCounter(10);
		recordAchievementCommanderDamage(21);
		recordAchievementStatus('monarch');
		recordAchievementStatus('initiative');
		recordAchievementStatus('ascend');

		expect(get(wonAchievements)).toContain('glass_cannon');
		expect(get(wonAchievements)).toContain('poison_professional');
		expect(get(wonAchievements)).toContain('commander_veteran');
		expect(get(wonAchievements)).toContain('monarch_maker');
		expect(get(wonAchievements)).toContain('status_collector');
	});

	it('counts repeated match wins for a ten-win achievement', () => {
		for (let win = 0; win < 10; win++) recordAchievementMatchWinner();
		expect(get(wonAchievements)).toContain('ten_match_wins');
	});

	it('records an unlock timestamp and resets only that achievement', () => {
		unlockAchievement('match_winner');
		unlockAchievement('first_blood');
		expect(get(achievementUnlockDates).match_winner).toBeTruthy();

		resetAchievement('match_winner');
		expect(get(wonAchievements)).not.toContain('match_winner');
		expect(get(wonAchievements)).toContain('first_blood');
		expect(get(achievementUnlockDates).match_winner).toBeUndefined();
	});
});
