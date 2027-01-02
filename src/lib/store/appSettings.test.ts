import { beforeEach, describe, it, expect } from 'vitest';
import { get } from 'svelte/store';
import {
	appSettings,
	getDangerFlameCount,
	getDangerLifeThreshold,
	getDangerPoisonThreshold,
	getDefaultGlobalGameTimerDuration,
	getDefaultStartingLifeTotal,
	getPoisonLethalLimit,
	getPoisonBubbleCount,
	isPoisonBubbling,
	isLifeInDanger,
	isPlayerInDanger,
	setPlayerCount,
	setRequireTouchBeforeRandomStart,
	setBountyModeEnabled,
	setEightPlayerLayout,
	setFivePlayerLayout,
	setShowBountyMenu,
	setFunMessagesEnabled,
	setDangerFlamesEnabled,
	setPoisonBubblesEnabled,
	setOnePlayerMode,
	setCommanderDragEnabled,
	setShowLifeChangeHistory,
	setBreakingGlassEffect,
	setBreakingGlassMode,
	setBreakingGlassMinDamage,
	setTrackUsualTokens
} from './appSettings';

const defaultSettings = structuredClone(get(appSettings));

describe('app settings defaults', () => {
	beforeEach(() => {
		appSettings.set({ ...structuredClone(defaultSettings), commanderDragEnabled: false });
	});

	it('uses 20 life and a 50-minute timer for duels', () => {
		expect(getDefaultStartingLifeTotal(2)).toBe(20);
		expect(getDefaultGlobalGameTimerDuration(2)).toBe(3000);
	});

	it('uses multiplayer defaults for three or more players', () => {
		expect(getDefaultStartingLifeTotal(3)).toBe(40);
		expect(getDefaultStartingLifeTotal(8)).toBe(40);
		expect(getDefaultGlobalGameTimerDuration(4)).toBe(5400);
	});

	it('keeps first-player touch confirmation disabled by default', () => {
		expect(get(appSettings).requireTouchBeforeRandomStart).toBe(false);
	});

	it('keeps fun game messages enabled by default', () => {
		expect(get(appSettings).funMessagesEnabled).toBe(true);
		setFunMessagesEnabled(false);
		expect(get(appSettings).funMessagesEnabled).toBe(false);
	});

	it('enables both danger animations by default and changes them independently', () => {
		expect(get(appSettings)).toMatchObject({
			dangerFlamesEnabled: true,
			poisonBubblesEnabled: true
		});
		setDangerFlamesEnabled(false);
		expect(get(appSettings)).toMatchObject({
			dangerFlamesEnabled: false,
			poisonBubblesEnabled: true
		});
		setPoisonBubblesEnabled(false);
		setDangerFlamesEnabled(true);
		expect(get(appSettings)).toMatchObject({
			dangerFlamesEnabled: true,
			poisonBubblesEnabled: false
		});
	});

	it('keeps the usual-token tracker opt-in', () => {
		expect(get(appSettings).trackUsualTokens).toBe(false);
		setTrackUsualTokens(true);
		expect(get(appSettings).trackUsualTokens).toBe(true);
	});

	it('keeps Commander drag-to-target disabled by default', () => {
		expect(get(appSettings).commanderDragEnabled).toBe(false);
		setCommanderDragEnabled(true);
		expect(get(appSettings).commanderDragEnabled).toBe(true);
	});

	it('keeps the breaking glass effect opt-in and safely configurable', () => {
		expect(get(appSettings)).toMatchObject({
			breakingGlassEffect: false,
			breakingGlassMode: 'fade',
			breakingGlassMinDamage: 1
		});

		setBreakingGlassEffect(true);
		setBreakingGlassMode('accumulate');
		setBreakingGlassMinDamage(7);

		expect(get(appSettings)).toMatchObject({
			breakingGlassEffect: true,
			breakingGlassMode: 'accumulate',
			breakingGlassMinDamage: 7
		});
	});
});

describe('eight-player layout settings', () => {
	beforeEach(() => {
		appSettings.set(structuredClone(defaultSettings));
	});

	it('updates the selected 8-player layout preference', () => {
		setEightPlayerLayout('sides');

		expect(get(appSettings).eightPlayerLayout).toBe('sides');
	});
});

describe('five-player layout settings', () => {
	beforeEach(() => {
		appSettings.set(structuredClone(defaultSettings));
	});

	it('updates the selected 5-player layout preference', () => {
		setFivePlayerLayout('inverted');

		expect(get(appSettings).fivePlayerLayout).toBe('inverted');
	});
});

describe('poison lethal limit', () => {
	beforeEach(() => {
		appSettings.set(structuredClone(defaultSettings));
	});

	it('uses 15 poison for 30-life starts (Two-Headed Giant default)', () => {
		expect(getPoisonLethalLimit(30)).toBe(15);
	});

	it('keeps 10 poison for other life totals', () => {
		expect(getPoisonLethalLimit(20)).toBe(10);
		expect(getPoisonLethalLimit(40)).toBe(10);
	});
});

describe('danger thresholds', () => {
	beforeEach(() => {
		appSettings.set(structuredClone(defaultSettings));
	});

	it('matches the requested danger life thresholds for standard starts', () => {
		expect(getDangerLifeThreshold(20)).toBe(8);
		expect(getDangerLifeThreshold(21)).toBe(6);
		expect(getDangerLifeThreshold(30)).toBe(8);
		expect(getDangerLifeThreshold(40)).toBe(10);
		expect(getDangerLifeThreshold(60)).toBe(15);
	});

	it('warns at 80% of the poison lethal limit', () => {
		expect(getDangerPoisonThreshold(10)).toBe(8);
		expect(getDangerPoisonThreshold(15)).toBe(12);
	});

	it('starts bubbling poison at 3 counters and scales with severity', () => {
		expect(isPoisonBubbling(2)).toBe(false);
		expect(isPoisonBubbling(3)).toBe(true);
		expect(getPoisonBubbleCount(2, 40)).toBe(0);
		expect(getPoisonBubbleCount(3, 40)).toBe(4);
		expect(getPoisonBubbleCount(10, 40)).toBe(12);
		expect(getPoisonBubbleCount(15, 30)).toBe(12);
	});

	it('flags danger when life or poison reaches the threshold', () => {
		expect(isPlayerInDanger(8, 0, 20)).toBe(true);
		expect(isPlayerInDanger(9, 8, 20)).toBe(true);
		expect(isPlayerInDanger(10, 0, 40)).toBe(true);
		expect(isPlayerInDanger(11, 7, 40)).toBe(false);
	});

	it('distinguishes life danger from poison-only danger', () => {
		expect(isLifeInDanger(10, 40)).toBe(true);
		expect(isLifeInDanger(11, 40)).toBe(false);
		expect(getDangerFlameCount(40, 8, 40)).toBe(0);
		expect(getDangerFlameCount(40, 9, 40)).toBe(0);
		expect(getDangerFlameCount(1, 8, 40)).toBe(12);
	});

	it('scales flames with life danger and clamps negative life', () => {
		expect(getDangerFlameCount(11, 0, 40)).toBe(0);
		expect(getDangerFlameCount(10, 0, 40)).toBe(2);
		expect(getDangerFlameCount(5, 0, 40)).toBe(8);
		expect(getDangerFlameCount(1, 0, 40)).toBe(12);
		expect(getDangerFlameCount(-10, 0, 40)).toBe(12);
		expect(getDangerFlameCount(8, 0, 20)).toBe(2);
		expect(getDangerFlameCount(1, 0, 20)).toBe(12);
	});
});

describe('player-count derived settings', () => {
	beforeEach(() => {
		appSettings.set(structuredClone(defaultSettings));
	});

	describe('first-player touch confirmation setting', () => {
		beforeEach(() => {
			appSettings.set(structuredClone(defaultSettings));
		});

		it('updates touch confirmation preference', () => {
			setRequireTouchBeforeRandomStart(true);

			expect(get(appSettings).requireTouchBeforeRandomStart).toBe(true);
		});
	});

	it('resets dependent defaults when the player count changes', () => {
		setPlayerCount(2);

		expect(get(appSettings)).toMatchObject({
			playerCount: 2,
			startingLifeTotal: 20,
			showLifeChangeHistory: true,
			globalGameTimerDuration: 3000
		});
		expect(get(appSettings).startingPlayerProbabilities).toEqual([50, 50, 0, 0, 0, 0, 0, 0]);
	});

	it('disables life-change history unless there are exactly two players', () => {
		setPlayerCount(4);
		setShowLifeChangeHistory(true);
		expect(get(appSettings).showLifeChangeHistory).toBe(false);

		setPlayerCount(2);
		setShowLifeChangeHistory(true);
		expect(get(appSettings).showLifeChangeHistory).toBe(true);
	});

	it('preserves a custom global timer duration when switching formats', () => {
		appSettings.update((settings) => ({
			...settings,
			playerCount: 4,
			globalGameTimerDuration: 7777
		}));

		setPlayerCount(6);

		expect(get(appSettings)).toMatchObject({
			playerCount: 6,
			startingLifeTotal: 40,
			showLifeChangeHistory: false,
			globalGameTimerDuration: 7777
		});
		expect(get(appSettings).startingPlayerProbabilities).toEqual([
			16.67, 16.67, 16.67, 16.67, 16.67, 16.67, 0, 0
		]);
	});
});

describe('one player mode', () => {
	beforeEach(() => {
		appSettings.set(structuredClone(defaultSettings));
	});

	it('only changes camera mode and preserves all game settings', () => {
		appSettings.update((data) => ({
			...data,
			playerCount: 6,
			startingLifeTotal: 30,
			requireTouchBeforeRandomStart: true,
			useWeightedStartingPlayer: true,
			showNextPlayerButton: true
		}));
		setOnePlayerMode(true);

		const settings = get(appSettings);
		expect(settings.onePlayerMode).toBe(true);
		expect(settings.playerCount).toBe(6);
		expect(settings.startingLifeTotal).toBe(30);
		expect(settings.showNextPlayerButton).toBe(true);
		expect(settings.requireTouchBeforeRandomStart).toBe(true);
		expect(settings.useWeightedStartingPlayer).toBe(true);
	});

	it('leaves the multiplayer count unchanged when disabled', () => {
		appSettings.update((data) => ({ ...data, playerCount: 5 }));
		setOnePlayerMode(true);
		setOnePlayerMode(false);

		const settings = get(appSettings);
		expect(settings.onePlayerMode).toBe(false);
		expect(settings.playerCount).toBe(5);
		expect(settings.startingLifeTotal).toBe(40);
		expect(settings.showNextPlayerButton).toBe(true);
	});
});

describe('bounty settings sync', () => {
	beforeEach(() => {
		appSettings.set(structuredClone(defaultSettings));
	});

	it('enabling bounty mode also enables bounty menu visibility', () => {
		setBountyModeEnabled(true);

		expect(get(appSettings).bountyModeEnabled).toBe(true);
		expect(get(appSettings).showBountyMenu).toBe(true);
	});

	it('legacy menu toggle updates bounty mode too', () => {
		setShowBountyMenu(false);
		expect(get(appSettings).bountyModeEnabled).toBe(false);
		expect(get(appSettings).showBountyMenu).toBe(false);
	});
});
