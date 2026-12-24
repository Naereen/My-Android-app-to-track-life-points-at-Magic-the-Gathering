import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
	BREAKING_GLASS_MAX_CRACKS,
	evictOldestCracks,
	generateCrackImpact,
	generateFractalCracks,
	generateCrackRays,
	getBreakingGlassRayCount,
	getBreakingGlassStage,
	mapPanelImpactOrigin,
	shouldTriggerBreakingGlass,
	type CrackImpact
} from './breakingGlass';

describe('breaking glass impact generator', () => {
	it('keeps the overlay excluded from direct-child stacking overrides', () => {
		const css = readFileSync(resolve(process.cwd(), 'src/app.css'), 'utf-8');
		expect(css).toContain(':not(.breaking-glass-overlay)');
	});

	it('wires click coordinates and cumulative intensity into both player layouts', () => {
		const vertical = readFileSync(
			resolve(process.cwd(), 'src/lib/components/player/PlayerVertical.svelte'),
			'utf-8'
		);
		const horizontal = readFileSync(
			resolve(process.cwd(), 'src/lib/components/player/PlayerHorizontal.svelte'),
			'utf-8'
		);
		for (const layout of [vertical, horizontal]) {
			expect(layout).toContain('captureDamageOrigin');
			expect(layout).toContain('data-life-action="subtract"');
			expect(layout).toContain('originXPct={damageOriginXPct}');
			expect(layout).toContain('originYPct={damageOriginYPct}');
		}
		expect(vertical).toContain('mapPanelImpactOrigin(rawX, rawY, orientation)');
	});

	it('generates deterministic bounded impacts', () => {
		const first = generateCrackImpact(3, 1, 1000);
		const repeated = generateCrackImpact(3, 1, 1000);

		expect(first).toEqual(repeated);
		expect(first.xPct).toBeGreaterThanOrEqual(12);
		expect(first.xPct).toBeLessThanOrEqual(88);
		expect(first.yPct).toBeGreaterThanOrEqual(12);
		expect(first.yPct).toBeLessThanOrEqual(88);
		expect(first.scale).toBeGreaterThanOrEqual(0.28);
		expect(first.scale).toBeLessThanOrEqual(1.62);
		expect([0, 1, 2]).toContain(first.variant);
		expect(first.intensity).toBeGreaterThanOrEqual(0.18);
	});

	it('uses the click coordinates and increasingly intense scales', () => {
		const first = generateCrackImpact(3, 1, 1000, 25, 35, 0.18, 1);
		const severe = generateCrackImpact(3, 2, 1001, 25, 35, 1, 8);

		expect(first.xPct).toBe(25);
		expect(first.yPct).toBe(35);
		expect(severe.intensity).toBe(1);
		expect(severe.scale).toBeGreaterThan(first.scale);
	});

	it('mirrors click coordinates for 180-degree down-facing panels', () => {
		expect(mapPanelImpactOrigin(90, 10, 'down')).toEqual({ xPct: 10, yPct: 90 });
		expect(mapPanelImpactOrigin(90, 10, 'up')).toEqual({ xPct: 90, yPct: 10 });
	});

	it('progresses through 20 dense staged levels', () => {
		expect(getBreakingGlassStage(1)).toBe(1);
		expect(getBreakingGlassStage(4)).toBe(4);
		expect(getBreakingGlassStage(8)).toBe(8);
		expect(getBreakingGlassStage(20)).toBe(20);
		expect(getBreakingGlassStage(40)).toBe(20);
		expect(getBreakingGlassRayCount(1)).toBe(2);
		expect(getBreakingGlassRayCount(8)).toBe(12);
		expect(getBreakingGlassRayCount(20)).toBe(43);
		expect(generateCrackRays(1, 7)).toHaveLength(2);
		expect(generateCrackRays(20, 7)).toHaveLength(43);
	});

	it('includes impact flash, shockwave, and drawn cracks without dark shard polygons', () => {
		const component = readFileSync(
			resolve(process.cwd(), 'src/lib/components/BreakingGlassOverlay.svelte'),
			'utf-8'
		);
		expect(component).toContain('impact-flash');
		expect(component).toContain('impact-shockwave');
		expect(component).toContain('@keyframes crack-draw');
		expect(component).toContain('crack-segment-highlight');
		expect(component).not.toContain('missing-shard');
	});

	it('generates bounded recursive fractal cracks with increasing density', () => {
		const stageOne = generateFractalCracks(1, 7);
		const stageTwenty = generateFractalCracks(20, 7);
		expect(stageOne.length).toBeGreaterThanOrEqual(2);
		expect(stageTwenty.length).toBeGreaterThan(stageOne.length);
		expect(stageTwenty.length).toBeLessThanOrEqual(180);
	});

	it('filters thresholds and disabled or suppressed hits', () => {
		expect(shouldTriggerBreakingGlass(-5, true, 1)).toBe(true);
		expect(shouldTriggerBreakingGlass(-5, true, 5)).toBe(true);
		expect(shouldTriggerBreakingGlass(-4, true, 5)).toBe(false);
		expect(shouldTriggerBreakingGlass(5, true, 1)).toBe(false);
		expect(shouldTriggerBreakingGlass(-5, false, 1)).toBe(false);
		expect(shouldTriggerBreakingGlass(-5, true, 1, true)).toBe(false);
	});

	it('evicts oldest impacts and hard-caps concurrent cracks', () => {
		const impacts: CrackImpact[] = Array.from({ length: 12 }, (_, index) => ({
			id: `${index}`,
			xPct: 50,
			yPct: 50,
			rotationDeg: 0,
			scale: 1,
			variant: 0,
			createdAt: index,
			intensity: 0.18 + index / 12,
			stage: Math.min(8, index + 1)
		}));

		const capped = evictOldestCracks(impacts);
		expect(capped).toHaveLength(BREAKING_GLASS_MAX_CRACKS);
		expect(capped.map((impact) => impact.id)).toEqual(['5', '6', '7', '8', '9', '10', '11']);
	});
});
