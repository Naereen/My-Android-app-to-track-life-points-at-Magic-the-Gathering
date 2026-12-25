import { get, type Writable } from 'svelte/store';
import { persist } from './persist';
import { addGameHistoryEntry } from './gameHistory';
import { playGameplaySound, playPikachuResourceSound } from '$lib/utils/gameplaySound';
import { recordAchievementRedMana, recordAchievementStormCounter } from './achievements';

export const resourceCounter: Writable<{ [key in App.Resources.Resource]: number }> = persist(
	'resourceCounter',
	{
		white: 0,
		blue: 0,
		black: 0,
		red: 0,
		green: 0,
		waste: 0,
		storm: 0
	}
);

/**
 * Sets one shared resource counter (mana, storm, etc.) to a non-negative integer value.
 * Adds a `resourceChange` game-history entry only when the value actually changes.
 * @param {App.Resources.Resource} resourceType Resource key to update.
 * @param {number} count Requested new value.
 * @returns {void}
 */
export const setResource = (resourceType: App.Resources.Resource, count: number) => {
	if (!Number.isFinite(count)) return;
	const nextCount = Math.max(0, Math.trunc(count));
	let previousCount = 0;
	let changed = false;

	resourceCounter.update((currentResources) => {
		const resources = { ...currentResources };
		previousCount = resources[resourceType] ?? 0;
		if (previousCount === nextCount) {
			return resources;
		}

		resources[resourceType] = nextCount;
		changed = true;
		return resources;
	});

	if (changed) {
		if (nextCount >= 3) {
			playPikachuResourceSound();
		} else {
			playGameplaySound(nextCount > previousCount ? 'statusUp' : 'statusDown');
		}
		if (resourceType === 'red') recordAchievementRedMana(nextCount);
		if (resourceType === 'storm') recordAchievementStormCounter(nextCount);
		addGameHistoryEntry({
			playerId: 0,
			playerName: '',
			kind: 'resourceChange',
			payload: {
				key: resourceType,
				from: previousCount,
				to: nextCount
			}
		});
	}
};

/**
 * Resets all shared resources to `0`.
 * Adds a `resourceReset` history entry when at least one value was non-zero.
 * @returns {void}
 */
export const resetResources = () => {
	let changed = false;
	const beforeResources = get(resourceCounter);

	resourceCounter.update((currentResources) => {
		const resources = { ...currentResources };
		for (const resource in resources) {
			if (resources[resource as App.Resources.Resource] !== 0) {
				changed = true;
			}
			resources[resource as App.Resources.Resource] = 0;
		}
		return resources;
	});

	if (changed) {
		addGameHistoryEntry({
			playerId: 0,
			playerName: '',
			kind: 'resourceReset',
			payload: {
				beforeResources: { ...beforeResources }
			}
		});
	}
};
