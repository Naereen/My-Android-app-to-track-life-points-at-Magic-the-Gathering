import { vibrate } from '$lib/utils/haptics';

export type CommanderDragPhase = 'idle' | 'pending' | 'dragging';

export type CommanderDragState = {
	phase: CommanderDragPhase;
	sourceId: number | null;
	targetId: number | null;
	x: number;
	y: number;
	startX: number;
	startY: number;
};

export type CommanderDragCallbacks = {
	onDragStart?: (payload: { sourceId: number }) => void;
	onDragMove?: (payload: { sourceId: number; x: number; y: number }) => void;
	onTargetChange?: (payload: { sourceId: number; targetId: number | null }) => void;
	onDrop?: (payload: { sourceId: number; targetId: number }) => void;
	onCancel?: (payload: { sourceId: number }) => void;
};

export type CommanderDragOptions = CommanderDragCallbacks & {
	sourcePlayerId: number;
	threshold?: number;
	longPressMs?: number;
	enabled?: boolean;
};

export const idleCommanderDragState = (): CommanderDragState => ({
	phase: 'idle',
	sourceId: null,
	targetId: null,
	x: 0,
	y: 0,
	startX: 0,
	startY: 0
});

export const startCommanderDragState = (
	sourceId: number,
	x: number,
	y: number
): CommanderDragState => ({
	phase: 'pending',
	sourceId,
	targetId: null,
	x,
	y,
	startX: x,
	startY: y
});

export const moveCommanderDragState = (
	state: CommanderDragState,
	x: number,
	y: number,
	targetId: number | null,
	threshold: number
): CommanderDragState => {
	if (state.phase === 'idle' || state.sourceId === null) return idleCommanderDragState();
	const distance = Math.hypot(x - state.startX, y - state.startY);
	if (state.phase === 'pending' && distance < threshold) {
		return state;
	}
	return {
		...state,
		phase: 'dragging',
		targetId,
		x,
		y
	};
};

export const resolveCommanderDrop = (
	sourceId: number | null,
	targetId: number | null
): { sourceId: number; targetId: number } | null => {
	if (sourceId === null || targetId === null || sourceId === targetId) return null;
	return { sourceId, targetId };
};

export const normalizeCommanderTarget = (
	sourceId: number,
	targetId: number | null
): number | null => (targetId === sourceId ? null : targetId);

export const shouldVibrateCommanderTargetChange = (
	previousTargetId: number | null,
	nextTargetId: number | null
): boolean => nextTargetId !== null && previousTargetId !== nextTargetId;

export const cancelCommanderDragState = (): CommanderDragState => idleCommanderDragState();

export const shouldIgnorePointer = (
	pointerType: string,
	isPrimary: boolean,
	button: number
): boolean => {
	return isPrimary === false || (pointerType === 'mouse' && button !== 0);
};

export const shouldSuppressMinimapClick = (suppressUntil: number, now = Date.now()) =>
	now < suppressUntil;

export const getCommanderPopoverRotation = (orientation: string | null | undefined): number => {
	if (orientation === 'left') return -90;
	if (orientation === 'right') return 90;
	if (orientation === 'down') return 180;
	return 0;
};

export type CommanderArrowPoint = {
	x: number;
	y: number;
};

export const getCommanderArrowControlPoint = (
	source: CommanderArrowPoint,
	end: CommanderArrowPoint,
	screenCenter?: CommanderArrowPoint
): CommanderArrowPoint => {
	const dx = end.x - source.x;
	const dy = end.y - source.y;
	const distance = Math.hypot(dx, dy);
	if (distance < 1) return { x: source.x, y: source.y };

	const midpoint = { x: (source.x + end.x) / 2, y: (source.y + end.y) / 2 };
	const bend = Math.max(24, Math.min(72, distance * 0.18));
	const center =
		screenCenter ??
		(typeof window !== 'undefined'
			? { x: window.innerWidth / 2, y: window.innerHeight / 2 }
			: midpoint);
	const toCenterX = center.x - midpoint.x;
	const toCenterY = center.y - midpoint.y;
	const toCenterDistance = Math.hypot(toCenterX, toCenterY);

	if (toCenterDistance < 1) return midpoint;

	return {
		x: midpoint.x + (toCenterX / toCenterDistance) * bend,
		y: midpoint.y + (toCenterY / toCenterDistance) * bend
	};
};

export const getCommanderArrowPath = (
	source: CommanderArrowPoint,
	end: CommanderArrowPoint,
	screenCenter?: CommanderArrowPoint
): string => {
	const control = getCommanderArrowControlPoint(source, end, screenCenter);
	return `M ${source.x.toFixed(1)} ${source.y.toFixed(1)} Q ${control.x.toFixed(1)} ${control.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
};

export const findTargetPlayerIdFromElement = (element: Element | null): number | null => {
	const target = element?.closest('[data-player-id]');
	const rawId = target?.getAttribute('data-player-id');
	if (!rawId) return null;
	const playerId = Number(rawId);
	return Number.isFinite(playerId) ? playerId : null;
};

export const findTargetPlayerId = (x: number, y: number): number | null => {
	if (typeof document === 'undefined') return null;
	return findTargetPlayerIdFromElement(document.elementFromPoint(x, y));
};

export const COMMANDER_DRAG_STATE_EVENT = 'mtg-commander-drag-state';
export const COMMANDER_DRAG_DROP_EVENT = 'mtg-commander-damage-drop';

export default function commanderDrag(node: HTMLElement, options: CommanderDragOptions) {
	let currentOptions = options;
	let state = idleCommanderDragState();
	let pointerId: number | null = null;
	let startX = 0;
	let startY = 0;
	let longPressTimer: number | null = null;
	let suppressClickUntil = 0;

	const clearLongPressTimer = () => {
		if (longPressTimer !== null) {
			window.clearTimeout(longPressTimer);
			longPressTimer = null;
		}
	};

	const activateDragging = (x: number, y: number) => {
		if (state.phase !== 'pending') return;
		clearLongPressTimer();
		const targetId = normalizeCommanderTarget(state.sourceId as number, findTargetPlayerId(x, y));
		const previousTargetId = state.targetId;
		state = {
			...state,
			phase: 'dragging',
			targetId,
			x,
			y
		};
		suppressClickUntil = Date.now() + 500;
		if (shouldVibrateCommanderTargetChange(previousTargetId, targetId)) vibrate(40);
		publishState();
		currentOptions.onDragStart?.({ sourceId: state.sourceId as number });
		currentOptions.onTargetChange?.({
			sourceId: state.sourceId as number,
			targetId
		});
	};

	const publishState = () => {
		if (typeof window === 'undefined') return;
		window.dispatchEvent(
			new CustomEvent(COMMANDER_DRAG_STATE_EVENT, {
				detail: {
					active: state.phase === 'dragging',
					sourceId: state.sourceId,
					targetId: state.targetId,
					x: state.x,
					y: state.y,
					startX: state.startX,
					startY: state.startY
				}
			})
		);
	};

	const cancel = (notify = true) => {
		const sourceId = state.sourceId;
		clearLongPressTimer();
		if (pointerId !== null) {
			try {
				node.releasePointerCapture(pointerId);
			} catch {
				// Pointer capture can already be released by the browser.
			}
		}
		state = idleCommanderDragState();
		pointerId = null;
		publishState();
		if (notify && sourceId !== null) currentOptions.onCancel?.({ sourceId });
	};

	const onPointerDown = (event: PointerEvent) => {
		if (currentOptions.enabled === false) return;
		if (!event.isPrimary) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		pointerId = event.pointerId;
		startX = event.clientX;
		startY = event.clientY;
		state = startCommanderDragState(currentOptions.sourcePlayerId, startX, startY);
		try {
			node.setPointerCapture?.(event.pointerId);
		} catch {
			// Capture is optional in older Android WebViews.
		}
		clearLongPressTimer();
		const longPressMs = currentOptions.longPressMs ?? 260;
		longPressTimer = window.setTimeout(() => {
			activateDragging(startX, startY);
		}, longPressMs);
	};

	const onPointerMove = (event: PointerEvent) => {
		if (pointerId !== event.pointerId || state.phase === 'idle') return;
		event.stopPropagation();
		event.preventDefault();
		const threshold = currentOptions.threshold ?? 12;
		const previousPhase = state.phase;
		let previousTargetId = state.targetId;
		const targetId = normalizeCommanderTarget(
			state.sourceId as number,
			findTargetPlayerId(event.clientX, event.clientY)
		);
		state = moveCommanderDragState(state, event.clientX, event.clientY, targetId, threshold);

		if (previousPhase === 'pending' && state.phase === 'dragging') {
			clearLongPressTimer();
			suppressClickUntil = Date.now() + 500;
			if (shouldVibrateCommanderTargetChange(previousTargetId, state.targetId)) vibrate(40);
			previousTargetId = state.targetId;
			publishState();
			currentOptions.onDragStart?.({ sourceId: state.sourceId as number });
		}
		if (state.phase !== 'dragging') return;

		if (shouldVibrateCommanderTargetChange(previousTargetId, state.targetId)) vibrate(40);
		publishState();
		currentOptions.onDragMove?.({
			sourceId: state.sourceId as number,
			x: state.x,
			y: state.y
		});
		currentOptions.onTargetChange?.({
			sourceId: state.sourceId as number,
			targetId: state.targetId
		});
	};

	const onPointerUp = (event: PointerEvent) => {
		if (pointerId !== event.pointerId) return;
		const threshold = currentOptions.threshold ?? 12;
		const distance = Math.hypot(event.clientX - startX, event.clientY - startY);
		if (state.phase === 'pending' && distance < threshold) {
			cancel(false);
			return;
		}

		if (state.phase === 'dragging') {
			suppressClickUntil = Date.now() + 500;
			event.preventDefault();
			event.stopPropagation();
		}

		const targetId = normalizeCommanderTarget(
			state.sourceId as number,
			findTargetPlayerId(event.clientX, event.clientY)
		);
		if (state.phase === 'dragging') {
			const previousTargetId = state.targetId;
			if (shouldVibrateCommanderTargetChange(previousTargetId, targetId)) vibrate(40);
		}
		const drop = resolveCommanderDrop(state.sourceId, targetId);
		if (drop) {
			state = {
				...state,
				phase: 'dragging',
				targetId: drop.targetId,
				x: event.clientX,
				y: event.clientY
			};
			publishState();
			currentOptions.onDrop?.(drop);
			if (typeof window !== 'undefined') {
				window.dispatchEvent(new CustomEvent(COMMANDER_DRAG_DROP_EVENT, { detail: drop }));
			}
		} else {
			cancel(true);
			return;
		}
		cancel(false);
	};

	const onPointerCancel = (event: PointerEvent) => {
		if (pointerId === event.pointerId) {
			event.stopPropagation();
			cancel(true);
		}
	};

	const onLostPointerCapture = (event: PointerEvent) => {
		if (pointerId === event.pointerId && state.phase !== 'idle') cancel(true);
	};

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === 'Escape' && state.phase !== 'idle') cancel(true);
	};

	const onClickCapture = (event: MouseEvent) => {
		if (shouldSuppressMinimapClick(suppressClickUntil)) {
			event.preventDefault();
			event.stopPropagation();
			suppressClickUntil = 0;
		}
	};

	node.addEventListener('pointerdown', onPointerDown);
	node.addEventListener('pointermove', onPointerMove);
	node.addEventListener('pointerup', onPointerUp);
	node.addEventListener('pointercancel', onPointerCancel);
	node.addEventListener('lostpointercapture', onLostPointerCapture);
	node.addEventListener('click', onClickCapture, true);
	window.addEventListener('keydown', onKeyDown);

	return {
		update(nextOptions: CommanderDragOptions) {
			currentOptions = nextOptions;
			if (nextOptions.enabled === false && state.phase !== 'idle') cancel(false);
		},
		destroy() {
			cancel(false);
			node.removeEventListener('pointerdown', onPointerDown);
			node.removeEventListener('pointermove', onPointerMove);
			node.removeEventListener('pointerup', onPointerUp);
			node.removeEventListener('pointercancel', onPointerCancel);
			node.removeEventListener('lostpointercapture', onLostPointerCapture);
			node.removeEventListener('click', onClickCapture, true);
			window.removeEventListener('keydown', onKeyDown);
		}
	};
}
