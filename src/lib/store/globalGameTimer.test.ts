import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';

vi.mock('svelte-i18n', () => {
	const store = {
		subscribe: (run: (value: unknown) => void) => {
			run((key: string) => key);
			return () => undefined;
		}
	};
	return {
		_: store,
		locale: store,
		register: vi.fn(),
		init: vi.fn(),
		getLocaleFromNavigator: () => 'en'
	};
});

vi.mock('$lib/utils/haptics', () => ({ vibrate: vi.fn() }));
vi.mock('$lib/utils/gameplaySound', () => ({ playGameplaySound: vi.fn() }));

import { appSettings } from './appSettings';
import { globalGameTimer } from './globalGameTimer';

describe('global game timer', () => {
	beforeEach(() => {
		appSettings.update((settings) => ({
			...settings,
			globalGameTimerEnabled: false,
			globalGameTimerDuration: 5400
		}));
		globalGameTimer.applyDuration(5400);
	});

	it('starts at the configured duration and pauses without changing it', () => {
		appSettings.update((settings) => ({
			...settings,
			globalGameTimerEnabled: true
		}));
		globalGameTimer.applyDuration(300);

		expect(get(globalGameTimer)).toMatchObject({
			remaining: 300,
			total: 300,
			running: false,
			minutePulseKind: 'positive'
		});

		globalGameTimer.stop();
		expect(get(globalGameTimer).running).toBe(false);
	});

	it('applies a new duration', () => {
		globalGameTimer.applyDuration(125);

		expect(get(globalGameTimer)).toMatchObject({
			remaining: 125,
			total: 125,
			running: false,
			minutePulseId: 0,
			minutePulseKind: 'positive'
		});
	});

	it('clamps durations to at least one second', () => {
		globalGameTimer.applyDuration(-50);

		expect(get(globalGameTimer)).toMatchObject({ remaining: 1, total: 1, running: false });
	});

	it('adopts remote timer state and marks overtime correctly', () => {
		globalGameTimer.applyRemoteState({ remaining: -12, total: 300, running: true });

		expect(get(globalGameTimer)).toMatchObject({
			remaining: -12,
			total: 300,
			running: true,
			minutePulseKind: 'negative'
		});
	});

	it('resets to the configured duration for a new game', () => {
		appSettings.update((settings) => ({
			...settings,
			globalGameTimerDuration: 180
		}));
		globalGameTimer.resetForNewGame();

		expect(get(globalGameTimer)).toMatchObject({
			remaining: 180,
			total: 180,
			running: false,
			minutePulseKind: 'positive'
		});
	});

	it('normalizes malformed remote values and overtime state', () => {
		globalGameTimer.applyRemoteState({
			remaining: Number.NaN,
			total: -4,
			running: true
		});

		expect(get(globalGameTimer)).toMatchObject({
			remaining: 0,
			total: 0,
			running: true,
			minutePulseKind: 'positive'
		});
	});

	it('rejects infinite remote timer values', () => {
		globalGameTimer.applyRemoteState({
			remaining: Number.POSITIVE_INFINITY,
			total: Number.NEGATIVE_INFINITY,
			running: true
		});

		expect(get(globalGameTimer)).toMatchObject({
			remaining: 0,
			total: 0,
			running: true,
			minutePulseKind: 'positive'
		});
	});
});
