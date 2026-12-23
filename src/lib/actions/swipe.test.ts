import { describe, expect, it } from 'vitest';
import {
	clampPanelIndex,
	getNextPanelIndex,
	resolveSwipeDirection,
	shouldIgnoreSwipeTarget,
	PLAYER_DATA_PANELS
} from './swipe';

describe('horizontal swipe detection', () => {
	it('detects a swipe left and swipe right above the threshold', () => {
		expect(resolveSwipeDirection({ x: 200, y: 100, time: 0 }, { x: 140, y: 105, time: 100 })).toBe(
			'left'
		);
		expect(resolveSwipeDirection({ x: 100, y: 200, time: 0 }, { x: 160, y: 205, time: 100 })).toBe(
			'right'
		);
	});

	it('ignores short swipes below the threshold', () => {
		expect(
			resolveSwipeDirection({ x: 100, y: 100, time: 0 }, { x: 125, y: 100, time: 200 })
		).toBeNull();
	});

	it('ignores gestures dominated by vertical movement', () => {
		expect(
			resolveSwipeDirection({ x: 100, y: 100, time: 0 }, { x: 130, y: 160, time: 100 })
		).toBeNull();
		expect(
			resolveSwipeDirection({ x: 100, y: 100, time: 0 }, { x: 130, y: 130, time: 100 })
		).toBeNull();
	});

	it('ignores sliders, inputs, buttons, and explicitly excluded targets', () => {
		for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON']) {
			const target = { tagName, matches: () => false, closest: () => null } as unknown as Element;
			expect(shouldIgnoreSwipeTarget(target)).toBe(true);
		}

		const range = {
			tagName: 'INPUT',
			matches: (selector: string) => selector.includes('[type="range"]'),
			closest: () => null
		} as unknown as Element;
		expect(shouldIgnoreSwipeTarget(range)).toBe(true);

		const excluded = {
			tagName: 'DIV',
			matches: () => false,
			closest: (selector: string) => (selector.includes('[data-no-swipe]') ? excluded : null)
		} as unknown as Element;
		expect(shouldIgnoreSwipeTarget(excluded)).toBe(true);
	});

	it('clamps panel navigation at both boundaries', () => {
		expect(PLAYER_DATA_PANELS).toEqual(['background', 'status_effects', 'commander']);
		expect(clampPanelIndex(-1, 3)).toBe(0);
		expect(clampPanelIndex(3, 3)).toBe(2);
		expect(getNextPanelIndex(0, 3, 'right')).toBe(0);
		expect(getNextPanelIndex(2, 3, 'left')).toBe(2);
		expect(getNextPanelIndex(0, 3, 'left')).toBe(1);
		expect(getNextPanelIndex(2, 3, 'right')).toBe(1);
	});
});
