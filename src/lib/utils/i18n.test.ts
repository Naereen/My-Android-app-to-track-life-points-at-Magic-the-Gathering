import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';

describe('synchronous i18n bootstrap', () => {
	beforeEach(() => {
		vi.resetModules();
		vi.stubGlobal('window', {});
		vi.stubGlobal('document', {
			documentElement: {
				lang: '',
				setAttribute: vi.fn()
			}
		});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('formats messages when localStorage is empty', async () => {
		vi.stubGlobal('localStorage', {
			getItem: () => null
		});
		vi.stubGlobal('navigator', { language: 'en-US' });

		await import('./i18n.js');
		const { _ } = await import('svelte-i18n');

		expect(() => get(_)('app_name')).not.toThrow();
		expect(get(_)('app_name')).toBeTruthy();
	});

	it('falls back safely when appSettings JSON is corrupted', async () => {
		vi.stubGlobal('localStorage', {
			getItem: () => '{broken'
		});
		vi.stubGlobal('navigator', { language: 'fr-FR' });

		await import('./i18n.js');
		const { _ } = await import('svelte-i18n');

		expect(() => get(_)('app_name')).not.toThrow();
		expect(get(_)('app_name')).toBeTruthy();
	});

	it('falls back safely for unsupported and restricted locale storage', async () => {
		vi.stubGlobal('localStorage', {
			getItem: () => JSON.stringify({ locale: 'xx-YY' })
		});
		vi.stubGlobal('navigator', { language: 'xx-YY' });

		await import('./i18n.js');
		const { _ } = await import('svelte-i18n');

		expect(() => get(_)('app_name')).not.toThrow();
		expect(get(_)('app_name')).toBeTruthy();
	});

	it('does not throw when storage access throws', async () => {
		vi.stubGlobal('localStorage', {
			getItem: () => {
				throw new Error('storage blocked');
			}
		});
		vi.stubGlobal('navigator', { language: 'unsupported' });

		await import('./i18n.js');
		const { _ } = await import('svelte-i18n');

		expect(() => get(_)('app_name')).not.toThrow();
	});
});
