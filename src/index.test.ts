import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('sum test', () => {
	it('adds 1 + 2 to equal 3', () => {
		expect(1 + 2).toBe(3);
	});
});

describe('K.O. player background veil', () => {
	it('uses a dark translucent overlay below player content', () => {
		const css = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
		const deadRule = css.match(
			/\.bg-rotated-overlay\.dead,[\s\S]*?\.bg-rotated-horizontal-overlay\.dead\s*\{([\s\S]*?)\n\t\}/
		);

		expect(deadRule).not.toBeNull();
		expect(deadRule?.[1]).toContain('z-index: 6');
		expect(deadRule?.[1]).toContain('rgba(32, 32, 32, 0.62)');
		expect(deadRule?.[1]).toContain('grayscale(0.85)');
		expect(deadRule?.[1]).not.toContain('rgba(255, 255, 255');
	});

	it('binds the dead state to both player layout containers', () => {
		const vertical = readFileSync(
			new URL('./lib/components/player/PlayerVertical.svelte', import.meta.url),
			'utf8'
		);
		const horizontal = readFileSync(
			new URL('./lib/components/player/PlayerHorizontal.svelte', import.meta.url),
			'utf8'
		);

		expect(vertical).toContain('class:dead={isDead}');
		expect(horizontal).toContain('class:dead={isDead}');
	});
});
