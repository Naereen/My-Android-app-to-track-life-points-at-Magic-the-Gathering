<script lang="ts">
	import { getPoisonBubbleCount } from '$lib/store/appSettings';
	import { getBackgroundCanvasSize } from './playerBackground';

	export let rotation = 0;
	export let poison: number;
	export let startingLifeTotal: number;

	let containerWidth = 0;
	let containerHeight = 0;
	$: canvasSize = getBackgroundCanvasSize(containerWidth, containerHeight, rotation);
	$: bubbleCount = getPoisonBubbleCount(poison, startingLifeTotal);

	const bubbles = [
		{ left: 8, size: 13 },
		{ left: 17, size: 7 },
		{ left: 26, size: 18 },
		{ left: 35, size: 10 },
		{ left: 44, size: 15 },
		{ left: 53, size: 8 },
		{ left: 62, size: 20 },
		{ left: 71, size: 11 },
		{ left: 80, size: 16 },
		{ left: 89, size: 9 },
		{ left: 94, size: 12 },
		{ left: 5, size: 6 }
	];
</script>

<div
	class="bubbling-poison"
	bind:clientWidth={containerWidth}
	bind:clientHeight={containerHeight}
	aria-hidden="true"
>
	<div
		class="bubbling-poison__canvas"
		style:width={canvasSize.width > 0 ? `${canvasSize.width}px` : '100%'}
		style:height={canvasSize.height > 0 ? `${canvasSize.height}px` : '100%'}
		style:transform={`translate(-50%, -50%) rotate(${rotation}deg)`}
	>
		<div class="poison-surface">
			<span class="poison-ripple poison-ripple--one"></span>
			<span class="poison-ripple poison-ripple--two"></span>
		</div>
		{#each bubbles.slice(0, bubbleCount) as bubble (bubble.left)}
			<span
				class="poison-bubble"
				style:left={`${bubble.left}%`}
				style:width={`${bubble.size}px`}
				style:height={`${bubble.size}px`}
			>
				<span class="poison-bubble__shine"></span>
			</span>
		{/each}
	</div>
</div>

<style>
	.bubbling-poison {
		position: absolute;
		inset: 0;
		z-index: 12;
		overflow: hidden;
		border-radius: inherit;
		pointer-events: none;
	}

	.bubbling-poison__canvas {
		position: absolute;
		top: 50%;
		left: 50%;
		transform-origin: center;
	}

	.poison-surface {
		position: absolute;
		left: -5%;
		bottom: -4%;
		width: 110%;
		height: 17%;
		border-radius: 50% 50% 42% 42%;
		background: radial-gradient(circle at 20% 28%, rgba(211, 255, 102, 0.95) 0 2px, transparent 3px),
			radial-gradient(circle at 68% 38%, rgba(174, 255, 66, 0.9) 0 3px, transparent 4px),
			linear-gradient(180deg, rgba(183, 236, 65, 0.92), rgba(99, 174, 43, 0.82));
		box-shadow:
			0 -7px 14px rgba(172, 229, 71, 0.35),
			inset 0 6px 9px rgba(222, 255, 128, 0.35);
		opacity: 0.78;
		animation: poison-surface-breathe 2.4s ease-in-out infinite alternate;
	}

	.poison-ripple {
		position: absolute;
		border: 2px solid rgba(220, 255, 132, 0.72);
		border-radius: 50%;
		animation: poison-ripple-expand 2.2s ease-out infinite;
	}

	.poison-ripple--one {
		left: 20%;
		bottom: 18%;
		width: 20%;
		height: 28%;
	}

	.poison-ripple--two {
		right: 18%;
		bottom: 12%;
		width: 24%;
		height: 34%;
		animation-delay: -1.1s;
	}

	.poison-bubble {
		position: absolute;
		bottom: 8%;
		display: block;
		border: 1px solid rgba(213, 255, 111, 0.9);
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, rgba(232, 255, 164, 0.95) 0 8%, transparent 18%),
			radial-gradient(circle at 55% 58%, rgba(165, 227, 64, 0.92), rgba(91, 156, 38, 0.82));
		box-shadow:
			0 0 8px rgba(180, 235, 69, 0.75),
			inset -2px -3px 5px rgba(56, 112, 31, 0.4);
		transform-origin: center;
		animation: poison-bubble-rise 2.8s ease-in infinite;
		will-change: transform, opacity;
	}

	.poison-bubble__shine {
		position: absolute;
		top: 18%;
		left: 24%;
		width: 28%;
		height: 28%;
		border-radius: 50%;
		background: rgba(238, 255, 196, 0.9);
		filter: blur(0.2px);
	}

	.poison-bubble:nth-of-type(1) {
		animation-delay: -0.4s;
		animation-duration: 2.3s;
	}

	.poison-bubble:nth-of-type(2) {
		animation-delay: -1.7s;
		animation-duration: 3.2s;
	}

	.poison-bubble:nth-of-type(3) {
		animation-delay: -0.9s;
		animation-duration: 2.6s;
	}

	.poison-bubble:nth-of-type(4) {
		animation-delay: -2.1s;
		animation-duration: 3.4s;
	}

	.poison-bubble:nth-of-type(5) {
		animation-delay: -1.2s;
		animation-duration: 2.5s;
	}

	.poison-bubble:nth-of-type(6) {
		animation-delay: -0.2s;
		animation-duration: 3.1s;
	}

	.poison-bubble:nth-of-type(7) {
		animation-delay: -2.5s;
		animation-duration: 2.7s;
	}

	.poison-bubble:nth-of-type(8) {
		animation-delay: -0.7s;
		animation-duration: 3.5s;
	}

	@keyframes poison-bubble-rise {
		0% {
			transform: translate3d(-3px, 20%, 0) scale(0.55);
			opacity: 0;
		}
		15% {
			opacity: 0.95;
		}
		42% {
			transform: translate3d(7px, -180%, 0) scale(0.9);
		}
		72% {
			transform: translate3d(-5px, -390%, 0) scale(1.08);
			opacity: 0.82;
		}
		100% {
			transform: translate3d(4px, -520%, 0) scale(0.7);
			opacity: 0;
		}
	}

	@keyframes poison-surface-breathe {
		0% {
			transform: scaleX(0.96) translateY(2px);
		}
		100% {
			transform: scaleX(1.04) translateY(-3px);
		}
	}

	@keyframes poison-ripple-expand {
		0% {
			transform: scale(0.45);
			opacity: 0;
		}
		35% {
			opacity: 0.75;
		}
		100% {
			transform: scale(1.35);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bubbling-poison {
			display: none;
		}
	}
</style>
