<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { _ } from 'svelte-i18n';
	import {
		COMMANDER_DRAG_DROP_EVENT,
		getCommanderPopoverRotation
	} from '$lib/actions/commanderDrag';
	import {
		applyCommanderCombatDamage,
		getCommanderDamageSourceValue,
		isPartnerModeEnabledForPlayer,
		players
	} from '$lib/store/player';
	import { undoLastGameHistoryEntry } from '$lib/store/gameHistoryRestore';
	import { appSettings } from '$lib/store/appSettings';
	import { playerModalData } from '$lib/store/modal';

	let sourceId: number | null = null;
	let targetId: number | null = null;
	let sourceIndex = 0;
	let amount = 1;
	let applied = false;

	$: sourcePlayer =
		sourceId === null ? undefined : $players.find((player) => player.id === sourceId);
	$: targetPlayer =
		targetId === null ? undefined : $players.find((player) => player.id === targetId);
	$: sourceOrientation =
		sourceId === null || typeof document === 'undefined'
			? null
			: (document
					.querySelector(`[data-player-id="${sourceId}"]`)
					?.getAttribute('data-player-orientation') ?? null);
	$: sourceRotation = getCommanderPopoverRotation(sourceOrientation);
	$: partnerMode = sourceId === null ? false : isPartnerModeEnabledForPlayer(sourceId);
	$: currentDamage =
		targetId === null || sourceId === null
			? 0
			: getCommanderDamageSourceValue(targetPlayer, sourceId, sourceIndex, $players.length);

	const adjust = (delta: number) => {
		amount = Math.max(1, Math.min(999, amount + delta));
	};

	const apply = () => {
		if (sourceId === null || targetId === null) return;
		applyCommanderCombatDamage(targetId, sourceId, amount, sourceIndex);
		applied = true;
	};

	const undo = () => {
		if (!applied) return;
		if (undoLastGameHistoryEntry()) applied = false;
	};

	const close = () => {
		sourceId = null;
		targetId = null;
		applied = false;
		amount = 1;
		sourceIndex = 0;
	};

	const onEscapeClose = (event: Event) => {
		if (event.type !== 'mtg:close-commander-damage-popover') return;
		if (sourceId !== null && targetId !== null) {
			close();
			const detail = (event as CustomEvent<{ closed: boolean }>).detail;
			if (detail) detail.closed = true;
		}
	};

	$: if (!$appSettings.commanderDragEnabled && sourceId !== null) close();
	$: if ($playerModalData.isOpen && sourceId !== null) close();

	const onDrop = (event: Event) => {
		if (!$appSettings.commanderDragEnabled || $playerModalData.isOpen) return;
		const payload = (event as CustomEvent<{ sourceId: number; targetId: number }>).detail;
		sourceId = payload.sourceId;
		targetId = payload.targetId;
		sourceIndex = 0;
		amount = 1;
		applied = false;
	};

	onMount(() => {
		window.addEventListener(COMMANDER_DRAG_DROP_EVENT, onDrop);
		window.addEventListener('mtg:close-commander-damage-popover', onEscapeClose);
	});
	onDestroy(() => {
		window.removeEventListener(COMMANDER_DRAG_DROP_EVENT, onDrop);
		window.removeEventListener('mtg:close-commander-damage-popover', onEscapeClose);
	});
</script>

{#if sourceId !== null && targetId !== null && !$playerModalData.isOpen}
	<div
		class="fixed left-1/2 top-1/2 z-[2147483001] w-[min(92vw,28rem)] rounded-2xl border-2 border-amber-400/60 bg-neutral-950/95 p-3 text-white shadow-2xl backdrop-blur"
		style:transform={`translate(-50%, -50%) rotate(${sourceRotation}deg)`}
		role="dialog"
		aria-label={$_('commander_damage')}
	>
		<div class="flex items-center justify-between gap-2">
			<div class="min-w-0">
				<div class="text-xs uppercase tracking-wide text-amber-300">{$_('commander_damage')}</div>
				<div class="truncate font-bold">
					{sourcePlayer?.playerName ?? $_('from')}
					<span class="text-amber-300">→</span>
					{targetPlayer?.playerName ?? $_('to')}
				</div>
			</div>
			<button
				type="button"
				class="rounded-full px-3 py-1 text-lg"
				on:click={close}
				aria-label={$_('cancel')}
			>
				×
			</button>
		</div>

		{#if partnerMode}
			<div class="mt-2 flex gap-2">
				<button
					type="button"
					class="flex-1 rounded-lg border px-2 py-1"
					class:border-amber-400={sourceIndex === 0}
					class:bg-amber-400={sourceIndex === 0}
					class:text-black={sourceIndex === 0}
					on:click={() => (sourceIndex = 0)}>{$_('commander_one')}</button
				>
				<button
					type="button"
					class="flex-1 rounded-lg border px-2 py-1"
					class:border-amber-400={sourceIndex === 1}
					class:bg-amber-400={sourceIndex === 1}
					class:text-black={sourceIndex === 1}
					on:click={() => (sourceIndex = 1)}>{$_('commander_two')}</button
				>
			</div>
		{/if}

		<div class="mt-3 flex items-center justify-center gap-2">
			<button
				type="button"
				class="rounded-lg border border-white/20 px-3 py-2"
				on:click={() => adjust(-1)}>−1</button
			>
			<button
				type="button"
				class="rounded-lg border border-white/20 px-3 py-2"
				on:click={() => adjust(1)}>+1</button
			>
			<button
				type="button"
				class="rounded-lg border border-white/20 px-3 py-2"
				on:click={() => adjust(2)}>+2</button
			>
			<button
				type="button"
				class="rounded-lg border border-white/20 px-3 py-2"
				on:click={() => adjust(5)}>+5</button
			>
			<button
				type="button"
				class="rounded-lg border border-white/20 px-3 py-2"
				on:click={() => adjust(10)}>+10</button
			>
		</div>

		<div class="mt-3 flex items-center gap-2">
			<div class="flex-1 text-center">
				<div class="text-xs text-white/60">{$_('apply')}</div>
				<input
					class="w-24 rounded-lg border border-amber-400/40 bg-black px-2 py-2 text-center text-2xl text-white"
					type="number"
					min="1"
					max="999"
					bind:value={amount}
				/>
			</div>
			<div class="flex-1 text-center">
				<div class="text-xs text-white/60">{$_('current_commander_damage')}</div>
				<div class="text-2xl font-bold text-amber-300">{currentDamage}</div>
			</div>
		</div>

		<div class="mt-3 flex gap-2">
			{#if applied}
				<button
					type="button"
					class="flex-1 rounded-lg border border-white/20 px-3 py-2"
					on:click={close}
				>
					{$_('close')}
				</button>
				<button
					type="button"
					class="flex-1 rounded-lg bg-amber-400 px-3 py-2 font-bold text-black"
					on:click={undo}
				>
					{$_('undo')}
				</button>
			{:else}
				<button
					type="button"
					class="flex-1 rounded-lg border border-white/20 px-3 py-2"
					on:click={close}
				>
					{$_('cancel')}
				</button>
				<button
					type="button"
					class="flex-1 rounded-lg bg-amber-400 px-3 py-2 font-bold text-black"
					on:click={apply}
				>
					{$_('apply')}
				</button>
			{/if}
		</div>
	</div>
{/if}
