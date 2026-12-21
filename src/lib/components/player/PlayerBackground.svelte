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
	export let playerOrientation: 'up' | 'down' | 'left' | 'right' = 'up';
	export let minimapOrientation: 'up' | 'down' | 'left' | 'right' = 'up';
	export let fromPlayerHorizontal = false;
	export let fromMinimap = false;
	export let fromPlayerDataModal = false;
	export let numberOfPlayers: number = 4;
	export let layout: "" | "one-two-one" | "two-by-two" = "two-by-two";

	let containerWidth = 0;
	let containerHeight = 0;

	$: renderedImages = getBackgroundImages(images, playerOrientation, minimapOrientation, fromPlayerHorizontal, fromMinimap, fromPlayerDataModal);
	$: canvasSize = getBackgroundCanvasSize(containerWidth, containerHeight, rotation);
	$: canvasWidth = canvasSize.width > 0 ? `${canvasSize.width}px` : '100%';
	$: canvasHeight = canvasSize.height > 0 ? `${canvasSize.height}px` : '100%';

	const getPlayerBackgoundDivRotation = () => {
		if (!fromMinimap || fromPlayerDataModal) {
			return 0;
		}

		if (fromPlayerHorizontal && playerOrientation === 'up') {
			if (minimapOrientation === 'right') {
				return 0;
			}
			else if (minimapOrientation === 'left') {
				return 0;
			}
			else if (minimapOrientation === 'up') {
				return 0;
			}
			else if (minimapOrientation === 'down') {
				return 0;
			}
		}

		if (fromPlayerHorizontal && playerOrientation === 'down') {
			if (minimapOrientation === 'right') {
				return 0;
			}
			else if (minimapOrientation === 'left') {
				return 0;
			}
			else if (minimapOrientation === 'up') {
				return 0;
			}
			else if (minimapOrientation === 'down') {
				return 0;
			}
		}

		if (fromPlayerHorizontal && playerOrientation === 'right') {
			if (minimapOrientation === 'right') {
				return 0;
			}
			else if (minimapOrientation === 'left') {
				return 180;
			}
			else if (minimapOrientation === 'up') {
				return 90;
			}
			else if (minimapOrientation === 'down') {
				return 0;
			}
		}

		if (fromPlayerHorizontal && playerOrientation === 'left') {
			if (minimapOrientation === 'right') {
				return 0;
			}
			else if (minimapOrientation === 'left') {
				return 180;
			}
			else if (minimapOrientation === 'up') {
				return -90;
			}
			else if (minimapOrientation === 'down') {
				return 90;
			}
		}
		return 0;
	};

	const getRenderedImagesStyle = () => {
		let scaleFactor = 1.0;
		if (numberOfPlayers === 3) {
			scaleFactor = 1.5;
		}
		else if (numberOfPlayers === 4) {
			if (layout === "one-two-one") {
				scaleFactor = 2.15;
			}
			else if (layout === "two-by-two") {
				scaleFactor = 1.65;
			}
		}
		else if (numberOfPlayers === 5) {
			scaleFactor = 2.15;
		}
		else if (numberOfPlayers === 6) {
			scaleFactor = 2.30;
		}
		else if (numberOfPlayers === 7) {
			scaleFactor = 2.45;
		}
		else if (numberOfPlayers === 8) {
			scaleFactor = 2.60;
		}
		if (!fromMinimap || fromPlayerDataModal) {
			return "rotate(0deg)";
		}
		if (playerOrientation === 'up' || playerOrientation === 'down') {
			return "rotate(0deg)";
		}
		if (fromPlayerHorizontal && playerOrientation === 'left') {
			if (minimapOrientation === 'right' || minimapOrientation === 'left') {
				return `rotate(-90deg) scale(${scaleFactor})`;
			}
		}
		if (fromPlayerHorizontal && playerOrientation === 'right') {
			if (minimapOrientation === 'right' || minimapOrientation === 'left') {
				return `rotate(-90deg) scale(${scaleFactor})`;
			}
		}
		return "rotate(0deg)";
	};

	$: playerBackgroundDivRotation = getPlayerBackgoundDivRotation();
	$: renderedImagesStyle = getRenderedImagesStyle();
</script>

<div
	class="player-background"
	bind:clientWidth={containerWidth}
	bind:clientHeight={containerHeight}
	style:background={fallbackColor}
	aria-hidden="true"
	style:transform={`scale(1.01) rotate(${playerBackgroundDivRotation}deg)`}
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
						style:transform={`${renderedImagesStyle}`}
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
