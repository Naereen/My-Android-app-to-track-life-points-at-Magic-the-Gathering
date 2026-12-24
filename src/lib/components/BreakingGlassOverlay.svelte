<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		evictOldestCracks,
		generateCrackImpact,
		generateCrackRays,
		getBreakingGlassStage,
		shouldTriggerBreakingGlass,
		type BreakingGlassMode,
		type CrackImpact
	} from '$lib/utils/breakingGlass';

	export let playerId: number;
	export let lifeTotal: number;
	export let resetToken: number = 0;
	export let enabled: boolean = false;
	export let mode: BreakingGlassMode = 'fade';
	export let minDamage: number = 1;
	export let originXPct: number | null = null;
	export let originYPct: number | null = null;
	export let cumulativeDamage: number = 0;

	let cracks: CrackImpact[] = [];
	let previousLife: number = lifeTotal;
	let previousResetToken: number = resetToken;
	let previousCumulativeDamage: number = cumulativeDamage;
	let initialized = false;
	let sequence = 0;
	const fadeTimers = new Map<string, ReturnType<typeof setTimeout>>();

	const clearCracks = () => {
		for (const timer of fadeTimers.values()) clearTimeout(timer);
		fadeTimers.clear();
		cracks = [];
		sequence = 0;
	};

	const addImpact = () => {
		const stage = getBreakingGlassStage(cumulativeDamage);
		const intensity = Math.max(0.18, Math.min(1, 0.18 + (stage - 1) / 7));
		const now = Date.now();
		const impact = generateCrackImpact(
			playerId,
			++sequence,
			now,
			originXPct ?? undefined,
			originYPct ?? undefined,
			intensity,
			stage
		);
		cracks = evictOldestCracks([...cracks, impact]);

		if (mode === 'fade') {
			const timer = setTimeout(() => {
				cracks = cracks.filter((crack) => crack.id !== impact.id);
				fadeTimers.delete(impact.id);
			}, 1450);
			fadeTimers.set(impact.id, timer);
		}
	};

	const polarPoint = (angleDeg: number, distance: number) => {
		const radians = (angleDeg * Math.PI) / 180;
		return {
			x: 110 + Math.cos(radians) * distance * 105,
			y: 110 + Math.sin(radians) * distance * 105
		};
	};

	const rayPath = (angleDeg: number, distance: number, curve: number) => {
		const end = polarPoint(angleDeg, distance);
		const control = polarPoint(angleDeg + curve / 12, distance * 0.62);
		return `M110 110 Q${control.x.toFixed(1)} ${control.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
	};

	$: {
		if (cumulativeDamage === 0 && previousCumulativeDamage > 0) {
			clearCracks();
		}
		if (!initialized) {
			previousLife = lifeTotal;
			initialized = true;
		} else if (resetToken !== previousResetToken) {
			clearCracks();
			previousLife = lifeTotal;
		} else if (lifeTotal !== previousLife) {
			const delta = lifeTotal - previousLife;
			if (shouldTriggerBreakingGlass(delta, enabled, minDamage, false)) {
				addImpact();
			}
			previousLife = lifeTotal;
		}
		previousResetToken = resetToken;
		previousCumulativeDamage = cumulativeDamage;
	}

	onDestroy(clearCracks);
</script>

{#if enabled && cracks.length > 0}
	<div class="breaking-glass-overlay" class:accumulate={mode === 'accumulate'} aria-hidden="true">
		{#each cracks as crack (crack.id)}
			<svg
				class="crack-impact"
				class:crack-variant-1={crack.variant === 1}
				class:crack-variant-2={crack.variant === 2}
				viewBox="0 0 220 220"
				style:left={`${crack.xPct}%`}
				style:top={`${crack.yPct}%`}
				style:--crack-intensity={crack.intensity}
				style:transform={`translate(-50%, -50%) rotate(${crack.rotationDeg}deg) scale(${crack.scale})`}
			>
				{#if crack.stage >= 3}
					<circle
						class="crack-ring"
						cx="110"
						cy="110"
						r={18 + crack.stage * 7}
						fill="none"
						stroke="rgba(255,255,255,0.82)"
						stroke-width="1.25"
						vector-effect="non-scaling-stroke"
					/>
				{/if}
				{#if crack.stage >= 5}
					<circle
						class="crack-ring crack-ring-secondary"
						cx="110"
						cy="110"
						r={10 + crack.stage * 11}
						fill="none"
						stroke="rgba(20,22,28,0.68)"
						stroke-width="2.5"
						vector-effect="non-scaling-stroke"
					/>
				{/if}
				{#each generateCrackRays(crack.stage, playerId * 1000 + crack.createdAt) as ray}
					<path
						class="crack-shadow"
						d={rayPath(ray.angleDeg, ray.distance, ray.curve)}
						style:stroke-width={`${2.2 + crack.stage * 0.22}px`}
						fill="none"
						stroke="rgba(10,12,18,0.82)"
						stroke-linecap="round"
						stroke-linejoin="round"
						vector-effect="non-scaling-stroke"
					/>
					<path
						class="crack-highlight"
						d={rayPath(ray.angleDeg, ray.distance, ray.curve)}
						style:stroke-width={`${0.8 + crack.stage * 0.07}px`}
						fill="none"
						stroke="rgba(255,255,255,0.96)"
						stroke-linecap="round"
						stroke-linejoin="round"
						vector-effect="non-scaling-stroke"
					/>
					{#if crack.stage >= 3}
						<path
							class="crack-shadow"
							d={`M${polarPoint(ray.angleDeg, ray.distance * 0.42).x.toFixed(1)} ${polarPoint(ray.angleDeg, ray.distance * 0.42).y.toFixed(1)} L${polarPoint(ray.branchAngleDeg, ray.branchDistance).x.toFixed(1)} ${polarPoint(ray.branchAngleDeg, ray.branchDistance).y.toFixed(1)}`}
							style:stroke-width={`${1.8 + crack.stage * 0.16}px`}
							fill="none"
							stroke="rgba(10,12,18,0.82)"
							stroke-linecap="round"
							vector-effect="non-scaling-stroke"
						/>
						<path
							class="crack-highlight"
							d={`M${polarPoint(ray.angleDeg, ray.distance * 0.42).x.toFixed(1)} ${polarPoint(ray.angleDeg, ray.distance * 0.42).y.toFixed(1)} L${polarPoint(ray.branchAngleDeg, ray.branchDistance).x.toFixed(1)} ${polarPoint(ray.branchAngleDeg, ray.branchDistance).y.toFixed(1)}`}
							style:stroke-width={`${0.65 + crack.stage * 0.06}px`}
							fill="none"
							stroke="rgba(255,255,255,0.96)"
							stroke-linecap="round"
							vector-effect="non-scaling-stroke"
						/>
					{/if}
				{/each}
				<path class="crack-core" d="M104 110 L116 110 M110 104 L110 116" />
				<circle class="impact-core" cx="110" cy="110" r="3" />
				{#if crack.stage >= 7}
					<path
						class="missing-shard"
						d={crack.variant === 0
							? 'M126 78 L162 48 L171 96 Z'
							: crack.variant === 1
								? 'M78 126 L48 162 L96 171 Z'
								: 'M142 138 L178 168 L155 194 Z'}
						fill="rgba(18,22,28,0.48)"
						stroke="rgba(255,255,255,0.72)"
						stroke-width="1"
						vector-effect="non-scaling-stroke"
					/>
				{/if}
				{#if crack.stage >= 8}
					<path
						class="missing-shard missing-shard-large"
						d="M25 42 L82 18 L76 82 Z M158 128 L204 105 L194 171 Z"
						fill="rgba(8,10,14,0.82)"
						stroke="rgba(255,255,255,0.58)"
						stroke-width="1.25"
						vector-effect="non-scaling-stroke"
					/>
				{/if}
			</svg>
		{/each}
	</div>
{/if}

<style>
	.breaking-glass-overlay {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		z-index: 10;
		pointer-events: none;
		overflow: hidden;
		border-radius: inherit;
		isolation: isolate;
		contain: paint;
	}

	.crack-impact {
		position: absolute;
		width: 220px;
		height: 220px;
		overflow: visible;
		transform-origin: center;
		mix-blend-mode: screen;
		animation: glass-impact-in 220ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
	}

	.breaking-glass-overlay:not(.accumulate) .crack-impact {
		animation:
			glass-impact-in 220ms cubic-bezier(0.2, 0.75, 0.25, 1) both,
			glass-impact-fade 1450ms 220ms ease-out both;
	}

	.crack-ring {
		fill: none;
		stroke: rgba(255, 255, 255, 0.82);
		stroke-width: 1.25;
		vector-effect: non-scaling-stroke;
		filter: drop-shadow(0 0 2px rgba(255, 255, 255, 0.72));
	}

	.crack-ring-secondary {
		stroke: rgba(20, 22, 28, 0.68);
		stroke-width: 2.5;
	}

	.crack-core,
	.impact-core {
		fill: none;
		stroke: rgba(255, 255, 255, 0.96);
		stroke-width: 1.25;
		stroke-linecap: round;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
		filter: drop-shadow(0 0 2px rgba(255, 255, 255, 0.95));
	}

	.crack-core,
	.impact-core {
		stroke: #fff8ba;
		stroke-width: 2;
		fill: #fff8ba;
	}

	.missing-shard {
		fill: rgba(18, 22, 28, 0.48);
		stroke: rgba(255, 255, 255, 0.72);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}

	.missing-shard-large {
		fill: rgba(8, 10, 14, 0.82);
		stroke: rgba(255, 255, 255, 0.58);
		stroke-width: 1.25;
	}

	.crack-variant-1 {
		filter: brightness(1.08);
	}

	.crack-variant-2 {
		filter: contrast(1.12);
	}

	@keyframes glass-impact-in {
		0% {
			opacity: 0;
			filter: brightness(2);
		}
		45% {
			opacity: 1;
			filter: brightness(1.8);
		}
		100% {
			opacity: 1;
			filter: brightness(1);
		}
	}

	@keyframes glass-impact-fade {
		0%,
		72% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.crack-impact,
		.breaking-glass-overlay:not(.accumulate) .crack-impact {
			animation: none;
		}
		.missing-shard {
			display: none;
		}
	}
</style>
