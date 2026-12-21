import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repoRoot = process.cwd();

describe('one-player layout routing', () => {
	it('renders a dedicated layout for playerCount 1', () => {
		const pageSource = readFileSync(resolve(repoRoot, 'src/routes/+page.svelte'), 'utf-8');
		const layoutSource = readFileSync(
			resolve(repoRoot, 'src/lib/layouts/OnePlayerLayout.svelte'),
			'utf-8'
		);

		expect(pageSource).toContain(
			"import OnePlayerLayout from '$lib/layouts/OnePlayerLayout.svelte'"
		);
		expect(pageSource).toContain(
			'{#if $appSettings.onePlayerMode || $appSettings.playerCount === 1}'
		);
		expect(pageSource).toContain('<OnePlayerLayout />');
		expect(layoutSource).toContain('id={cameraPlayerId}');
	});
});
