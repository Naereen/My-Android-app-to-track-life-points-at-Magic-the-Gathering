<script lang="ts">
	import Menu from '../components/menu/Menu.svelte';
	import { appState } from '$lib/store/appState';
	import { players } from '$lib/store/player';
	import PlayerVertical from '$lib/components/player/PlayerVertical.svelte';
	// import DraggablePlayerSlot from '$lib/components/player/DraggablePlayerSlot.svelte';

	$: cameraIndex =
		$appState.currentTurn >= 0 && $appState.currentTurn < $players.length
			? $appState.currentTurn
			: 0;
	$: cameraPlayerId = $players[cameraIndex]?.id ?? 1;
</script>

<div class="flex h-full flex-col" data-dnd-layout>
	<div class="h-1/5"></div>
	<div class="flex-grow">
		<Menu />
	</div>
	<div
		class="flex h-2/3 items-end bg-black pb-2 sticky bottom-0"
		class:h-full={!$appState.isMenuOpen}
		class:pt-2={$appState.isMenuOpen}
	>
		<PlayerVertical orientation="up" id={cameraPlayerId} />
	</div>
	<div class="h-1/5"></div>
</div>
