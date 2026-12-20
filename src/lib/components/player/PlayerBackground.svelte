<script lang="ts">
	import {
		getBackgroundCanvasSize,
		getBackgroundImages,
		type PlayerBackgroundImage
	} from './playerBackground';

	export let images: PlayerBackgroundImage = null;
	export let rotation = 0;
	export let fallbackColor = 'transparent';
	export let objectPositionX: 'left' | 'center' | 'right' = 'center';
	export let objectPositionY: 'top' | 'center' | 'bottom' = 'center';

	let containerWidth = 0;
	let containerHeight = 0;

	$: renderedImages = getBackgroundImages(images);
	$: canvasSize = getBackgroundCanvasSize(containerWidth, containerHeight, rotation);
	$: canvasWidth = canvasSize.width > 0 ? `${canvasSize.width}px` : '100%';
	$: canvasHeight = canvasSize.height > 0 ? `${canvasSize.height}px` : '100%';
</script>

<div
	class="player-background"
	bind:clientWidth={containerWidth}
	bind:clientHeight={containerHeight}
	style:background={fallbackColor}
	aria-hidden="true"
>
	{#if renderedImages.length > 0}
		<div
			class="player-background__canvas"
			style:width={canvasWidth}
			style:height={canvasHeight}
			style:transform={`translate(-50%, -50%) rotate(${rotation}deg)`}
		>
			{#each renderedImages as image}
				<div class="player-background__image">
					<img
						src={image}
						alt=""
						draggable="false"
						decoding="async"
						style={`object-position: ${objectPositionX} ${objectPositionY};`}
					/>
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	.player-background {
		position: absolute;
		inset: 0;
		z-index: 5;
		overflow: hidden;
		border-radius: inherit;
		pointer-events: none;
		contain: paint;
	}

	.player-background__canvas {
		position: absolute;
		top: 50%;
		left: 50%;
		display: flex;
		transform-origin: center;
	}

	.player-background__image {
		flex: 1 1 0;
		min-width: 0;
		height: 100%;
		overflow: hidden;
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center;
		user-select: none;
		-webkit-user-drag: none;
	}
</style>
