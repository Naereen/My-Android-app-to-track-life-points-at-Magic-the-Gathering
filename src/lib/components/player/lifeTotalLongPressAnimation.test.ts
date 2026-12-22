import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(currentDir, '../../../..');

const readRepoFile = (relativePath: string) =>
	readFileSync(resolve(repoRoot, relativePath), 'utf-8');

describe('long-press life total animation wiring', () => {
	it('targets plus and minus button classes for their active and holding states', () => {
		const css = readRepoFile('src/app.css');
		const vertical = readRepoFile('src/lib/components/player/PlayerVertical.svelte');
		const horizontal = readRepoFile('src/lib/components/player/PlayerHorizontal.svelte');

		expect(css).toContain('button.plus:active');
		expect(css).toContain('button.plus.holding');
		expect(css).toContain('button.minus:active');
		expect(css).toContain('button.minus.holding');
		expect(vertical).toContain("class:holding={isHolding && holdingType === 'add'}");
		expect(vertical).toContain("class:holding={isHolding && holdingType === 'subtract'}");
		expect(horizontal).toContain("class:holding={isHolding && holdingType === 'add'}");
		expect(horizontal).toContain("class:holding={isHolding && holdingType === 'subtract'}");
	});

	it('wires the danger pulse overlay into both player layouts', () => {
		const css = readRepoFile('src/app.css');
		const vertical = readRepoFile('src/lib/components/player/PlayerVertical.svelte');
		const horizontal = readRepoFile('src/lib/components/player/PlayerHorizontal.svelte');

		expect(css).toContain('.bg-rotated-overlay.danger');
		expect(css).toContain('.bg-rotated-horizontal-overlay.danger');
		expect(css).toContain('@keyframes player-danger-pulse');
		expect(css).toContain('prefers-reduced-motion: reduce');
		expect(css).toContain('transform: scale(0.96)');
		expect(css).toContain('transform: scale(1.11)');
		expect(css).toContain('4s cubic-bezier');
		expect(css).toContain('contain: paint');
		expect(css).toContain('.bg-rotated > *:not(.bg-rotated-overlay)');
		expect(css).toMatch(
			/\.bg-rotated-horizontal\s*>\s*\*:not\(\.bg-rotated-horizontal-overlay\):not\(\.player-background\):not\(\.danger-flames\)/
		);
		expect(css).toContain(
			'.bg-rotated > *:not(.bg-rotated-overlay):not(.player-background):not(.danger-flames)'
		);
		expect(vertical).toContain('class:danger={isInDanger && !isDead}');
		expect(horizontal).toContain('class:danger={isInDanger && !isDead}');
		expect(vertical).toContain('aria-hidden="true"');
		expect(horizontal).toContain('aria-hidden="true"');
		expect(vertical).not.toContain('class:opacity-75={$players[index].highlighted}');
		expect(horizontal).not.toContain('class:opacity-75={$players[index].highlighted}');
	});

	it('adds the CSS flame animation to both dangerous player layouts', () => {
		const flames = readRepoFile('src/lib/components/player/DangerFlames.svelte');
		const vertical = readRepoFile('src/lib/components/player/PlayerVertical.svelte');
		const horizontal = readRepoFile('src/lib/components/player/PlayerHorizontal.svelte');

		expect(flames).toContain('@keyframes danger-flame-rise');
		expect(flames).toContain('prefers-reduced-motion: reduce');
		expect(flames).toContain('aria-hidden="true"');
		expect(vertical).toContain('<DangerFlames');
		expect(horizontal).toContain('rotation={backgroundRotationForOrientation(orientation)}');
		for (const layout of [vertical, horizontal]) {
			expect(layout).toContain('lifeTotal={$players[index].lifeTotal}');
			expect(layout).toContain('poison={$players[index].poison ?? 0}');
			expect(layout).toContain('startingLifeTotal={$appSettings.startingLifeTotal}');
		}
		expect(vertical).toContain('{#if isLifeDanger && !isDead}');
		expect(horizontal).toContain('{#if isLifeDanger && !isDead}');
		expect(vertical).toContain('{#if poisonCount >= 3 && !isDead}');
		expect(horizontal).toContain('{#if poisonCount >= 3 && !isDead}');
		expect(vertical).toContain('class:poisonDanger={isPoisonDanger && !isDead}');
		expect(horizontal).toContain('class:poisonDanger={isPoisonDanger && !isDead}');

		const appCss = readRepoFile('src/app.css');
		expect(appCss).toContain('.bg-rotated-overlay.poisonDanger');
		expect(appCss).toContain('.bg-rotated-horizontal-overlay.poisonDanger');
		expect(appCss).toContain('@keyframes player-poison-danger-pulse');
	});

	it('defines the vibration animation class and keyframes in global CSS', () => {
		const css = readRepoFile('src/app.css');
		expect(css).toContain('.life-total-longpress-vibrate');
		expect(css).toContain('@keyframes life-total-longpress-vibrate');
	});

	it('uses a stronger, longer life-total vibration for long-press changes', () => {
		const css = readRepoFile('src/app.css');
		expect(css).toContain('life-total-longpress-vibrate 360ms ease-in-out');
		expect(css).toContain('translate: -6px -2px');
		expect(css).toContain('translate: 6px 2px');
	});

	it('vibration keyframes use standalone translate property (not transform: translateX) to preserve element rotation', () => {
		const css = readRepoFile('src/app.css');
		// Extract the full keyframes block by tracking brace depth
		const keyframesStart = css.indexOf('@keyframes life-total-longpress-vibrate');
		expect(keyframesStart).toBeGreaterThan(-1);
		const openBrace = css.indexOf('{', keyframesStart);
		let depth = 0;
		let end = openBrace;
		for (let i = openBrace; i < css.length; i++) {
			if (css[i] === '{') depth++;
			else if (css[i] === '}') {
				depth--;
				if (depth === 0) {
					end = i;
					break;
				}
			}
		}
		const keyframesBlock = css.slice(keyframesStart, end + 1);
		// Must use standalone `translate` property so that `transform: rotate()` from
		// orientation classes (e.g. `-rotate-180` for `orientation === 'left'`) is not overridden.
		expect(keyframesBlock).toContain('translate:');
		expect(keyframesBlock).not.toContain('transform: translateX');
	});

	it('applies vibration class on long-press +10/-10 steps in vertical player UI', () => {
		const vertical = readRepoFile('src/lib/components/player/PlayerVertical.svelte');
		expect(vertical).toContain('class:life-total-longpress-vibrate={lifeTotalVibrate}');
		expect(vertical).toContain('const applyLongPressLifeStep');
	});

	it('applies vibration class on long-press +10/-10 steps in horizontal player UI', () => {
		const horizontal = readRepoFile('src/lib/components/player/PlayerHorizontal.svelte');
		expect(horizontal).toContain('class:life-total-longpress-vibrate={lifeTotalVibrate}');
		expect(horizontal).toContain('const applyLongPressLifeStep');
	});

	it('keeps the minimap and status-effects bar in the vertical life-total column', () => {
		const vertical = readRepoFile('src/lib/components/player/PlayerVertical.svelte');
		const barIndex = vertical.indexOf(
			'class="grow h-1/3 w-full flex items-start justify-center pt-1 pointer-events-none"'
		);

		expect(barIndex).toBeGreaterThan(-1);
		expect(vertical.slice(barIndex)).toContain('<Minimap');
		expect(vertical.slice(barIndex)).toContain('tooltip_status_command_tax');
		expect(vertical.slice(0, barIndex)).not.toContain('<!-- Minimap & Status effects bar -->');
	});

	it('rotates infinity for left and right-facing player panels', () => {
		const value = readRepoFile('src/lib/components/player/LifeTotalValue.svelte');
		const horizontal = readRepoFile('src/lib/components/player/PlayerHorizontal.svelte');
		expect(value).toContain("orientation === 'right'");
		expect(value).toContain("'90deg'");
		expect(value).toContain("orientation === 'left'");
		expect(value).toContain("'-90deg'");
		expect(horizontal).toContain('{orientation}');
		expect(horizontal).toContain('$players[index].lifeTotal !== Infinity');
	});
});
