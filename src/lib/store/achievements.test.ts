import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
	achievementUnlockDates,
	recordAchievementDayNightPhase,
	recordAchievementRoturierPhase,
	recordAchievementLifeChange,
	PLATINUM_ANGEL_DELAY_MS,
	recordAchievementShogunOrTreacheryRole,
	recordAchievementVanguardRole,
	recordAchievementTimerOvertime,
	recordAchievementRingLevel4,
	recordAchievementSpeedLevel4,
	recordAchievementKrarksThumb,
	recordAchievementInfiniteLife,
	recordAchievementDragAndDrop,
	recordAchievementLogUndo,
	recordAchievementEmblem,
	recordAchievementDungeonMeepleMove,
	recordAchievementScryfallSearch,
	recordAchievementScryfallRulings,
	recordAchievementScryfallEditions,
	recordAchievementScryfallLegality,
	recordAchievementBountyClaim,
	recordAchievementPlanechaseRoll,
	recordAchievementArchenemyScheme,
	recordAchievementManaCounterOpen,
	recordAchievementRedMana,
	recordAchievementStormCounter,
	recordAchievementDungeonRoomVisit,
	getDungeonExploredProgress,
	getDungeonFinishedProgress,
	achievementProgress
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

		expect(notificationSource).toContain('Array(200)');
		expect(notificationSource).toContain('nth-child(7n)');
		expect(notificationSource).toContain('brightness(2)');
		expect(notificationSource).toContain('@keyframes confetti-burst');
	});

	it('delays achievement title and description until 2 seconds after notification', () => {
		const notificationSource = readFileSync(
			resolve(
				process.cwd(),
				'src/lib/components/shared/achievementNotification/AchievementNotification.svelte'
			),
			'utf-8'
		);

		expect(notificationSource).toContain('let detailsTimeout');
		expect(notificationSource).toContain('}, 2000)');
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
		vi.useFakeTimers();
		resetAchievements();
		storage.clear();
		beginAchievementTurn(0);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('does not explore or start from the waiting room', () => {
		recordAchievementDungeonRoomVisit('undercity', 'waiting-room');
		recordAchievementDungeonRoomVisit('baldurs-gate-wilderness', 'unknown');

		expect(get(wonAchievements)).not.toContain('dungeon_first_start');
		expect(getDungeonExploredProgress()).toEqual([]);
		expect(getDungeonFinishedProgress()).toEqual([]);
	});

	it('records first exploration and direct jumps to final rooms', () => {
		recordAchievementDungeonRoomVisit('undercity', 'secret-entrance');

		expect(get(wonAchievements)).toContain('dungeon_first_start');
		expect(getDungeonExploredProgress()).toEqual(['undercity']);

		recordAchievementDungeonRoomVisit('tomb-of-annihilation', 'cradle-of-the-death-god');

		expect(getDungeonExploredProgress()).toContain('tomb-of-annihilation');
		expect(getDungeonFinishedProgress()).toEqual(['tomb-of-annihilation']);
		expect(get(wonAchievements)).toContain('dungeon_first_finish');
	});

	it('deduplicates repeated dungeon visits and finishes', () => {
		recordAchievementDungeonRoomVisit('undercity', 'secret-entrance');
		recordAchievementDungeonRoomVisit('undercity', 'secret-entrance');
		recordAchievementDungeonRoomVisit('undercity', 'throne-of-the-dead-three');
		recordAchievementDungeonRoomVisit('undercity', 'throne-of-the-dead-three');

		expect(getDungeonExploredProgress()).toEqual(['undercity']);
		expect(getDungeonFinishedProgress()).toEqual(['undercity']);
		expect(get(wonAchievements).filter((id) => id === 'dungeon_first_start')).toHaveLength(1);
		expect(get(wonAchievements).filter((id) => id === 'dungeon_first_finish')).toHaveLength(1);
	});

	it('unlocks explore-all and finish-all for the four distinct official dungeons', () => {
		recordAchievementDungeonRoomVisit('undercity', 'secret-entrance');
		recordAchievementDungeonRoomVisit('tomb-of-annihilation', 'trapped-entry');
		recordAchievementDungeonRoomVisit('lost-mine-of-phandelver', 'cave-entrance');
		recordAchievementDungeonRoomVisit('dungeon-of-the-mad-mage', 'yawning-portal');

		expect(get(wonAchievements)).toContain('dungeon_explore_all_four');
		expect(getDungeonExploredProgress()).toHaveLength(4);

		recordAchievementDungeonRoomVisit('undercity', 'throne-of-the-dead-three');
		recordAchievementDungeonRoomVisit('tomb-of-annihilation', 'cradle-of-the-death-god');
		recordAchievementDungeonRoomVisit('lost-mine-of-phandelver', 'temple-of-dumathoin');
		recordAchievementDungeonRoomVisit('dungeon-of-the-mad-mage', 'mad-wizards-lair');

		expect(get(wonAchievements)).toContain('dungeon_finish_all_four');
		expect(getDungeonFinishedProgress()).toHaveLength(4);
	});

	it('falls back safely for malformed dungeon progress and preserves reset progress', () => {
		achievementProgress.set({
			dungeonExploredDungeons: null,
			dungeonFinishedDungeons: 'malformed'
		});
		recordAchievementDungeonRoomVisit('undercity', 'forge');
		resetAchievement('dungeon_first_start');
		recordAchievementDungeonRoomVisit('undercity', 'arena');

		expect(getDungeonExploredProgress()).toEqual(['undercity']);
		expect(getDungeonFinishedProgress()).toEqual([]);
	});

	it('unlocks mana and storm counter achievements at their thresholds', () => {
		recordAchievementManaCounterOpen();
		expect(get(wonAchievements)).toContain('curious_mage');

		recordAchievementRedMana(2);
		expect(get(wonAchievements)).not.toContain('ruby_storm_specialist');
		recordAchievementRedMana(3);
		expect(get(wonAchievements)).toContain('ruby_storm_specialist');

		recordAchievementStormCounter(3);
		expect(get(wonAchievements)).not.toContain('long_turn');
		recordAchievementStormCounter(4);
		expect(get(wonAchievements)).toContain('long_turn');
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

	it('tracks complete Day/Night and Culture/Récolte cycles', () => {
		recordAchievementDayNightPhase('night');
		recordAchievementDayNightPhase('day');
		expect(get(wonAchievements)).toContain('day_night_full_cycle');

		recordAchievementRoturierPhase('recolte');
		recordAchievementRoturierPhase('culture');
		expect(get(wonAchievements)).not.toContain('roturier_full_cycle');

		recordAchievementRoturierPhase('culture');
		recordAchievementRoturierPhase('recolte');
		recordAchievementRoturierPhase('culture');
		expect(get(wonAchievements)).toContain('roturier_full_cycle');
	});

	it('guards infinite and negative life achievements against invalid states', () => {
		recordAchievementLifeChange(-1, false);
		expect(get(wonAchievements)).not.toContain('negative_life_survival');

		recordAchievementLifeChange(-1, true);
		expect(get(wonAchievements)).not.toContain('negative_life_survival');

		recordAchievementLifeChange(-1, true, true);
		expect(get(wonAchievements)).not.toContain('negative_life_survival');
		vi.advanceTimersByTime(PLATINUM_ANGEL_DELAY_MS - 1);
		expect(get(wonAchievements)).not.toContain('negative_life_survival');
		vi.advanceTimersByTime(1);
		expect(get(wonAchievements)).toContain('negative_life_survival');

		recordAchievementLifeChange(40, true);
		expect(get(wonAchievements)).not.toContain('infinite_life');
		recordAchievementLifeChange(Infinity, true);
		expect(get(wonAchievements)).toContain('infinite_life');
	});

	it('cancels Platinum Angel if the player is no longer alive or negative after 10 seconds', () => {
		recordAchievementLifeChange(-1, true, true, false, 1, () => true);
		vi.advanceTimersByTime(PLATINUM_ANGEL_DELAY_MS);
		expect(get(wonAchievements)).toContain('negative_life_survival');

		resetAchievements();
		recordAchievementLifeChange(-1, true, true, false, 2, () => false);
		vi.advanceTimersByTime(PLATINUM_ANGEL_DELAY_MS);
		expect(get(wonAchievements)).not.toContain('negative_life_survival');

		recordAchievementLifeChange(-1, true, true, false, 3, () => true);
		recordAchievementLifeChange(1, true, true, false, 3, () => true);
		vi.advanceTimersByTime(PLATINUM_ANGEL_DELAY_MS);
		expect(get(wonAchievements)).not.toContain('negative_life_survival');
	});

	it('deduplicates Shogun/Treachery and Vanguard role sets', () => {
		for (const role of ['leader', 'guardian', 'assassin', 'traitor', 'leader']) {
			recordAchievementShogunOrTreacheryRole(role);
		}
		expect(get(wonAchievements)).toContain('shogun_treachery_roles');

		resetAchievements();
		const vanguardRoles = ['one', 'two', 'three'];
		recordAchievementVanguardRole('one', vanguardRoles);
		recordAchievementVanguardRole('one', vanguardRoles);
		recordAchievementVanguardRole('two', vanguardRoles);
		expect(get(wonAchievements)).not.toContain('vanguard_roles');
		recordAchievementVanguardRole('three', vanguardRoles);
		expect(get(wonAchievements)).toContain('vanguard_roles');
	});

	it('unlocks overtime only once on the positive-to-overtime threshold crossing', () => {
		recordAchievementTimerOvertime('turn', 1, 0, true);
		recordAchievementTimerOvertime('turn', -1, -2, true);
		recordAchievementTimerOvertime('turn', 1, -1, false);
		expect(get(wonAchievements).filter((id) => id === 'turn_timer_overtime')).toHaveLength(1);

		recordAchievementTimerOvertime('game', 1, -1, true);
		recordAchievementTimerOvertime('game', -1, -2, true);
		expect(get(wonAchievements).filter((id) => id === 'game_timer_overtime')).toHaveLength(1);
	});

	it('unlocks Ring and Speed only at level 4', () => {
		recordAchievementRingLevel4(3);
		recordAchievementSpeedLevel4(3);
		expect(get(wonAchievements)).not.toContain('ring_level_4');
		expect(get(wonAchievements)).not.toContain('speed_level_4');

		recordAchievementRingLevel4(4);
		recordAchievementSpeedLevel4(4);
		recordAchievementRingLevel4(4);
		recordAchievementSpeedLevel4(4);
		expect(get(wonAchievements).filter((id) => id === 'ring_level_4')).toHaveLength(1);
		expect(get(wonAchievements).filter((id) => id === 'speed_level_4')).toHaveLength(1);
	});

	it('unlocks Krark and infinite-life achievements from valid states', () => {
		recordAchievementKrarksThumb(0);
		recordAchievementInfiniteLife();
		recordAchievementKrarksThumb(1);

		expect(get(wonAchievements)).toContain('krarks_thumb');
		expect(get(wonAchievements)).toContain('infinite_life');
		resetAchievements();
		recordAchievementKrarksThumb(2);
		expect(get(wonAchievements)).toContain('krarks_thumb');
	});

	it('unlocks drag, undo, and emblem interactions once', () => {
		recordAchievementDragAndDrop();
		recordAchievementDragAndDrop();
		recordAchievementLogUndo();
		recordAchievementEmblem(false);
		recordAchievementEmblem(true);

		expect(get(wonAchievements).filter((id) => id === 'player_panel_drag_drop')).toHaveLength(1);
		expect(get(wonAchievements).filter((id) => id === 'game_log_undo')).toHaveLength(1);
		expect(get(wonAchievements)).toEqual(expect.arrayContaining(['emblem_modal', 'dungeon_modal']));
	});

	it('only records dungeon meeple movement for real position changes', () => {
		recordAchievementDungeonMeepleMove(false);
		expect(get(wonAchievements)).not.toContain('dungeon_meeple_move');
		recordAchievementDungeonMeepleMove(true);
		expect(get(wonAchievements)).toContain('dungeon_meeple_move');
	});

	it('requires a Scryfall search before ruling, edition, and legality unlocks', () => {
		recordAchievementScryfallRulings();
		recordAchievementScryfallEditions();
		recordAchievementScryfallLegality();
		expect(get(wonAchievements)).not.toEqual(
			expect.arrayContaining(['scryfall_rulings', 'scryfall_editions', 'scryfall_legality'])
		);

		recordAchievementScryfallSearch();
		recordAchievementScryfallRulings();
		recordAchievementScryfallEditions();
		recordAchievementScryfallLegality();
		expect(get(wonAchievements)).toEqual(
			expect.arrayContaining([
				'scryfall_search',
				'scryfall_rulings',
				'scryfall_editions',
				'scryfall_legality'
			])
		);
	});

	it('unlocks bounty, Planechase, and Archenemy interactions', () => {
		recordAchievementBountyClaim();
		recordAchievementPlanechaseRoll();
		recordAchievementArchenemyScheme();

		expect(get(wonAchievements)).toEqual(
			expect.arrayContaining(['bounty_claim', 'planechase_die', 'archenemy_scheme'])
		);
	});

	it('does not create duplicate unlock timestamps', () => {
		unlockAchievement('match_winner');
		const firstTimestamp = get(achievementUnlockDates).match_winner;
		unlockAchievement('match_winner');

		expect(get(achievementUnlockDates).match_winner).toBe(firstTimestamp);
		expect(get(wonAchievements).filter((id) => id === 'match_winner')).toHaveLength(1);
	});

	it('resetAchievement removes ten-match progress', () => {
		for (let index = 0; index < 10; index++) recordAchievementMatchWinner();
		expect(get(wonAchievements)).toContain('ten_match_wins');

		resetAchievement('ten_match_wins');
		expect(get(wonAchievements)).not.toContain('ten_match_wins');
	});

	it('resetAchievements clears the notification and unlock lists', () => {
		recordAchievementDragAndDrop();
		recordAchievementLogUndo();
		resetAchievements();

		expect(get(wonAchievements)).toEqual([]);
		expect(get(achievementUnlockDates)).toEqual({});
	});

	it('Scryfall-related achievements remain idempotent', () => {
		recordAchievementScryfallSearch();
		recordAchievementScryfallSearch();
		recordAchievementScryfallRulings();
		recordAchievementScryfallRulings();

		expect(get(wonAchievements).filter((id) => id === 'scryfall_search')).toHaveLength(1);
		expect(get(wonAchievements).filter((id) => id === 'scryfall_rulings')).toHaveLength(1);
	});

	it('keeps the statistics cleanup title factual in English and humorous only in French', () => {
		const en = JSON.parse(readFileSync(resolve(process.cwd(), 'src/locales/en.json'), 'utf-8'));
		const fr = JSON.parse(readFileSync(resolve(process.cwd(), 'src/locales/fr.json'), 'utf-8'));
		expect(en.achievement_statistics_cleanup_title).toBe('Statistics Cleanup');
		expect(fr.achievement_statistics_cleanup_title).toBe('Du passé faisons table en marbre !');
	});
});
