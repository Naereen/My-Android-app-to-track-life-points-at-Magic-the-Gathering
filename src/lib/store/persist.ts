import { writable, type Writable } from 'svelte/store';
import { lifeTotalJsonReplacer, lifeTotalJsonReviver } from '$lib/utils/lifeTotal';

const isBrowser = typeof window !== 'undefined' && typeof localStorage !== 'undefined';

export function persist<T>(key: string, initial: T): Writable<T> {
	// SSR-safe design: initialize from code defaults on server, then hydrate from
	// localStorage only in browser. This prevents SSR crashes and hydration mismatches.
	let startingValue = initial;

	if (isBrowser) {
		try {
			const raw = localStorage.getItem(key);
			if (raw) {
				const parsed = JSON.parse(raw, lifeTotalJsonReviver) as unknown;
				if (Array.isArray(initial) && Array.isArray(parsed)) {
					startingValue = parsed.map((value, index) => {
						const defaultValue = initial[index];
						if (
							value !== null &&
							typeof value === 'object' &&
							!Array.isArray(value) &&
							defaultValue !== null &&
							typeof defaultValue === 'object' &&
							!Array.isArray(defaultValue)
						) {
							return { ...defaultValue, ...value };
						}
						return value;
					}) as T;
				} else if (
					initial !== null &&
					typeof initial === 'object' &&
					parsed !== null &&
					typeof parsed === 'object' &&
					!Array.isArray(parsed)
				) {
					startingValue = { ...initial, ...parsed } as T;
				}
			}
		} catch (e) {
			// ignore parse errors and fall back to initial
		}
	}

	const store = writable<T>(startingValue);

	if (isBrowser) {
		// Storage writes are best-effort: quota errors must not break gameplay state updates.
		store.subscribe((value) => {
			try {
				localStorage.setItem(key, JSON.stringify(value, lifeTotalJsonReplacer));
			} catch (e) {
				// ignore quota/write errors
			}
		});
	}

	return store;
}
