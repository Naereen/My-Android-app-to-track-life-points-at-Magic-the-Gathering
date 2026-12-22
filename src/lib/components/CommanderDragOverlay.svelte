<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { COMMANDER_DRAG_STATE_EVENT, getCommanderArrowPath } from '$lib/actions/commanderDrag';
	import { appSettings } from '$lib/store/appSettings';
	import { playerModalData } from '$lib/store/modal';

	type DragPayload = {
		active: boolean;
		sourceId: number | null;
		targetId: number | null;
		x: number;
		y: number;
		startX: number;
		startY: number;
	};

	let active = false;
	let sourceId: number | null = null;
	let targetId: number | null = null;
	let x = 0;
	let y = 0;
	let startX = 0;
	let startY = 0;

	$: sourceCenter = getPanelCenter(sourceId);
	$: targetCenter = targetId === null ? null : getMinimapCenter(targetId);
	$: endX = targetCenter?.x ?? x;
	$: endY = targetCenter?.y ?? y;
	$: arrowPath =
		sourceCenter === null
			? ''
			: getCommanderArrowPath(startX || startY ? { x: startX, y: startY } : sourceCenter, {
					x: endX,
					y: endY
				});

	const getPanelCenter = (playerId: number | null) => {
		if (playerId === null || typeof document === 'undefined') return null;
		const panel = document.querySelector<HTMLElement>(`[data-player-id="${playerId}"]`);
		if (!panel) return null;
		const rect = panel.getBoundingClientRect();
		return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
	};

	const getMinimapCenter = (playerId: number | null) => {
		if (playerId === null || typeof document === 'undefined') return null;
		const minimap = document.querySelector<HTMLElement>(`[data-player-minimap-id="${playerId}"]`);
		if (!minimap) return getPanelCenter(playerId);
		const rect = minimap.getBoundingClientRect();
		return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
	};

	const onDragState = (event: Event) => {
		const payload = (event as CustomEvent<DragPayload>).detail;
		active = payload.active;
		sourceId = payload.sourceId;
		targetId = payload.targetId;
		x = payload.x;
		y = payload.y;
		startX = payload.startX ?? 0;
		startY = payload.startY ?? 0;
	};

	onMount(() => window.addEventListener(COMMANDER_DRAG_STATE_EVENT, onDragState));
	onDestroy(() => window.removeEventListener(COMMANDER_DRAG_STATE_EVENT, onDragState));
</script>

{#if active && sourceCenter && $appSettings.commanderDragEnabled && !$playerModalData.isOpen}
	<svg
		class="fixed inset-0 z-[2147483000] pointer-events-none"
		width="100%"
		height="100%"
		aria-hidden="true"
	>
		<defs>
			<marker
				id="commander-damage-arrowhead"
				markerWidth="5"
				markerHeight="5"
				refX="5"
				refY="2.5"
				orient="auto"
				markerUnits="strokeWidth"
			>
				<path
					d="M 0 0 L 5 2.5 L 0 5"
					fill="none"
					stroke="#fbbf24"
					stroke-width="1.2"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</marker>
		</defs>
		<path
			d={arrowPath}
			stroke="#fbbf24"
			stroke-width="8"
			stroke-linecap="round"
			stroke-dasharray="14 10"
			filter="drop-shadow(0 0 6px rgba(251,191,36,.95))"
			marker-end="url(#commander-damage-arrowhead)"
			fill="none"
		/>
	</svg>
{/if}

<style>
	@media (prefers-reduced-motion: reduce) {
		path {
			filter: none;
		}
	}
</style>
