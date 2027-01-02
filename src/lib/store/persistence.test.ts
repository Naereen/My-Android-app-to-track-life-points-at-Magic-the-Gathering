import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';

const storage = new Map<string, string>();

const stubBrowserStorage = () => {
	vi.stubGlobal('window', {});
	vi.stubGlobal('localStorage', {
		getItem: (key: string) => storage.get(key) ?? null,
		setItem: (key: string, value: string) => storage.set(key, value),
		removeItem: (key: string) => storage.delete(key),
		clear: () => storage.clear()
	});
};

describe('persistent stores', () => {
	beforeEach(() => {
		storage.clear();
		vi.resetModules();
		stubBrowserStorage();
	});

	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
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

	it('falls back safely when localStorage access throws', async () => {
		vi.stubGlobal('localStorage', {
			getItem: () => {
				throw new Error('restricted');
			},
			setItem: () => undefined
		});
		const { persist } = await import('./persist');
		const store = persist('restricted-store', { enabled: true });

		expect(get(store)).toEqual({ enabled: true });
		store.set({ enabled: false });
		expect(get(store)).toEqual({ enabled: false });
	});

	it('does not throw when localStorage writes are blocked', async () => {
		vi.stubGlobal('localStorage', {
			getItem: () => null,
			setItem: () => {
				throw new Error('quota exceeded');
			}
		});
		const { persist } = await import('./persist');
		const store = persist('quota-store', { life: 20 });

		expect(() => store.set({ life: 19 })).not.toThrow();
		expect(get(store)).toEqual({ life: 19 });
	});

	it('merges partial array records with their defaults', async () => {
		storage.set('test-player-array-store', JSON.stringify([{ id: 1, lifeTotal: 12 }, { id: 2 }]));
		const { persist } = await import('./persist');
		const store = persist('test-player-array-store', [
			{ id: 0, lifeTotal: 40, isDead: false },
			{ id: 0, lifeTotal: 40, isDead: false }
		]);

		expect(get(store)).toEqual([
			{ id: 1, lifeTotal: 12, isDead: false },
			{ id: 2, lifeTotal: 40, isDead: false }
		]);
	});

	it('migrates legacy app settings with the usual-token tracker disabled', async () => {
		storage.set('test-legacy-settings', JSON.stringify({ locale: 'fr', playerCount: 4 }));
		const { persist } = await import('./persist');
		const store = persist('test-legacy-settings', {
			locale: 'en',
			playerCount: 2,
			trackUsualTokens: false
		});

		expect(get(store)).toEqual({
			locale: 'fr',
			playerCount: 4,
			trackUsualTokens: false
		});
	});

	it('migrates and persists independent danger animation preferences', async () => {
		vi.doMock('../utils/i18n.js', () => ({ SUPPORTED_LOCALES: ['en', 'fr'] }));
		storage.set('appSettings', JSON.stringify({ playerCount: 2 }));
		const { appSettings, setDangerFlamesEnabled, setPoisonBubblesEnabled } = await import(
			'./appSettings'
		);
		expect(get(appSettings)).toMatchObject({
			playerCount: 2,
			dangerFlamesEnabled: true,
			poisonBubblesEnabled: true
		});
		setDangerFlamesEnabled(false);
		setPoisonBubblesEnabled(false);
		vi.resetModules();
		const reloaded = await import('./appSettings');
		expect(get(reloaded.appSettings)).toMatchObject({
			playerCount: 2,
			dangerFlamesEnabled: false,
			poisonBubblesEnabled: false
		});
		vi.doUnmock('../utils/i18n.js');
	});

	it('deep-merges nested legacy state fields', async () => {
		storage.set(
			'test-nested-legacy-store',
			JSON.stringify({ statusEffects: { poisonMode: true }, options: { locale: 'fr' } })
		);
		const { persist } = await import('./persist');
		const store = persist('test-nested-legacy-store', {
			statusEffects: { poisonMode: false, monarch: false },
			options: { locale: 'en', sound: true }
		});

		expect(get(store)).toEqual({
			statusEffects: { poisonMode: true, monarch: false },
			options: { locale: 'fr', sound: true }
		});
	});

	it('ignores persisted values with the wrong root shape', async () => {
		storage.set('test-wrong-shape-store', JSON.stringify(['not', 'an', 'object']));
		const { persist } = await import('./persist');
		const store = persist('test-wrong-shape-store', { life: 20, enabled: true });

		expect(get(store)).toEqual({ life: 20, enabled: true });
	});

	it('uses defaults when browser globals are unavailable', async () => {
		vi.stubGlobal('window', undefined);
		vi.stubGlobal('localStorage', undefined);
		const { persist } = await import('./persist');
		const store = persist('server-store', { life: 40 });

		expect(get(store)).toEqual({ life: 40 });
		store.set({ life: 37 });
		expect(get(store)).toEqual({ life: 37 });
	});
});
