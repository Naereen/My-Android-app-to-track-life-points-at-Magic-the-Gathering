import { beforeEach, describe, expect, it, vi } from 'vitest';

const { playGameplaySound, playPikachuResourceSound } = vi.hoisted(() => ({
	playGameplaySound: vi.fn(),
	playPikachuResourceSound: vi.fn()
}));

vi.mock('$lib/utils/gameplaySound', () => ({
	playGameplaySound,
	playPikachuResourceSound
}));

const storage = new Map<string, string>();
vi.stubGlobal('localStorage', {
	getItem: (key: string) => storage.get(key) ?? null,
	setItem: (key: string, value: string) => storage.set(key, value),
	removeItem: (key: string) => storage.delete(key),
	clear: () => storage.clear()
});

vi.mock('svelte-i18n', () => {
	const createStore = <T>(value: T) => ({
		subscribe: (run: (value: T) => void) => {
			run(value);
			return () => undefined;
		}
	});
	return {
		_: createStore((key: string) => key),
		locale: createStore('en'),
		register: vi.fn(),
		init: vi.fn(),
		getLocaleFromNavigator: vi.fn(() => 'en')
	};
});

import { get } from 'svelte/store';
import { clearGameHistory, gameHistory } from './gameHistory';
import { undoLastGameHistoryEntry } from './gameHistoryRestore';
import { resetResources, resourceCounter, setResource } from './resources';
import { resetAchievements, wonAchievements } from './achievements';

describe('resource sounds', () => {
	beforeEach(() => {
		playGameplaySound.mockReset();
		playPikachuResourceSound.mockReset();
		resetAchievements();
		clearGameHistory();
		resourceCounter.set({
			white: 0,
			blue: 0,
			black: 0,
			red: 0,
			green: 0,
			waste: 0,
			storm: 0
		});
	});

	it('plays a status-up sound when a resource count increases', () => {
		setResource('storm', 1);

		expect(playGameplaySound).toHaveBeenCalledWith('statusUp');
	});

	it('plays the Pikachu resource cue when a mana or Storm count reaches 3+', () => {
		setResource('blue', 2);
		playGameplaySound.mockReset();
		playPikachuResourceSound.mockReset();

		setResource('blue', 3);
		expect(playPikachuResourceSound).toHaveBeenCalledOnce();
		expect(playGameplaySound).not.toHaveBeenCalled();

		playPikachuResourceSound.mockReset();
		setResource('storm', 4);
		expect(playPikachuResourceSound).toHaveBeenCalledOnce();
	});

	it('plays a status-down sound when a resource count decreases', () => {
		setResource('storm', 1);
		playGameplaySound.mockReset();

		setResource('storm', 0);

		expect(playGameplaySound).toHaveBeenCalledWith('statusDown');
	});

	it('ignores non-finite resource counts instead of serializing NaN', () => {
		setResource('storm', Number.NaN);
		setResource('storm', Number.POSITIVE_INFINITY);

		expect(get(resourceCounter).storm).toBe(0);
		expect(playGameplaySound).not.toHaveBeenCalled();
		expect(JSON.stringify(get(resourceCounter))).not.toContain('null');
	});

	it('unlocks red mana and storm achievements in the resource store', () => {
		setResource('red', 3);
		setResource('storm', 4);

		expect(get(wonAchievements)).toEqual(
			expect.arrayContaining(['ruby_storm_specialist', 'long_turn'])
		);
	});

	it('undoes a resource reset', () => {
		setResource('storm', 3);
		clearGameHistory();
		setResource('storm', 3);
		resetResources();

		expect(get(resourceCounter).storm).toBe(0);
		expect(undoLastGameHistoryEntry()).toBe(true);
		expect(get(resourceCounter).storm).toBe(3);
		expect(get(gameHistory)).toHaveLength(0);
	});
});
