export type HorizontalSwipeDirection = 'left' | 'right';
export type VerticalSwipeDirection = 'up' | 'down';

export type SwipeDetail = {
	direction: HorizontalSwipeDirection | VerticalSwipeDirection;
	deltaX: number;
	deltaY: number;
	elapsedMs: number;
};

export type SwipeActionOptions = {
	onSwipe: (detail: SwipeDetail) => void;
	threshold?: number;
	dominanceRatio?: number;
	flickVelocity?: number;
};

export type SwipePoint = {
	x: number;
	y: number;
	time: number;
};

export const PLAYER_DATA_PANELS = ['background', 'status_effects', 'commander'] as const;

export type PlayerDataPanel = (typeof PLAYER_DATA_PANELS)[number];

export const shouldIgnoreSwipeTarget = (target: EventTarget | null): boolean => {
	if (!target || typeof target !== 'object') return false;

	const element = target as Element;
	const tagName = 'tagName' in element ? String(element.tagName).toLowerCase() : '';
	if (
		tagName === 'input' ||
		tagName === 'textarea' ||
		tagName === 'select' ||
		tagName === 'button' ||
		tagName === 'option'
	) {
		return true;
	}

	if (
		typeof element.matches === 'function' &&
		element.matches('[data-no-swipe], [type="range"], [contenteditable="true"], [role="slider"]')
	) {
		return true;
	}

	if (typeof element.closest === 'function') {
		const excluded = element.closest(
			'[data-no-swipe], input, textarea, select, button, option, [type="range"], [contenteditable="true"], [role="slider"]'
		);
		if (excluded) return true;
	}

	let current: Element | null = element;
	while (current) {
		if (typeof current.matches === 'function' && current.matches('[data-no-swipe]')) return true;
		if (typeof getComputedStyle !== 'undefined') {
			const style = getComputedStyle(current);
			if (
				(style.overflowX === 'auto' || style.overflowX === 'scroll') &&
				current.scrollWidth > current.clientWidth
			) {
				return true;
			}
		}
		current = typeof current.parentElement === 'object' ? current.parentElement : null;
	}

	return false;
};

export const resolveSwipeDirection = (
	start: SwipePoint,
	end: SwipePoint,
	threshold = 50,
	dominanceRatio = 1.25,
	flickVelocity = 0.35
): HorizontalSwipeDirection | VerticalSwipeDirection | null => {
	const deltaX = end.x - start.x;
	const deltaY = end.y - start.y;
	const elapsedMs = Math.max(1, end.time - start.time);
	const absoluteX = Math.abs(deltaX);
	const absoluteY = Math.abs(deltaY);

	if (absoluteX < absoluteY * dominanceRatio) return null;
	const velocity = absoluteX / elapsedMs;
	if (absoluteX < threshold && velocity < flickVelocity) return null;
	if (absoluteY < threshold && velocity < flickVelocity) return null;

	if (absoluteX > absoluteY) {
		return deltaX < 0 ? 'left' : 'right';
	} else {
		return deltaY < 0 ? 'down' : 'up';
	}
};

export const clampPanelIndex = (index: number, panelCount: number): number => {
	if (panelCount <= 0) return 0;
	return Math.max(0, Math.min(panelCount - 1, index));
};

export const getNextPanelIndex = (
	currentIndex: number,
	panelCount: number,
	direction: HorizontalSwipeDirection | VerticalSwipeDirection
): number => {
	const change = (direction === 'left' || direction === 'down') ? 1 : -1;
	return clampPanelIndex(currentIndex + change, panelCount);
};

export function swipe(node: HTMLElement, initialOptions: SwipeActionOptions) {
	let options = initialOptions;
	let start: SwipePoint | null = null;
	let pointerId: number | null = null;
	let touchIdentifier: number | null = null;
	const pointerEventsSupported =
		typeof window !== 'undefined' && typeof window.PointerEvent !== 'undefined';

	const onPointerDown = (event: PointerEvent) => {
		if (!event.isPrimary || shouldIgnoreSwipeTarget(event.target)) return;
		pointerId = event.pointerId;
		start = { x: event.clientX, y: event.clientY, time: event.timeStamp };
	};

	const onPointerMove = () => {};

	const onPointerUp = (event: PointerEvent) => {
		if (pointerId !== event.pointerId || !start) return;
		const end = { x: event.clientX, y: event.clientY, time: event.timeStamp };
		const startPoint = start;
		start = null;
		pointerId = null;
		const direction = resolveSwipeDirection(
			startPoint,
			end,
			options.threshold,
			options.dominanceRatio,
			options.flickVelocity
		);
		if (direction) {
			options.onSwipe({
				direction,
				deltaX: end.x - startPoint.x,
				deltaY: end.y - startPoint.y,
				elapsedMs: Math.max(1, end.time - startPoint.time)
			});
		}
	};

	const onPointerCancel = () => {
		start = null;
		pointerId = null;
	};

	const onTouchStart = (event: TouchEvent) => {
		if (pointerEventsSupported || event.touches.length !== 1) return;
		const touch = event.touches[0];
		if (shouldIgnoreSwipeTarget(event.target)) return;
		touchIdentifier = touch.identifier;
		start = { x: touch.clientX, y: touch.clientY, time: event.timeStamp };
	};

	const onTouchEnd = (event: TouchEvent) => {
		if (pointerEventsSupported || !start || touchIdentifier === null) return;
		const touch = Array.from(event.changedTouches).find(
			(item) => item.identifier === touchIdentifier
		);
		if (!touch) return;
		const end = { x: touch.clientX, y: touch.clientY, time: event.timeStamp };
		const startPoint = start;
		start = null;
		touchIdentifier = null;
		const direction = resolveSwipeDirection(
			startPoint,
			end,
			options.threshold,
			options.dominanceRatio,
			options.flickVelocity
		);
		if (direction) {
			event.preventDefault();
			options.onSwipe({
				direction,
				deltaX: end.x - startPoint.x,
				deltaY: end.y - startPoint.y,
				elapsedMs: Math.max(1, end.time - startPoint.time)
			});
		}
	};

	const onTouchCancel = () => {
		start = null;
		touchIdentifier = null;
	};

	node.addEventListener('pointerdown', onPointerDown, { passive: true });
	node.addEventListener('pointermove', onPointerMove, { passive: true });
	node.addEventListener('pointerup', onPointerUp, { passive: true });
	node.addEventListener('pointercancel', onPointerCancel, { passive: true });
	node.addEventListener('touchstart', onTouchStart, { passive: true });
	node.addEventListener('touchend', onTouchEnd, { passive: false });
	node.addEventListener('touchcancel', onTouchCancel, { passive: true });

	return {
		update(nextOptions: SwipeActionOptions) {
			options = nextOptions;
		},
		destroy() {
			node.removeEventListener('pointerdown', onPointerDown);
			node.removeEventListener('pointermove', onPointerMove);
			node.removeEventListener('pointerup', onPointerUp);
			node.removeEventListener('pointercancel', onPointerCancel);
			node.removeEventListener('touchstart', onTouchStart);
			node.removeEventListener('touchend', onTouchEnd);
			node.removeEventListener('touchcancel', onTouchCancel);
		}
	};
}
