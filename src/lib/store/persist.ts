import { writable, type Writable } from 'svelte/store';
import { lifeTotalJsonReplacer, lifeTotalJsonReviver } from '$lib/utils/lifeTotal';
import { safeStorageGet, safeStorageParse, safeStorageSet } from '$lib/utils/safeStorage';

const isBrowser = typeof window !== 'undefined';
let canUseLocalStorage = false;
if (isBrowser) {
	try {
		canUseLocalStorage = typeof localStorage !== 'undefined';
	} catch {
		canUseLocalStorage = false;
	}
}

const mergeWithDefaults = (defaults: unknown, persisted: unknown): unknown => {
	if (
		defaults !== null &&
		typeof defaults === 'object' &&
		!Array.isArray(defaults) &&
		persisted !== null &&
		typeof persisted === 'object' &&
		!Array.isArray(persisted)
	) {
		const merged: Record<string, unknown> = { ...persisted };
		for (const [key, defaultValue] of Object.entries(defaults)) {
			merged[key] =
				key in merged
					? mergeWithDefaults(defaultValue, (persisted as Record<string, unknown>)[key])
					: defaultValue;
		}
		return merged;
	}
	return persisted;
};

export function persist<T>(key: string, initial: T): Writable<T> {
	// SSR-safe design: initialize from code defaults on server, then hydrate from
	// localStorage only in browser. This prevents SSR crashes and hydration mismatches.
	let startingValue = initial;

	if (canUseLocalStorage) {
		try {
			const raw = safeStorageGet(localStorage, key);
			const parsed = safeStorageParse<unknown>(raw, lifeTotalJsonReviver);
			if (parsed !== null) {
				if (Array.isArray(initial) && Array.isArray(parsed)) {
					startingValue = parsed.map((value, index) => {
						const defaultValue = initial[index];
						return mergeWithDefaults(defaultValue, value) as T;
					}) as T;
				} else if (
					initial !== null &&
					typeof initial === 'object' &&
					parsed !== null &&
					typeof parsed === 'object' &&
					!Array.isArray(parsed)
				) {
					startingValue = mergeWithDefaults(initial, parsed) as T;
				}
			}
		} catch (e) {
			// ignore parse errors and fall back to initial
		}
	}

	const store = writable<T>(startingValue);

	if (canUseLocalStorage) {
		// Storage writes are best-effort: quota errors must not break gameplay state updates.
		store.subscribe((value) => {
			try {
				safeStorageSet(localStorage, key, JSON.stringify(value, lifeTotalJsonReplacer));
			} catch (e) {
				// ignore quota/write errors
			}
		});
	}

	return store;
}
