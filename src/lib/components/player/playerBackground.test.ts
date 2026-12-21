import { describe, expect, it } from 'vitest';
import {
	backgroundRotationForOrientation,
	getBackgroundCanvasSize,
	getCommanderMinimapHeightRem,
	getMinimapParentRotation,
	getMinimapVerticalObjectPosition,
	getMinimapHorizontalObjectPosition,
	getRelativeBackgroundRotation,
	getSplitSideFromPointer,
	normalizeBackgroundRotation
} from './playerBackground';

describe('player backgrounds', () => {
	it('maps each seat direction to its visual rotation', () => {
		expect(backgroundRotationForOrientation('up')).toBe(0);
		expect(backgroundRotationForOrientation('right')).toBe(90);
		expect(backgroundRotationForOrientation('down')).toBe(180);
		expect(backgroundRotationForOrientation('left')).toBe(-90);
	});

	it('swaps the canvas dimensions for quarter-turn seats', () => {
		expect(getBackgroundCanvasSize(240, 400, 0)).toEqual({ width: 240, height: 400 });
		expect(getBackgroundCanvasSize(240, 400, 90)).toEqual({ width: 400, height: 240 });
		expect(getBackgroundCanvasSize(240, 400, -90)).toEqual({ width: 400, height: 240 });
		expect(getBackgroundCanvasSize(240, 400, 180)).toEqual({ width: 240, height: 400 });
	});

	it('subtracts a rotating parent from minimap artwork', () => {
		expect(getMinimapParentRotation('right', false)).toBe(0);
		expect(getMinimapParentRotation('down', false)).toBe(180);
		expect(getMinimapParentRotation('right', true)).toBe(90);
		expect(getRelativeBackgroundRotation('right', 90)).toBe(0);
		expect(getRelativeBackgroundRotation('down', 90)).toBe(90);
		expect(getRelativeBackgroundRotation('left', 180)).toBe(90);
		expect(normalizeBackgroundRotation(270)).toBe(-90);
	});

	it('aligns minimap modal artwork toward the center of each row', () => {
		expect(getMinimapVerticalObjectPosition(1, 3)).toBe('center');
		expect(getMinimapVerticalObjectPosition(2, 3)).toBe('center');
		expect(getMinimapVerticalObjectPosition(3, 3)).toBe('center');
	});

	it('aligns minimap modal artwork toward the center of each column', () => {
		expect(getMinimapHorizontalObjectPosition(1, 3)).toBe('center');
		expect(getMinimapHorizontalObjectPosition(2, 3)).toBe('center');
		expect(getMinimapHorizontalObjectPosition(3, 3)).toBe('center');
	});

	it('keeps quarter-turn commander minimaps compact', () => {
		expect(getCommanderMinimapHeightRem('right', 3)).toBe(18.5);
		expect(getCommanderMinimapHeightRem('left', 3.75)).toBe(22.625);
		expect(getCommanderMinimapHeightRem('up', 3)).toBe(30);
	});

	it('maps pointer halves back to the logical partner order', () => {
		expect(getSplitSideFromPointer(-20, 0, 0)).toBe('left');
		expect(getSplitSideFromPointer(0, -20, 90)).toBe('left');
		expect(getSplitSideFromPointer(0, 20, 90)).toBe('right');
		expect(getSplitSideFromPointer(20, 0, 180)).toBe('left');
	});
});
