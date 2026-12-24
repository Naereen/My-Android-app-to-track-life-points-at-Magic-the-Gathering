<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		evictOldestCracks,
		generateCrackImpact,
		generateFractalCracks,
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

		if (mode === 'fade') {
			for (const timer of fadeTimers.values()) clearTimeout(timer);
			fadeTimers.clear();
			cracks = [impact];
			const timer = setTimeout(() => {
				cracks = cracks.filter((crack) => crack.id !== impact.id);
				fadeTimers.delete(impact.id);
			}, 1450);
			fadeTimers.set(impact.id, timer);
		} else {
			const last = cracks[cracks.length - 1];
			const isSameImpact =
				last &&
				Math.abs(last.xPct - impact.xPct) <= 8 &&
				Math.abs(last.yPct - impact.yPct) <= 8 &&
				impact.stage >= last.stage;
			cracks = isSameImpact
				? [...cracks.slice(0, -1), impact]
				: evictOldestCracks([...cracks, impact]);
		}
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
				<circle class="impact-flash" cx="110" cy="110" r={5 + crack.stage * 0.35} />
				<circle class="impact-shockwave" cx="110" cy="110" r="12" />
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
				{#each generateFractalCracks(crack.stage, playerId * 1000 + crack.createdAt) as segment, index}
					<path
						class="crack-shadow crack-segment-shadow"
						d={`M${segment.startX.toFixed(1)} ${segment.startY.toFixed(1)} Q${segment.controlX.toFixed(1)} ${segment.controlY.toFixed(1)} ${segment.endX.toFixed(1)} ${segment.endY.toFixed(1)}`}
						style:stroke-width={`${1.35 + segment.depth * 0.18 + crack.stage * 0.12}px`}
						style:animation-delay={`${Math.min(index * 12, 320)}ms`}
						pathLength="100"
						stroke-dasharray="100"
						stroke-dashoffset="100"
						fill="none"
						stroke="rgba(10,12,18,0.82)"
						stroke-linecap="round"
						stroke-linejoin="round"
						vector-effect="non-scaling-stroke"
					/>
					<path
						class="crack-highlight crack-segment-highlight"
						d={`M${segment.startX.toFixed(1)} ${segment.startY.toFixed(1)} Q${segment.controlX.toFixed(1)} ${segment.controlY.toFixed(1)} ${segment.endX.toFixed(1)} ${segment.endY.toFixed(1)}`}
						style:stroke-width={`${0.45 + crack.stage * 0.05}px`}
						style:animation-delay={`${Math.min(index * 12, 320)}ms`}
						pathLength="100"
						stroke-dasharray="100"
						stroke-dashoffset="100"
						fill="none"
						stroke="rgba(255,255,255,0.96)"
						stroke-linecap="round"
						stroke-linejoin="round"
						vector-effect="non-scaling-stroke"
					/>
				{/each}
				<path class="crack-core" d="M104 110 L116 110 M110 104 L110 116" />
				<circle class="impact-core" cx="110" cy="110" r="3" />
				{#if crack.stage >= 7}
					<path
						class="missing-shard missing-shard-animated"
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
						class="missing-shard missing-shard-large missing-shard-animated"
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
		mix-blend-mode: normal;
		animation: glass-impact-in 220ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
	}

	.breaking-glass-overlay:not(.accumulate) .crack-impact {
		animation:
			glass-impact-in 220ms cubic-bezier(0.2, 0.75, 0.25, 1) both,
			glass-impact-fade 1450ms 220ms ease-out both;
	}

	.impact-flash {
		fill: rgba(255, 255, 255, 0.96);
		stroke: rgba(255, 248, 186, 0.98);
		stroke-width: 2;
		vector-effect: non-scaling-stroke;
		filter: drop-shadow(0 0 8px rgba(255, 248, 186, 1));
		transform-box: fill-box;
		transform-origin: center;
		animation: impact-flash 260ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
	}

	.impact-shockwave {
		fill: none;
		stroke: rgba(255, 255, 255, 0.9);
		stroke-width: 1.5;
		vector-effect: non-scaling-stroke;
		transform-box: fill-box;
		transform-origin: center;
		animation: impact-shockwave 480ms cubic-bezier(0.16, 0.78, 0.25, 1) both;
	}

	:global(.crack-segment-shadow),
	:global(.crack-segment-highlight) {
		stroke-dasharray: 100;
		stroke-dashoffset: 100;
		animation: crack-draw 330ms cubic-bezier(0.16, 0.75, 0.25, 1) both;
	}

	:global(.crack-segment-highlight) {
		animation-duration: 290ms;
	}

	:global(.missing-shard-animated) {
		transform-box: fill-box;
		transform-origin: center;
		animation: shard-peel 680ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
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

	@keyframes impact-flash {
		0% {
			opacity: 0;
			transform: scale(0.15);
		}
		18% {
			opacity: 1;
			transform: scale(1.8);
		}
		100% {
			opacity: 0;
			transform: scale(3.8);
		}
	}

	@keyframes impact-shockwave {
		0% {
			opacity: 0.95;
			transform: scale(0.35);
		}
		100% {
			opacity: 0;
			transform: scale(6.8);
		}
	}

	@keyframes crack-draw {
		0% {
			opacity: 0.15;
			stroke-dashoffset: 100;
		}
		100% {
			opacity: 1;
			stroke-dashoffset: 0;
		}
	}

	@keyframes shard-peel {
		0% {
			opacity: 0;
			transform: translate(0, 0) scale(0.72) rotate(0deg);
		}
		35% {
			opacity: 1;
		}
		100% {
			opacity: 0.92;
			transform: translate(7px, -5px) scale(1.04) rotate(4deg);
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
		.impact-flash,
		.impact-shockwave,
		:global(.crack-segment-shadow),
		:global(.crack-segment-highlight),
		:global(.missing-shard-animated) {
			animation: none;
		}
		:global(.crack-segment-shadow),
		:global(.crack-segment-highlight) {
			stroke-dashoffset: 0;
		}
		.missing-shard {
			display: none;
		}
	}
</style>
