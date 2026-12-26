import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('error boundary recovery', () => {
	it('offers reload and cache reset actions', () => {
		const source = readFileSync(new URL('./+error.svelte', import.meta.url), 'utf8');

		expect(source).toContain('clearCacheAndReload');
		expect(source).toContain('reloadPage');
		expect(source).toContain('localStorage.clear()');
		expect(source).toContain('serviceWorker.getRegistrations');
		expect(source).toContain('caches.keys()');
	});

	it('provides copyable technical details in development', () => {
		const source = readFileSync(new URL('./+error.svelte', import.meta.url), 'utf8');

		expect(source).toContain('copyErrorDetails');
		expect(source).toContain('navigator.clipboard.writeText');
		expect(source).toContain('import.meta.env.DEV');
	});
});
