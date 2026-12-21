import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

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

describe('Achievements modal reactivity', () => {
	it('uses an explicitly reactive filtered won-achievement list', () => {
		const modalSource = readFileSync(
			resolve(
				process.cwd(),
				'src/lib/components/modals/achievementsModal/AchievementsModal.svelte'
			),
			'utf-8'
		);

		expect(modalSource).toContain('$: wonAchievementsList = achievements.filter');
		expect(modalSource).toContain('wonAchievementIds.has(achievement.id)');
		expect(modalSource).toContain('{#each wonAchievementsList as achievement (achievement.id)}');
	});

	it('uses a denser sparkling achievement burst', () => {
		const notificationSource = readFileSync(
			resolve(
				process.cwd(),
				'src/lib/components/shared/achievementNotification/AchievementNotification.svelte'
			),
			'utf-8'
		);

		expect(notificationSource).toContain('Array(280)');
		expect(notificationSource).toContain('nth-child(7n)');
		expect(notificationSource).toContain('brightness(2)');
		expect(notificationSource).toContain('@keyframes confetti-burst');
	});

	it('delays achievement title and description until 5 seconds after notification', () => {
		const notificationSource = readFileSync(
			resolve(
				process.cwd(),
				'src/lib/components/shared/achievementNotification/AchievementNotification.svelte'
			),
			'utf-8'
		);

		expect(notificationSource).toContain('let detailsTimeout');
		expect(notificationSource).toContain('}, 5000)');
		expect(notificationSource).toContain('import { writable }');
		expect(notificationSource).toContain('const showAchievementDetails = writable(false)');
		expect(notificationSource).toContain('showAchievementDetails.set(true)');
		expect(notificationSource).toContain('{#if $showAchievementDetails}');
		expect(notificationSource.indexOf("{$_('achievement_unlocked')}")).toBeLessThan(
			notificationSource.indexOf('{#if $showAchievementDetails}')
		);
	});
});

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

	it('counts each player’s life gain separately, including on another player’s turn', () => {
		recordAchievementLifeGain(1, 25, 0);
		recordAchievementLifeGain(2, 25, 0);
		expect(get(wonAchievements)).not.toContain('life_well_lived');

		recordAchievementLifeGain(2, 15, 0);
		expect(get(wonAchievements)).toContain('life_well_lived');
	});

	it('resets every player’s accumulated life gain at a turn boundary', () => {
		recordAchievementLifeGain(2, 25, 0);
		beginAchievementTurn(1);
		recordAchievementLifeGain(2, 15, 1);
		expect(get(wonAchievements)).not.toContain('life_well_lived');

		recordAchievementLifeGain(2, 25, 1);
		expect(get(wonAchievements)).toContain('life_well_lived');
	});

	it('unlocks single-gain and life-total achievements for non-active players', () => {
		recordAchievementLifeGain(2, 30, 0, 10, 40);
		expect(get(wonAchievements)).toContain('phoenix_rising');
		recordAchievementLifeGain(3, 1, 0, 99, 100);
		expect(get(wonAchievements)).toContain('century_club');
	});

	it('does not count life gain when no turn is active', () => {
		recordAchievementLifeGain(2, 40, -1, 10, 50);
		beginAchievementTurn(0);
		recordAchievementLifeGain(2, 1, 0);
		expect(get(wonAchievements)).not.toContain('life_well_lived');
		expect(get(wonAchievements)).not.toContain('phoenix_rising');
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
