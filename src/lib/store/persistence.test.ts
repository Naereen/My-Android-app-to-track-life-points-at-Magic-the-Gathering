import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';

const storage = new Map<string, string>();

vi.stubGlobal('localStorage', {
	getItem: (key: string) => storage.get(key) ?? null,
	setItem: (key: string, value: string) => storage.set(key, value),
	removeItem: (key: string) => storage.delete(key),
	clear: () => storage.clear()
});
vi.stubGlobal('window', {});

describe('persistent stores', () => {
	beforeEach(() => {
		storage.clear();
		vi.resetModules();
	});

	it('hydrates a stored value and writes later updates', async () => {
		storage.set('test-persisted-store', JSON.stringify({ life: 40 }));
		const { persist } = await import('./persist');
		const store = persist('test-persisted-store', { life: 20 });

		expect(get(store)).toEqual({ life: 40 });

		store.set({ life: 37 });
		expect(JSON.parse(storage.get('test-persisted-store') ?? '{}')).toEqual({ life: 37 });
	});

	it('uses the initial value when stored JSON is invalid', async () => {
		storage.set('test-invalid-store', '{broken');
		const { persist } = await import('./persist');
		const store = persist('test-invalid-store', { enabled: true });

		expect(get(store)).toEqual({ enabled: true });
	});

	it('merges missing object fields with safe defaults', async () => {
		storage.set('test-legacy-store', JSON.stringify({ life: 40 }));
		const { persist } = await import('./persist');
		const store = persist('test-legacy-store', { life: 20, enabled: true });

		expect(get(store)).toEqual({ life: 40, enabled: true });
	});

	it('revives and serializes infinity life totals', async () => {
		const { lifeTotalJsonReplacer, lifeTotalJsonReviver } = await import('$lib/utils/lifeTotal');
		const payload = JSON.stringify({ life: Infinity }, lifeTotalJsonReplacer);
		const revived = JSON.parse(payload, lifeTotalJsonReviver);

		expect(payload).toContain('Infinity');
		expect(revived.life).toBe(Infinity);
	});
});
