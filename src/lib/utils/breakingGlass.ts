export type BreakingGlassMode = 'fade' | 'accumulate';
export type BreakingGlassPanelOrientation = 'up' | 'down' | 'left' | 'right';

export interface CrackImpact {
	id: string;
	xPct: number;
	yPct: number;
	rotationDeg: number;
	scale: number;
	variant: 0 | 1 | 2;
	createdAt: number;
	intensity: number;
	stage: number;
}

export interface CrackRay {
	angleDeg: number;
	distance: number;
	curve: number;
	branchAngleDeg: number;
	branchDistance: number;
}

export interface CrackSegment {
	startX: number;
	startY: number;
	controlX: number;
	controlY: number;
	endX: number;
	endY: number;
	depth: number;
}

export const getBreakingGlassStage = (cumulativeDamage: number): number => {
	if (!Number.isFinite(cumulativeDamage) || cumulativeDamage <= 0) return 1;
	return Math.max(1, Math.min(8, Math.ceil(cumulativeDamage)));
};

export const getBreakingGlassRayCount = (stage: number): number => {
	const counts = [0, 3, 5, 8, 11, 15, 20, 26, 34];
	return counts[Math.max(1, Math.min(8, Math.round(stage)))];
};

export const generateCrackRays = (stage: number, seed: number): CrackRay[] => {
	const normalizedStage = Math.max(1, Math.min(8, Math.round(stage)));
	const rayCount = getBreakingGlassRayCount(normalizedStage);
	const safeSeed = Number.isFinite(seed) ? Math.abs(Math.trunc(seed)) : 0;
	const rayDistanceScale = 0.22 + normalizedStage * 0.075;

	return Array.from({ length: rayCount }, (_, index) => {
		const base = safeSeed * 43 + normalizedStage * 211 + index * 29;
		const randomAngle = seededUnit(base + 1) * 360;
		const randomDistance = rayDistanceScale * (0.68 + seededUnit(base + 2) * 0.52);
		return {
			angleDeg: randomAngle,
			distance: randomDistance,
			curve: -18 + seededUnit(base + 3) * 36,
			branchAngleDeg:
				randomAngle + (seededUnit(base + 4) > 0.5 ? 1 : -1) * (22 + seededUnit(base + 5) * 38),
			branchDistance: randomDistance * (0.28 + seededUnit(base + 6) * 0.28)
		};
	});
};

export const BREAKING_GLASS_MAX_CRACKS = 7;

export const mapPanelImpactOrigin = (
	xPct: number,
	yPct: number,
	orientation: BreakingGlassPanelOrientation
): { xPct: number; yPct: number } => {
	if (orientation === 'down') {
		return {
			xPct: Math.max(2, Math.min(98, 100 - xPct)),
			yPct: Math.max(2, Math.min(98, 100 - yPct))
		};
	}
	return {
		xPct: Math.max(2, Math.min(98, xPct)),
		yPct: Math.max(2, Math.min(98, yPct))
	};
};

const seededUnit = (seed: number): number => {
	const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
	return value - Math.floor(value);
};

export const generateCrackImpact = (
	seed: number,
	sequence: number,
	createdAt: number = Date.now(),
	originXPct?: number,
	originYPct?: number,
	intensity: number = 0.18,
	stage: number = 1
): CrackImpact => {
	const safeSeed = Number.isFinite(seed) ? Math.abs(Math.trunc(seed)) : 0;
	const safeSequence = Number.isFinite(sequence) ? Math.abs(Math.trunc(sequence)) : 0;
	const base = safeSeed * 31 + safeSequence * 17;
	const normalizedIntensity = Math.max(0.18, Math.min(1, intensity));
	const normalizedStage = Math.max(1, Math.min(8, Math.round(stage)));
	const stageScales = [0, 0.28, 0.38, 0.52, 0.68, 0.84, 1.02, 1.22, 1.48];
	const xPct =
		originXPct !== undefined
			? Math.max(2, Math.min(98, originXPct))
			: 12 + seededUnit(base + 1) * 76;
	const yPct =
		originYPct !== undefined
			? Math.max(2, Math.min(98, originYPct))
			: 12 + seededUnit(base + 2) * 76;

	return {
		id: `${safeSeed}-${safeSequence}-${createdAt}`,
		xPct,
		yPct,
		rotationDeg: -180 + seededUnit(base + 3) * 360,
		scale: stageScales[normalizedStage] + seededUnit(base + 4) * 0.06,
		variant: Math.floor(seededUnit(base + 5) * 3) as 0 | 1 | 2,
		createdAt,
		intensity: normalizedIntensity,
		stage: normalizedStage
	};
};

export const shouldTriggerBreakingGlass = (
	delta: number,
	enabled: boolean,
	minDamage: number = 1,
	suppressed: boolean = false
): boolean => {
	if (!enabled || suppressed || !Number.isFinite(delta)) return false;
	const threshold = Number.isFinite(minDamage) ? Math.max(1, Math.round(minDamage)) : 1;
	return delta < 0 && Math.abs(delta) >= threshold;
};

export const evictOldestCracks = (
	cracks: readonly CrackImpact[],
	maxCracks: number = BREAKING_GLASS_MAX_CRACKS
): CrackImpact[] => {
	const cap = Math.max(1, Math.min(12, Math.trunc(maxCracks)));
	return [...cracks].sort((a, b) => a.createdAt - b.createdAt).slice(-cap);
};
