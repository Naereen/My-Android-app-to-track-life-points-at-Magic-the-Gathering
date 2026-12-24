import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';

const vibrate = vi.hoisted(() => vi.fn());
const playGameplaySound = vi.hoisted(() => vi.fn());

vi.mock('$lib/utils/haptics', () => ({ vibrate }));
vi.mock('$lib/utils/gameplaySound', () => ({ playGameplaySound }));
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

import { appSettings } from './appSettings';
import { appState } from './appState';
import { turnTimer } from './turnTimer';

describe('per-turn timer', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vibrate.mockReset();
		playGameplaySound.mockReset();
		appSettings.update((settings) => ({
			...settings,
			turnTimerDuration: 120,
			hapticsEnabled: true,
			turnTimerSound: true
		}));
		appState.update((state) => ({ ...state, currentTurn: 2 }));
		turnTimer.stop();
		turnTimer.applyRemoteState({
			remaining: 0,
			total: 0,
			running: false,
			playerIndex: null
		});
	});

	it('starts a fresh timer for a new player', () => {
		turnTimer.startForPlayer(2);

		expect(get(turnTimer)).toMatchObject({
			remaining: 120,
			total: 120,
			running: true,
			playerIndex: 2
		});
	});

	it('pauses and resumes without resetting remaining time', () => {
		turnTimer.startForPlayer(1);
		vi.advanceTimersByTime(3000);
		turnTimer.pause();
		const paused = get(turnTimer);

		expect(paused.running).toBe(false);
		expect(paused.remaining).toBe(117);

		turnTimer.resume();
		expect(get(turnTimer)).toMatchObject({ running: true, playerIndex: 1, remaining: 117 });
	});

	it('allows overtime and emits timeout feedback on crossing zero', () => {
		turnTimer.startForPlayer(3);
		vi.advanceTimersByTime(121_000);

		expect(get(turnTimer).remaining).toBeLessThanOrEqual(-1);
		expect(vibrate).toHaveBeenCalledWith(200);
		expect(playGameplaySound).toHaveBeenCalledWith('timerTimeout', {
			ignoreSoundEffectsSetting: true
		});
	});

	it('resets for the current turn owner', () => {
		appState.update((state) => ({ ...state, currentTurn: 4 }));
		turnTimer.resetForCurrent(true);

		expect(get(turnTimer)).toMatchObject({
			remaining: 120,
			total: 120,
			running: true,
			playerIndex: 4
		});
	});

	it('adopts remote timer state without timeout feedback', () => {
		turnTimer.applyRemoteState({
			remaining: 75,
			total: 90,
			running: false,
			playerIndex: 5
		});

		expect(get(turnTimer)).toEqual({
			remaining: 75,
			total: 90,
			running: false,
			playerIndex: 5
		});
		expect(vibrate).not.toHaveBeenCalled();
		expect(playGameplaySound).not.toHaveBeenCalled();
	});

	it('normalizes malformed remote timer values and clamps negative totals', () => {
		turnTimer.applyRemoteState({
			remaining: Number.NaN,
			total: -20,
			running: true,
			playerIndex: null
		});

		expect(get(turnTimer)).toEqual({
			remaining: 0,
			total: 0,
			running: true,
			playerIndex: null
		});
	});

	it('rejects infinite remote timer values', () => {
		turnTimer.applyRemoteState({
			remaining: Number.POSITIVE_INFINITY,
			total: Number.NEGATIVE_INFINITY,
			running: true,
			playerIndex: 99
		});

		expect(get(turnTimer)).toMatchObject({
			remaining: 0,
			total: 0,
			running: true,
			playerIndex: null
		});
	});
});
