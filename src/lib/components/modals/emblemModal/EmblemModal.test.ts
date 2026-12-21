import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const modalSource = readFileSync(
	resolve(process.cwd(), 'src/lib/components/modals/emblemModal/EmblemModal.svelte'),
	'utf-8'
);

describe('Ring emblem overlay', () => {
	it('only shows on the front face and keeps a continuously running pulse', () => {
		expect(modalSource).toContain('isRingTemptsYouCard && currentFaceIndex === 0');
		expect(modalSource).toContain('@keyframes ring-tempts-border-pulse');
		expect(modalSource).toContain('animation: ring-tempts-border-pulse 2.4s ease-in-out infinite');
		expect(modalSource).toContain('animation-play-state: running');
		expect(modalSource).not.toContain('@media (prefers-reduced-motion: reduce)');
	});

	it('pulses from intense red to orange', () => {
		expect(modalSource).toContain('rgba(255, 45, 45, 1)');
		expect(modalSource).toContain('rgba(255, 177, 67, 1)');
	});

	it('uses the exact normalized level geometry', () => {
		expect(modalSource).toContain('left: 6.5%');
		expect(modalSource).toContain('right: 6.5%');
		expect(modalSource).toContain('top: 47.329%');
		expect(modalSource).toContain('height: 8.868%');
		expect(modalSource).toContain('top: 56.517%');
		expect(modalSource).toContain('height: 9.936%');
		expect(modalSource).toContain('top: 66.774%');
		expect(modalSource).toContain('height: 12.821%');
		expect(modalSource).toContain('top: 79.808%');
		expect(modalSource).toContain('height: 12.821%');
	});
});
