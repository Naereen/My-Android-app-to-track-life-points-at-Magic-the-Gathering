import type { TutorialPlacement, TutorialStep } from '$lib/data/tutorialSteps';

export interface TutorialStorageState {
	tutorialCompleted: boolean;
	tutorialVersion: number;
}

export type TutorialTargetRect = Pick<
	DOMRect,
	'left' | 'top' | 'right' | 'bottom' | 'width' | 'height'
>;
export type TutorialViewport = { width: number; height: number };
export interface TutorialTooltipPosition {
	left: number;
	top: number;
}

export const TUTORIAL_COMPLETED_KEY = 'tutorialCompleted';
export const TUTORIAL_VERSION_KEY = 'tutorialVersion';

export const resolveActiveTutorialSteps = (
	steps: readonly TutorialStep[],
	isTargetVisible: (selector: string) => boolean
): TutorialStep[] =>
	steps.filter((step) => {
		if (!step.optional || step.targetSelector === null) return true;
		return isTargetVisible(step.targetSelector);
	});

export const shouldAutoStartTutorial = (
	state: TutorialStorageState,
	options: { hasRestoredGame: boolean; currentVersion: number }
): boolean => {
	if (options.hasRestoredGame) return false;
	if (!state.tutorialCompleted) return true;
	return state.tutorialVersion !== options.currentVersion;
};

export const computeTooltipPosition = (
	targetRect: TutorialTargetRect | null,
	viewport: TutorialViewport,
	placement: TutorialPlacement,
	tooltipWidth = 320,
	tooltipHeight = 180
): TutorialTooltipPosition => {
	const margin = 12;
	let left = (viewport.width - tooltipWidth) / 2;
	let top = (viewport.height - tooltipHeight) / 2;

	if (!targetRect) return clampTooltipPosition(left, top, viewport, tooltipWidth, tooltipHeight);

	const centerX = targetRect.left + targetRect.width / 2;
	const centerY = targetRect.top + targetRect.height / 2;

	if (placement === 'top') {
		left = centerX - tooltipWidth / 2;
		top = targetRect.top - tooltipHeight - margin;
	} else if (placement === 'bottom') {
		left = centerX - tooltipWidth / 2;
		top = targetRect.bottom + margin;
	} else if (placement === 'left') {
		left = targetRect.left - tooltipWidth - margin;
		top = centerY - tooltipHeight / 2;
	} else if (placement === 'right') {
		left = targetRect.right + margin;
		top = centerY - tooltipHeight / 2;
	}

	return clampTooltipPosition(left, top, viewport, tooltipWidth, tooltipHeight);
};

const clampTooltipPosition = (
	left: number,
	top: number,
	viewport: TutorialViewport,
	width: number,
	height: number
): TutorialTooltipPosition => ({
	left: Math.max(12, Math.min(viewport.width - width - 12, left)),
	top: Math.max(12, Math.min(viewport.height - height - 12, top))
});

const parseBoolean = (raw: string | null): boolean => {
	if (raw === null) return false;
	try {
		const parsed: unknown = JSON.parse(raw);
		return typeof parsed === 'boolean' ? parsed : raw === 'true';
	} catch {
		return raw === 'true';
	}
};

const parseVersion = (raw: string | null): number => {
	if (raw === null) return 0;
	try {
		const parsed: unknown = JSON.parse(raw);
		if (typeof parsed === 'number' && Number.isFinite(parsed)) return parsed;
		if (typeof parsed === 'string' && parsed.trim()) {
			const legacy = Number(parsed);
			return Number.isFinite(legacy) ? legacy : 0;
		}
	} catch {
		const legacy = Number(raw);
		if (Number.isFinite(legacy)) return legacy;
	}
	return 0;
};

export const loadTutorialState = (storage?: Pick<Storage, 'getItem'>): TutorialStorageState => {
	let source: Pick<Storage, 'getItem'> | null = storage ?? null;
	if (!source && typeof localStorage !== 'undefined') source = localStorage;
	if (!source) return { tutorialCompleted: false, tutorialVersion: 0 };

	try {
		return {
			tutorialCompleted: parseBoolean(source.getItem(TUTORIAL_COMPLETED_KEY)),
			tutorialVersion: parseVersion(source.getItem(TUTORIAL_VERSION_KEY))
		};
	} catch {
		return { tutorialCompleted: false, tutorialVersion: 0 };
	}
};

export const saveTutorialCompleted = (
	completed: boolean,
	version: number,
	storage?: Pick<Storage, 'setItem'>
): void => {
	let source: Pick<Storage, 'setItem'> | null = storage ?? null;
	if (!source && typeof localStorage !== 'undefined') source = localStorage;
	if (!source) return;

	try {
		source.setItem(TUTORIAL_COMPLETED_KEY, JSON.stringify(completed));
		source.setItem(TUTORIAL_VERSION_KEY, JSON.stringify(version));
	} catch {
		// Storage is optional: tutorial state must never block gameplay.
	}
};
