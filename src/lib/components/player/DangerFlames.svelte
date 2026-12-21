<script lang="ts">
	import { getBackgroundCanvasSize } from './playerBackground';
	import { getDangerFlameCount } from '$lib/store/appSettings';

	export let rotation = 0;
	export let lifeTotal: number;
	export let poison: number;
	export let startingLifeTotal: number;

	let containerWidth = 0;
	let containerHeight = 0;
	$: canvasSize = getBackgroundCanvasSize(containerWidth, containerHeight, rotation);
	$: flameCount = getDangerFlameCount(lifeTotal, poison, startingLifeTotal);
</script>

<div
	class="danger-flames"
	bind:clientWidth={containerWidth}
	bind:clientHeight={containerHeight}
	aria-hidden="true"
>
	<div
		class="danger-flames__canvas"
		style:width={canvasSize.width > 0 ? `${canvasSize.width}px` : '100%'}
		style:height={canvasSize.height > 0 ? `${canvasSize.height}px` : '100%'}
		style:transform={`translate(-50%, -50%) rotate(${rotation}deg)`}
	>
		{#each [6, 76, 41, 23, 58, -5, 87, 32, 68, 14, 50, 83].slice(0, flameCount) as left (left)}
			<svg class="flame" style:left={`${left}%`} viewBox="0 0 100 180" preserveAspectRatio="none">
				<path
					class="flame__outer"
					d="M0 180 C-4 153 7 132 17 116 C16 137 24 148 32 148 C43 148 47 138 43 121 C38 102 30 88 34 71 C37 55 47 43 48 23 C64 45 52 60 59 77 C65 92 75 93 75 81 C84 98 77 113 79 123 C81 133 90 129 93 113 C103 137 105 158 100 180 Z"
				/>
				<path
					class="flame__inner"
					d="M17 180 C15 160 23 146 29 138 C30 151 36 157 42 155 C51 152 51 143 48 132 C45 119 43 108 49 95 C50 110 61 113 63 126 C65 136 62 144 69 148 C76 151 81 145 83 137 C90 151 91 166 87 180 Z"
				/>
			</svg>
		{/each}
		{#each [12, 31, 40, 52, 60, 73, 82, 91] as left}
			<span class="ember" style:left={`${left}%`}></span>
		{/each}
		{#each [12, 31, 40, 52, 60, 73, 82, 91] as right}
			<span class="ember" style:right={`${right}%`}></span>
		{/each}
	</div>
</div>

<style>
	.danger-flames {
		position: absolute;
		inset: 0;
		z-index: 11;
		overflow: hidden;
		border-radius: inherit;
		pointer-events: none;
		mix-blend-mode: screen;
	}

	.danger-flames__canvas {
		position: absolute;
		top: 50%;
		left: 50%;
		transform-origin: center;
	}

	.flame {
		position: absolute;
		bottom: -8%;
		width: 20%;
		height: 34%;
		transform-origin: 50% 100%;
		opacity: 0.7;
		will-change: transform, opacity;
		animation: danger-flame-rise 1.8s ease-in-out infinite alternate;
	}

	.flame__outer {
		fill: #f65a38;
	}

	.flame__inner {
		fill: #ffae50;
	}

	.ember {
		position: absolute;
		bottom: 10%;
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: #ffb069;
		box-shadow: 0 0 5px rgba(255, 120, 45, 0.6);
		animation: danger-ember-rise 2.8s ease-out infinite;
	}

	.flame:nth-child(1) {
		height: 29%;
		animation-delay: -0.7s;
		animation-duration: 1.55s;
	}

	.flame:nth-child(2) {
		height: 38%;
		animation-delay: -1.3s;
		animation-duration: 2.05s;
	}

	.flame:nth-child(3) {
		height: 31%;
		animation-delay: -0.2s;
		animation-duration: 1.7s;
	}

	.flame:nth-child(4) {
		height: 42%;
		animation-delay: -1.1s;
		animation-duration: 2.2s;
	}

	.flame:nth-child(5) {
		height: 28%;
		animation-delay: -0.5s;
		animation-duration: 1.48s;
	}

	.flame:nth-child(6) {
		height: 39%;
		animation-delay: -1.6s;
		animation-duration: 1.92s;
	}

	.flame:nth-child(7) {
		height: 32%;
		animation-delay: -0.9s;
		animation-duration: 1.65s;
	}

	.flame:nth-child(8) {
		height: 43%;
		animation-delay: -1.45s;
		animation-duration: 2.12s;
	}

	.flame:nth-child(9) {
		height: 30%;
		animation-delay: -0.35s;
		animation-duration: 1.58s;
	}

	.flame:nth-of-type(10) {
		height: 36%;
		animation-delay: -1s;
		animation-duration: 1.8s;
	}

	.flame:nth-of-type(11) {
		height: 33%;
		animation-delay: -0.4s;
		animation-duration: 1.6s;
	}

	.flame:nth-of-type(12) {
		height: 40%;
		animation-delay: -1.2s;
		animation-duration: 2s;
	}

	.ember:nth-of-type(1) {
		animation-delay: -1.3s;
	}

	.ember:nth-of-type(2) {
		animation-delay: -2.4s;
	}

	.ember:nth-of-type(3) {
		animation-delay: -0.5s;
	}

	.ember:nth-of-type(4) {
		animation-delay: -1.8s;
	}

	.ember:nth-of-type(5) {
		animation-delay: -0.9s;
	}

	@keyframes danger-flame-rise {
		0% {
			transform: translate3d(-8%, 8%, 0) rotate(-7deg) scaleX(0.82) scaleY(0.92);
			opacity: 0.62;
		}
		38% {
			transform: translate3d(7%, -2%, 0) rotate(5deg) scaleX(1.08) scaleY(1.08);
			opacity: 0.9;
		}
		72% {
			transform: translate3d(-4%, -9%, 0) rotate(-3deg) scaleX(0.92) scaleY(1.16);
			opacity: 0.78;
		}
		100% {
			transform: translate3d(9%, 3%, 0) rotate(8deg) scaleX(1.12) scaleY(0.96);
			opacity: 0.88;
		}
	}

	@keyframes danger-ember-rise {
		0% {
			transform: translate3d(0, 0, 0) scale(0.7);
			opacity: 0;
		}
		25% {
			opacity: 0.7;
		}
		100% {
			transform: translate3d(10px, -60px, 0) scale(0.3);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.danger-flames {
			display: none;
		}
	}
</style>
