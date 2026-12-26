import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tutorialSteps } from '$lib/data/tutorialSteps';
import type { TutorialStep } from '$lib/data/tutorialSteps';
import {
	computeTooltipPosition,
	loadTutorialState,
	resolveActiveTutorialSteps,
	saveTutorialCompleted,
	shouldAutoStartTutorial
} from './tutorial';

describe('resolveActiveTutorialSteps', () => {
	it('preserves required and available optional steps in order', () => {
		const steps: TutorialStep[] = [
			{ id: 'a', targetSelector: null, placement: 'center', titleKey: 'a', bodyKey: 'a_body' },
			{
				id: 'b',
				targetSelector: '[data-b]',
				placement: 'bottom',
				titleKey: 'b',
				bodyKey: 'b_body',
				optional: true
			},
			{
				id: 'c',
				targetSelector: '[data-c]',
				placement: 'top',
				titleKey: 'c',
				bodyKey: 'c_body',
				optional: true
			}
		];
		expect(
			resolveActiveTutorialSteps(steps, (selector) => selector === '[data-c]').map(
				(step) => step.id
			)
		).toEqual(['a', 'c']);
	});

	it('skips optional steps without a visible target', () => {
		const steps: TutorialStep[] = [
			{
				id: 'optional',
				targetSelector: '[missing]',
				placement: 'bottom',
				titleKey: 'optional',
				bodyKey: 'optional_body',
				optional: true
			}
		];
		expect(resolveActiveTutorialSteps(steps, () => false)).toEqual([]);
	});
});

describe('shouldAutoStartTutorial', () => {
	it('starts on first launch', () => {
		expect(
			shouldAutoStartTutorial(
				{ tutorialCompleted: false, tutorialVersion: 0 },
				{ hasRestoredGame: false, currentVersion: 1 }
			)
		).toBe(true);
	});

	it('does not start when completed for the current version', () => {
		expect(
			shouldAutoStartTutorial(
				{ tutorialCompleted: true, tutorialVersion: 1 },
				{ hasRestoredGame: false, currentVersion: 1 }
			)
		).toBe(false);
	});

	it('starts again after a tutorial version bump', () => {
		expect(
			shouldAutoStartTutorial(
				{ tutorialCompleted: true, tutorialVersion: 1 },
				{ hasRestoredGame: false, currentVersion: 2 }
			)
		).toBe(true);
	});

	it('never blocks a restored game', () => {
		expect(
			shouldAutoStartTutorial(
				{ tutorialCompleted: false, tutorialVersion: 0 },
				{ hasRestoredGame: true, currentVersion: 1 }
			)
		).toBe(false);
	});
});

describe('computeTooltipPosition', () => {
	it('returns a viewport-clamped centered position without a target', () => {
		expect(computeTooltipPosition(null, { width: 360, height: 640 }, 'center', 320, 180)).toEqual({
			left: 20,
			top: 230
		});
	});

	it('clamps a bottom tooltip to the viewport', () => {
		const position = computeTooltipPosition(
			{ left: 300, top: 600, right: 350, bottom: 620, width: 50, height: 20 },
			{ width: 360, height: 640 },
			'bottom',
			320,
			180
		);
		expect(position.left).toBeGreaterThanOrEqual(12);
		expect(position.left).toBeLessThanOrEqual(28);
		expect(position.top).toBeLessThanOrEqual(448);
	});

	it('clamps a left tooltip when the target is near the edge', () => {
		const position = computeTooltipPosition(
			{ left: 10, top: 10, right: 60, bottom: 60, width: 50, height: 50 },
			{ width: 320, height: 480 },
			'left',
			320,
			180
		);
		expect(position.left).toBe(12);
		expect(position.top).toBeGreaterThanOrEqual(12);
	});
});

describe('tutorial localStorage persistence', () => {
	it('saves and loads valid state', () => {
		const values = new Map<string, string>();
		const storage = {
			getItem: (key: string) => values.get(key) ?? null,
			setItem: (key: string, value: string) => values.set(key, value)
		};
		saveTutorialCompleted(true, 3, storage);
		expect(loadTutorialState(storage)).toEqual({
			tutorialCompleted: true,
			tutorialVersion: 3
		});
	});

	it('falls back safely for malformed and legacy values', () => {
		const values = new Map([
			['tutorialCompleted', '{bad json'],
			['tutorialVersion', 'not-a-number']
		]);
		const storage = {
			getItem: (key: string) => values.get(key) ?? null,
			setItem: (key: string, value: string) => values.set(key, value)
		};
		expect(loadTutorialState(storage)).toEqual({
			tutorialCompleted: false,
			tutorialVersion: 0
		});

		values.set('tutorialCompleted', 'true');
		values.set('tutorialVersion', '"2"');
		expect(loadTutorialState(storage)).toEqual({
			tutorialCompleted: true,
			tutorialVersion: 2
		});
	});
});

describe('tutorial registry integrity', () => {
	it('mounts the overlay without an eager browser-target callback', () => {
		const overlaySource = readFileSync(
			new URL('../components/TutorialOverlay.svelte', import.meta.url),
			'utf8'
		);
		expect(overlaySource).not.toMatch(
			/const activeSteps\s*=[\s\S]*resolveActiveTutorialSteps[\s\S]*isTargetCurrentlyVisible/
		);
		expect(overlaySource).toContain('{#if activeIndex < resolvedSteps.length - 1}');
		expect(overlaySource).toContain('{#if activeIndex > 0}');
		expect(overlaySource).toContain("openPlayerModal(1, 'status_effects')");
		expect(overlaySource).toContain('setShowEmblemMenu(true)');
		expect(overlaySource).not.toContain("toggleIsMenuOpen('emblem')");
		expect(overlaySource).toContain('}, 2000)');
	});

	it('attaches tutorial selectors to the correct feature controls', () => {
		const settingsSource = readFileSync(
			new URL('../components/menu/subcomponents/settings/Settings.svelte', import.meta.url),
			'utf8'
		);
		const playerModalSource = readFileSync(
			new URL('../components/modals/playerDataModal/PlayerDataModal.svelte', import.meta.url),
			'utf8'
		);

		const scryfallSetting = settingsSource.match(
			/<div data-setting-id="scryfall"[\s\S]*?<\/button>/
		)?.[0];
		const syncSetting = settingsSource.match(/<div data-setting-id="sync"[\s\S]*?<\/button>/)?.[0];

		expect(scryfallSetting).toContain('data-tutorial="scryfall-search"');
		expect(scryfallSetting).not.toContain('openSyncModal');
		expect(syncSetting).toContain('data-tutorial="sync-menu"');
		expect(syncSetting).not.toContain('openScryfallModal');
		expect(playerModalSource).toMatch(
			/<input[\s\S]*data-tutorial="scryfall-search"[\s\S]*bind:value=\{searchQuery\}/
		);
	});

	it('uses unique IDs and has every title/body key in every locale', () => {
		const ids = tutorialSteps.map((step) => step.id);
		expect(new Set(ids).size).toBe(ids.length);

		const localeDirectory = new URL('../../locales/', import.meta.url);
		for (const localeFile of readdirSync(localeDirectory).filter((file) =>
			file.endsWith('.json')
		)) {
			const locale = JSON.parse(
				readFileSync(new URL(localeFile, localeDirectory), 'utf8')
			) as Record<string, string>;
			for (const step of tutorialSteps) {
				expect(locale[step.titleKey], `${localeFile} missing ${step.titleKey}`).toBeTruthy();
				expect(locale[step.bodyKey], `${localeFile} missing ${step.bodyKey}`).toBeTruthy();
			}
		}
	});

	it('keeps the tour practical and has one welcome and one finish step', () => {
		expect(tutorialSteps[0].id).toBe('welcome');
		expect(tutorialSteps).toHaveLength(14);
		expect(tutorialSteps.filter((step) => step.targetSelector === null)).toHaveLength(2);
		expect(tutorialSteps.every((step) => step.optional !== true)).toBe(true);
	});
});
