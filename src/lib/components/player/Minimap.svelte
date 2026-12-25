<script context="module" lang="ts">
	type SeatOrientation = App.Player.Orientation;
	type MinimapMatrix = number[][];

	export const isPlayerDeceased = (
		player: App.Player.Data | undefined,
		allowNegativeLife: boolean,
		poisonLethalLimit: number,
		maxCommanderDamage: number
	): boolean => {
		if (!player) return false;
		return (
			(player.lifeTotal <= 0 && !(allowNegativeLife || player.allowNegativeLife)) ||
			(player.poison ?? 0) >= poisonLethalLimit ||
			player.statusEffects?.ko === true ||
			player.isDead === true ||
			maxCommanderDamage >= 21
		);
	};

	export const getSeatOrientations = (
		playerCount: number = 4,
		currentLayout: 'two-by-two' | 'one-two-one' | '' = 'two-by-two',
		threePlayerLayout: 'classic' | 'inverted' = 'classic',
		fivePlayerLayout: 'classic' | 'inverted' = 'classic'
	): SeatOrientation[] => {
		switch (playerCount) {
			case 2:
				return ['up', 'down'];
			case 3:
				return threePlayerLayout === 'inverted'
					? ['right', 'down', 'left']
					: ['up', 'right', 'left'];
			case 4:
				return currentLayout === 'two-by-two'
					? ['right', 'right', 'left', 'left']
					: ['up', 'right', 'down', 'left'];
			case 5:
				return fivePlayerLayout === 'inverted'
					? ['down', 'right', 'right', 'left', 'left']
					: ['up', 'right', 'right', 'left', 'left'];
			case 6:
				return currentLayout === 'one-two-one'
					? ['up', 'right', 'right', 'down', 'left', 'left']
					: ['right', 'right', 'right', 'left', 'left', 'left'];
			case 7:
				return ['up', 'right', 'right', 'right', 'left', 'left', 'left'];
			case 8:
				return ['up', 'right', 'right', 'right', 'down', 'left', 'left', 'left'];
			default:
				return ['up', 'down'];
		}
	};

	export const getCanonicalSeatMatrix = (
		playerCount: number,
		currentLayout: 'two-by-two' | 'one-two-one' | '',
		fivePlayerLayout: 'classic' | 'inverted' = 'classic'
	): MinimapMatrix => {
		// Seat identities are encoded here, not visual positions; later transforms can then
		// reuse one canonical structure for multiple orientations and modal modes.
		switch (playerCount) {
			case 2:
				return [
					[1, 1],
					[0, 0]
				];
			case 3:
				return [
					[1, 2],
					[0, 0]
				];
			case 4:
				return currentLayout === 'two-by-two'
					? [
							[0, 3],
							[1, 2]
						]
					: [
							[2, 2],
							[1, 3],
							[0, 0]
						];
			case 5:
				return fivePlayerLayout === 'inverted'
					? [
							[0, 0],
							[2, 3],
							[1, 4]
						]
					: [
							[2, 3],
							[1, 4],
							[0, 0]
						];
			case 6:
				return currentLayout === 'one-two-one'
					? [
							[3, 3],
							[2, 4],
							[1, 5],
							[0, 0]
						]
					: [
							[2, 3],
							[1, 4],
							[0, 5]
						];
			case 7:
				return [
					[3, 4],
					[2, 5],
					[1, 6],
					[0, 0]
				];
			case 8:
				return currentLayout === 'one-two-one'
					? [
							[4, 4],
							[3, 5],
							[2, 6],
							[1, 7],
							[0, 0]
						]
					: [
							[3, 4],
							[2, 5],
							[1, 6],
							[0, 7]
						];
			default:
				return [[0, 0]];
		}
	};
</script>

<script lang="ts">
	import {
		getCommanderDamageBySourceForPlayer,
		getCommanderDamageTotalFromPlayer,
		getMaxCommanderDamageSingleSource,
		players
	} from '$lib/store/player';
	import { appSettings, getPoisonLethalLimit } from '$lib/store/appSettings';
	import { _ } from 'svelte-i18n';
	import { openPlayerModal } from '$lib/store/modal';
	import { colorToBg } from '$lib/components/colorToBg';
	import PlayerBackground from './PlayerBackground.svelte';
	import {
		backgroundRotationForOrientation,
		getMinimapParentRotation,
		getMinimapVerticalObjectPosition,
		getMinimapHorizontalObjectPosition,
		getRelativeBackgroundRotation,
		getSplitSideFromPointer
	} from './playerBackground';
	import commanderDrag from '$lib/actions/commanderDrag';
	import { playerModalData } from '$lib/store/modal';

	export let playerIndex: number;
	export let layout: 'two-by-two' | 'one-two-one' | '' = '';
	export let orientation: App.Player.Orientation = 'up';
	export let backgroundClass = 'bg-black/70';
	export let rootClickable = true;
	export let onSeatClick: ((targetIndex: number) => void) | null = null;
	export let onSeatSplitClick: ((targetIndex: number, side: 'left' | 'right') => void) | null =
		null;
	export let onSeatLongPress: ((targetIndex: number) => void) | null = null;
	export let seatLongPressMs = 1000;
	export let fromPlayerDataModal = false;
	export let commanderDamageIndicator: 'total' | 'sum' | 'max' | 'sum-with-max' = 'sum';
	export let fromPlayerHorizontal = false;

	$: numberOfPlayers = $appSettings.playerCount;
	$: meString = String($_('me')); // Keep translated "me" label reactive on locale changes.

	type SeatOrientation = App.Player.Orientation;
	type MinimapTilePlacement = {
		targetIndex: number;
		rowStart: number;
		rowEnd: number;
		colStart: number;
		colEnd: number;
	};

	const rotateClockwise = (matrix: MinimapMatrix): MinimapMatrix => {
		const rows = matrix.length;
		const cols = matrix[0]?.length ?? 0;
		const rotated: MinimapMatrix = Array.from({ length: cols }, () => Array(rows).fill(0));
		for (let r = 0; r < rows; r += 1) {
			for (let c = 0; c < cols; c += 1) {
				rotated[c][rows - 1 - r] = matrix[r][c];
			}
		}
		return rotated;
	};

	const rotateCounterClockwise = (matrix: MinimapMatrix): MinimapMatrix => {
		const rows = matrix.length;
		const cols = matrix[0]?.length ?? 0;
		const rotated: MinimapMatrix = Array.from({ length: cols }, () => Array(rows).fill(0));
		for (let r = 0; r < rows; r += 1) {
			for (let c = 0; c < cols; c += 1) {
				rotated[cols - 1 - c][r] = matrix[r][c];
			}
		}
		return rotated;
	};

	const rotate180 = (matrix: MinimapMatrix): MinimapMatrix => {
		const rows = matrix.length;
		const cols = matrix[0]?.length ?? 0;
		const rotated: MinimapMatrix = Array.from({ length: rows }, () => Array(cols).fill(0));
		for (let r = 0; r < rows; r += 1) {
			for (let c = 0; c < cols; c += 1) {
				rotated[rows - 1 - r][cols - 1 - c] = matrix[r][c];
			}
		}
		return rotated;
	};

	const applySymetryByYAxis = (matrix: MinimapMatrix): MinimapMatrix => {
		return matrix.map((row) => [...row].reverse());
	};

	const rotateForViewer = (
		matrix: MinimapMatrix,
		viewerOrientation: SeatOrientation,
		isCommanderModal: boolean
	): MinimapMatrix => {
		// Commander modal uses the selected player's perspective as the reference frame,
		// while the in-game minimap uses the board's global orientation.
		if (isCommanderModal) {
			if (viewerOrientation === 'down') {
				return rotate180(matrix);
			} else if (viewerOrientation === 'right') {
				if (layout === 'two-by-two' && numberOfPlayers <= 5) {
					return applySymetryByYAxis(rotateCounterClockwise(matrix));
				} else {
					return rotateCounterClockwise(matrix);
				}
			} else if (viewerOrientation === 'left') {
				if (layout === 'two-by-two' && numberOfPlayers <= 5) {
					return applySymetryByYAxis(rotateClockwise(matrix));
				} else {
					return rotateClockwise(matrix);
				}
			}
			return matrix;
		} else {
			if (viewerOrientation === 'down') {
				return rotate180(matrix);
			} else if (viewerOrientation === 'right') {
				if (layout === 'two-by-two' && numberOfPlayers <= 5) {
					return rotateClockwise(matrix);
				} else {
					return applySymetryByYAxis(rotateClockwise(matrix));
				}
			} else if (viewerOrientation === 'left') {
				if (layout === 'two-by-two' && numberOfPlayers <= 5) {
					return applySymetryByYAxis(rotateCounterClockwise(matrix));
				} else {
					return rotateCounterClockwise(matrix);
				}
			}
			return matrix;
		}
	};

	const getThreePlayerViewerMatrix = (
		viewerIndex: number,
		threePlayerLayout: 'inverted' | 'classic' = 'classic',
		fromPlayerDataModal: boolean = false,
		orientation: App.Player.Orientation = 'up'
	): MinimapMatrix => {
		if (threePlayerLayout === 'classic') {
			if (fromPlayerDataModal) {
				if (viewerIndex === 1)
					return [
						[2, 0],
						[1, 0]
					];
				if (viewerIndex === 2)
					return [
						[0, 1],
						[0, 2]
					];
				return [
					[1, 2],
					[0, 0]
				];
			} else {
				if (viewerIndex === 1)
					return [
						[1, 0],
						[2, 0]
					];
				if (viewerIndex === 2)
					return [
						[2, 0],
						[1, 0]
					];
				return [
					[1, 2],
					[0, 0]
				];
			}
		} else {
			if (fromPlayerDataModal) {
				if (viewerIndex === 1)
					return [
						[2, 0],
						[1, 1]
					];
				if (viewerIndex === 2)
					return [
						[0, 1],
						[2, 1]
					];
				return [
					[1, 2],
					[1, 0]
				];
			}
			if (viewerIndex === 1)
				return [
					[2, 0],
					[1, 1]
				];
			if (viewerIndex === 2)
				return [
					[1, 2],
					[1, 0]
				];
			return [
				[1, 0],
				[1, 2]
			];
		}
	};

	const computeTilePlacements = (
		matrix: MinimapMatrix,
		playerCount: number
	): MinimapTilePlacement[] => {
		// Converting once here keeps the template declarative and avoids duplicating the
		// seat-shape logic in markup.
		const placements: MinimapTilePlacement[] = [];
		for (let target = 0; target < playerCount; target += 1) {
			let minRow = Number.POSITIVE_INFINITY;
			let maxRow = Number.NEGATIVE_INFINITY;
			let minCol = Number.POSITIVE_INFINITY;
			let maxCol = Number.NEGATIVE_INFINITY;

			for (let r = 0; r < matrix.length; r += 1) {
				for (let c = 0; c < (matrix[r]?.length ?? 0); c += 1) {
					if (matrix[r][c] !== target) continue;
					minRow = Math.min(minRow, r);
					maxRow = Math.max(maxRow, r);
					minCol = Math.min(minCol, c);
					maxCol = Math.max(maxCol, c);
				}
			}

			if (!Number.isFinite(minRow) || !Number.isFinite(minCol)) continue;

			placements.push({
				targetIndex: target,
				rowStart: minRow + 1,
				rowEnd: maxRow + 2,
				colStart: minCol + 1,
				colEnd: maxCol + 2
			});
		}

		return placements.sort((a, b) =>
			a.rowStart === b.rowStart ? a.colStart - b.colStart : a.rowStart - b.rowStart
		);
	};

	$: canonicalMatrix = getCanonicalSeatMatrix(
		numberOfPlayers,
		layout,
		$appSettings.fivePlayerLayout
	);
	$: minimapMatrix =
		numberOfPlayers === 3
			? getThreePlayerViewerMatrix(
					playerIndex,
					$appSettings.threePlayerLayout,
					fromPlayerDataModal,
					orientation
				)
			: rotateForViewer(canonicalMatrix, orientation, fromPlayerDataModal);
	$: minimapRowCount = minimapMatrix.length;
	$: minimapColCount = minimapMatrix[0]?.length ?? 1;
	$: minimapTiles = computeTilePlacements(minimapMatrix, numberOfPlayers);

	$: seatOrientations = getSeatOrientations(
		numberOfPlayers,
		layout,
		$appSettings.threePlayerLayout,
		$appSettings.fivePlayerLayout
	);

	$: tileTextRotation = !fromPlayerDataModal && orientation === 'left' ? '180deg' : '0deg';
	const isRotated90deg = orientation === 'right' || orientation === 'left';

	$: minimapWidthRem = fromPlayerDataModal
		? Math.max(isRotated90deg ? 7.5 : 5.5, minimapColCount * 1.5)
		: Math.max(isRotated90deg ? 4 : 5.5, minimapColCount * 1.0);
	$: minimapHeightRem = fromPlayerDataModal
		? Math.max(isRotated90deg ? 5.5 : 7.5, minimapRowCount * 1.35)
		: Math.max(isRotated90deg ? 5.5 : 4.5, minimapRowCount * 1.25);
	$: minimapStyle = `width: ${minimapWidthRem}rem; height: ${minimapHeightRem}rem;`;
	$: minimapGridStyle = `grid-template-rows: repeat(${minimapRowCount}, minmax(0, 1fr)); grid-template-columns: repeat(${minimapColCount}, minmax(0, 1fr));`;
	$: minimapContainerClass = `pointer-events-auto overflow-hidden rounded-md border border-black/70 p-0.5 ${backgroundClass}`;
	$: isMinimapDeceased = isPlayerDeceased(
		$players[playerIndex],
		$appSettings.allowNegativeLife,
		getPoisonLethalLimit($appSettings.startingLifeTotal),
		getMaxCommanderDamageSingleSource($players[playerIndex], $appSettings.playerCount)
	);

	// FIXME: adapt the values of the center/left/right or center/top/bottom positions of the images!
	let objectPositionY: 'bottom' | 'center' | 'top' = fromPlayerDataModal
		? 'center'
		: fromPlayerHorizontal
			? 'center'
			: 'center';
	let objectPositionX: 'left' | 'center' | 'right' = fromPlayerDataModal
		? 'center'
		: fromPlayerHorizontal
			? 'center'
			: 'center';

	$: getTileBackgroundRotation = (targetIndex: number): number => {
		const seatOrientation = seatOrientations[targetIndex] ?? 'up';
		return getRelativeBackgroundRotation(
			seatOrientation,
			getMinimapParentRotation(orientation, fromPlayerDataModal)
		);
	};

	$: getTileVisualBackgroundRotation = (targetIndex: number): number =>
		backgroundRotationForOrientation(seatOrientations[targetIndex] ?? 'up');

	$: getCommanderDamagePair = (targetIndex: number): [number, number] => {
		const bySource = getCommanderDamageBySourceForPlayer(
			$players[playerIndex],
			$appSettings.playerCount
		);
		const pair = bySource[targetIndex] ?? [0, 0];
		return [pair[0] ?? 0, pair[1] ?? 0];
	};

	$: isPartnerSourcePlayer = (targetIndex: number): boolean =>
		!!$players[targetIndex]?.statusEffects?.partnerMode;

	$: getEffectiveCommanderDamageIndicator = (
		targetIndex: number
	): 'total' | 'sum' | 'max' | 'sum-with-max' => {
		if (
			commanderDamageIndicator === 'sum' &&
			fromPlayerDataModal &&
			isPartnerSourcePlayer(targetIndex)
		) {
			return 'sum';
			// return 'sum-with-max';
		}

		return commanderDamageIndicator;
	};

	$: getCommanderDamageDisplay = (targetIndex: number): string => {
		const [sourceA, sourceB] = getCommanderDamagePair(targetIndex);
		const total = sourceA + sourceB;
		const effectiveIndicator = getEffectiveCommanderDamageIndicator(targetIndex);

		if (effectiveIndicator === 'sum') {
			return sourceB > 0 ? `${sourceA} + ${sourceB}` : `${sourceA}`;
		}

		if (effectiveIndicator === 'sum-with-max') {
			return `${sourceA} + ${sourceB}`;
		}

		if (effectiveIndicator === 'max') {
			return `${Math.max(sourceA, sourceB)}`;
		}

		return `${total}`;
	};

	$: getCommanderDamageMaxDisplay = (targetIndex: number): string => {
		const [sourceA, sourceB] = getCommanderDamagePair(targetIndex);
		return `max=${Math.max(sourceA, sourceB)}`;
	};

	$: shouldShowMe = (targetIndex: number) =>
		targetIndex === playerIndex &&
		getCommanderDamageTotalFromPlayer(
			$players[targetIndex],
			targetIndex + 1,
			$appSettings.playerCount
		) <= 0;

	$: isSeatDeceased = (targetIndex: number): boolean =>
		isPlayerDeceased(
			$players[targetIndex],
			$appSettings.allowNegativeLife,
			getPoisonLethalLimit($appSettings.startingLifeTotal),
			getMaxCommanderDamageSingleSource($players[targetIndex], $appSettings.playerCount)
		);

	let seatLongPressTimeout: ReturnType<typeof setTimeout> | null = null;
	let seatLongPressConsumedClick = false;

	/**
	 * Opens player modal from minimap background tap when root is interactive.
	 * @returns {unknown} Result produced by handleRootOpen.
	 * @throws {Error} Propagates runtime errors from dependent browser, network, or store APIs.
	 */
	const handleRootOpen = () => {
		if (!rootClickable) return;
		openPlayerModal(playerIndex + 1, 'commander');
	};

	/**
	 * Routes seat click to split-side callback or regular callback, honoring long-press consumption.
	 * @param {MouseEvent} event - Parameter used by handleSeatClick.
	 * @param {number} targetIndex - Parameter used by handleSeatClick.
	 * @returns {unknown} Result produced by handleSeatClick.
	 * @throws {Error} Propagates runtime errors from dependent browser, network, or store APIs.
	 */
	const handleSeatClick = (event: MouseEvent, targetIndex: number) => {
		if (seatLongPressConsumedClick) {
			seatLongPressConsumedClick = false;
			return;
		}
		if (onSeatSplitClick) {
			event.stopPropagation();
			const target = event.currentTarget as HTMLElement | null;
			if (!target) {
				onSeatSplitClick(targetIndex, 'left');
				return;
			}
			const rect = target.getBoundingClientRect();
			const side = getSplitSideFromPointer(
				event.clientX - (rect.left + rect.width / 2),
				event.clientY - (rect.top + rect.height / 2),
				getTileVisualBackgroundRotation(targetIndex)
			);
			onSeatSplitClick(targetIndex, side);
			return;
		}
		if (!onSeatClick) return;
		event.stopPropagation();
		onSeatClick(targetIndex);
	};

	/**
	 * Starts delayed long-press timer for a seat to open commander edit affordance.
	 * @param {number} targetIndex - Parameter used by startSeatLongPress.
	 * @returns {unknown} Result produced by startSeatLongPress.
	 * @throws {Error} Propagates runtime errors from dependent browser, network, or store APIs.
	 */
	const startSeatLongPress = (targetIndex: number) => {
		if (!onSeatLongPress) return;
		if (seatLongPressTimeout) {
			clearTimeout(seatLongPressTimeout);
			seatLongPressTimeout = null;
		}
		seatLongPressTimeout = setTimeout(() => {
			seatLongPressConsumedClick = true;
			onSeatLongPress(targetIndex);
		}, seatLongPressMs);
	};

	/**
	 * Cancels pending seat long-press timer.
	 * @returns {unknown} Result produced by stopSeatLongPress.
	 * @throws {Error} Propagates runtime errors from dependent browser, network, or store APIs.
	 */
	const stopSeatLongPress = () => {
		if (seatLongPressTimeout) {
			clearTimeout(seatLongPressTimeout);
			seatLongPressTimeout = null;
		}
	};

	/**
	 * Provides keyboard activation parity for seat interaction buttons.
	 * @param {KeyboardEvent} event - Parameter used by handleSeatKeydown.
	 * @param {number} targetIndex - Parameter used by handleSeatKeydown.
	 * @returns {unknown} Result produced by handleSeatKeydown.
	 * @throws {Error} Propagates runtime errors from dependent browser, network, or store APIs.
	 */
	const handleSeatKeydown = (event: KeyboardEvent, targetIndex: number) => {
		if (!onSeatClick && !onSeatSplitClick) return;
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			event.stopPropagation();
			if (onSeatClick) {
				onSeatClick(targetIndex);
			} else if (onSeatSplitClick) {
				onSeatSplitClick(targetIndex, 'left');
			}
		}
	};
</script>

<div
	class={minimapContainerClass}
	class:deceased-minimap={isMinimapDeceased}
	style={minimapStyle}
	data-player-minimap-id={playerIndex + 1}
	data-tutorial="commander-drag"
	use:commanderDrag={{
		sourcePlayerId: playerIndex + 1,
		threshold: 12,
		longPressMs: 260,
		enabled: $appSettings.commanderDragEnabled && !$playerModalData.isOpen
	}}
	role="button"
	tabindex="0"
	on:click={handleRootOpen}
	on:keydown={(e) => {
		if ((e.key === 'Enter' || e.key === ' ') && rootClickable) {
			e.preventDefault();
			handleRootOpen();
		}
	}}
>
	<div class="grid h-full w-full gap-0.5" style={minimapGridStyle}>
		{#each minimapTiles as tile}
			<button
				type="button"
				class={`relative flex min-h-0 min-w-0 w-full h-full items-center justify-center overflow-hidden rounded-sm border border-black/80 ${backgroundClass}`}
				class:deceased={isSeatDeceased(tile.targetIndex)}
				style={`grid-row: ${tile.rowStart} / ${tile.rowEnd}; grid-column: ${tile.colStart} / ${tile.colEnd};`}
				title={`${$players[tile.targetIndex]?.playerName ?? ''} (${getCommanderDamageDisplay(tile.targetIndex)}${getEffectiveCommanderDamageIndicator(tile.targetIndex) === 'sum-with-max' ? `, ${getCommanderDamageMaxDisplay(tile.targetIndex)}` : ''})`}
				on:pointerdown={() => startSeatLongPress(tile.targetIndex)}
				on:pointerup={stopSeatLongPress}
				on:pointerleave={stopSeatLongPress}
				on:pointercancel={stopSeatLongPress}
				on:click={(event) => handleSeatClick(event, tile.targetIndex)}
				on:keydown={(event) => handleSeatKeydown(event, tile.targetIndex)}
			>
				<div class="relative h-full w-full overflow-hidden">
					<div class="minimap-seat-artwork absolute inset-0">
						<PlayerBackground
							images={$players[tile.targetIndex]?.backgroundImage}
							rotation={getTileBackgroundRotation(tile.targetIndex)}
							playerOrientation={seatOrientations[tile.targetIndex] ?? 'up'}
							minimapOrientation={orientation}
							{fromPlayerHorizontal}
							fromMinimap={true}
							{fromPlayerDataModal}
							{numberOfPlayers}
							{layout}
							fallbackColor={$players[tile.targetIndex]?.backgroundImage
								? 'black'
								: colorToBg($players[tile.targetIndex]?.color ?? 'black')}
							{objectPositionY}
							{objectPositionX}
						/>
					</div>
					{#if isSeatDeceased(tile.targetIndex)}
						<div class="minimap-seat-dead-overlay absolute inset-0 z-[5]" aria-hidden="true"></div>
					{/if}
					{#if fromPlayerDataModal && isPartnerSourcePlayer(tile.targetIndex)}
						<span
							class="absolute right-0.5 top-0.5 z-20 rounded bg-black/70 px-0.5 py-0 text-[0.38rem] font-bold uppercase tracking-wide text-amber-200"
							title={$_('partner_mode_label') ?? 'Partner mode'}
						>
							P
						</span>
					{/if}
					<div
						class="relative z-10 flex h-full w-full items-center justify-center px-0.5 text-center text-[0.85rem] font-semibold leading-none text-white"
						style={`transform: rotate(${tileTextRotation}); transform-origin: center;`}
					>
						{#if shouldShowMe(tile.targetIndex)}
							<span class="text-[0.60rem]">
								{meString}
							</span>
						{:else if getEffectiveCommanderDamageIndicator(tile.targetIndex) === 'sum-with-max'}
							<div class="flex flex-col items-center leading-none">
								<span>{getCommanderDamageDisplay(tile.targetIndex)}</span>
								<span class="mt-[1px] text-[0.50rem] opacity-80"
									>{getCommanderDamageMaxDisplay(tile.targetIndex)}</span
								>
							</div>
						{:else}
							{getCommanderDamageDisplay(tile.targetIndex)}
						{/if}
					</div>
				</div>
			</button>
		{/each}
	</div>
</div>

<style>
	div.deceased-minimap {
		filter: grayscale(0.85) brightness(0.68) contrast(0.95);
	}

	button.deceased .minimap-seat-artwork {
		filter: grayscale(0.85) brightness(0.68) contrast(0.95);
	}

	.minimap-seat-dead-overlay {
		background: rgba(32, 32, 32, 0.62);
		pointer-events: none;
	}
</style>
