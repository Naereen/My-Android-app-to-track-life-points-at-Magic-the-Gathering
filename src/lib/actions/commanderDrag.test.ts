import { describe, expect, it } from 'vitest';
import {
	cancelCommanderDragState,
	idleCommanderDragState,
	moveCommanderDragState,
	resolveCommanderDrop,
	shouldIgnorePointer,
	getCommanderPopoverRotation,
	getCommanderArrowPath,
	getCommanderArrowControlPoint,
	shouldSuppressMinimapClick,
	normalizeCommanderTarget,
	startCommanderDragState,
	shouldVibrateCommanderTargetChange
} from './commanderDrag';

describe('commander drag state', () => {
	it('moves from idle to pending below the threshold and dragging above it', () => {
		const idle = idleCommanderDragState();
		expect(idle.phase).toBe('idle');

		const pending = startCommanderDragState(1, 10, 10);
		expect(pending.phase).toBe('pending');
		expect(pending.startX).toBe(10);
		expect(pending.startY).toBe(10);
		expect(moveCommanderDragState(pending, 15, 10, 2, 12).phase).toBe('pending');

		const dragging = moveCommanderDragState(pending, 25, 10, 2, 12);
		expect(dragging.phase).toBe('dragging');
		expect(dragging.targetId).toBe(2);
	});

	it('ignores same-player and outside-panel drops', () => {
		expect(resolveCommanderDrop(1, 1)).toBeNull();
		expect(resolveCommanderDrop(1, null)).toBeNull();
	});

	it('returns a valid opponent drop', () => {
		expect(resolveCommanderDrop(1, 3)).toEqual({ sourceId: 1, targetId: 3 });
	});

	it('pointer cancellation and Escape-style cancellation reset cleanly', () => {
		expect(cancelCommanderDragState()).toEqual(idleCommanderDragState());
	});

	it('ignores non-primary pointers and right mouse buttons', () => {
		expect(shouldIgnorePointer('touch', false, 0)).toBe(true);
		expect(shouldIgnorePointer('mouse', true, 2)).toBe(true);
		expect(shouldIgnorePointer('mouse', true, 0)).toBe(false);
		expect(shouldIgnorePointer('touch', true, 0)).toBe(false);
	});

	it('rotates the popover for reversed tabletop orientations', () => {
		expect(getCommanderPopoverRotation('up')).toBe(0);
		expect(getCommanderPopoverRotation('right')).toBe(90);
		expect(getCommanderPopoverRotation('down')).toBe(180);
		expect(getCommanderPopoverRotation('left')).toBe(-90);
	});

	it('creates a curved Commander arrow path', () => {
		const source = { x: 100, y: 100 };
		const end = { x: 300, y: 300 };
		const control = getCommanderArrowControlPoint(source, end, { x: 200, y: 200 });
		expect(control.x).toBe(200);
		expect(control.y).toBe(200);
		expect(getCommanderArrowPath(source, end)).toMatch(/^M 100\.0 100\.0 Q /);
	});

	it('suppresses a Minimap click after drag or long-press', () => {
		expect(shouldSuppressMinimapClick(1000, 500)).toBe(true);
		expect(shouldSuppressMinimapClick(1000, 1000)).toBe(false);
	});

	it('does not snap while the pointer remains on the source player', () => {
		expect(normalizeCommanderTarget(1, 1)).toBeNull();
		expect(normalizeCommanderTarget(1, 3)).toBe(3);
	});

	it('vibrates only when an opponent target is newly attracted', () => {
		expect(shouldVibrateCommanderTargetChange(null, 2)).toBe(true);
		expect(shouldVibrateCommanderTargetChange(2, 2)).toBe(false);
		expect(shouldVibrateCommanderTargetChange(2, null)).toBe(false);
		expect(shouldVibrateCommanderTargetChange(2, 3)).toBe(true);
	});
});
