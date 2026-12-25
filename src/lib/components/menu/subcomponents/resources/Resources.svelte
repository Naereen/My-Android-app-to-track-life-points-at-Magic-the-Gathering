<script>
	import Arrow from '$lib/assets/icons/Arrow.svelte';
	import { appSettings } from '$lib/store/appSettings';
	import { toggleIsMenuOpen } from '$lib/store/appState';
	import { resetResources } from '$lib/store/resources';
	import ManaCounter from './subcomponents/manaCounter/ManaCounter.svelte';
	import { _ } from 'svelte-i18n';
	import { haptic } from '$lib/utils/haptics';

	$: innerHeight = 0;

	// This menu groups all resource-like counters together because they share the same
	// increment/decrement pattern even though their gameplay meaning differs.
</script>

<svelte:window bind:innerHeight />

<div
	class="w-full overflow-scroll scrollbar-hidden h-full"
	style="max-height: {innerHeight -
		($appSettings.playerCount >= 5 ? 110 : 80)}px; font-size: 1.2rem;"
>
	<div class="flex flex-col">
		<div
			class="w-full text-center flex px-4 flex-col justify-between items-center my-4 py-2 sticky top-[-1px] bg-black z-10"
		>
			<!-- Keep the title bar pinned so long lists stay readable while scrolling. -->
			<button
				on:click={() => toggleIsMenuOpen('')}
				on:contextmenu|preventDefault
				draggable="false"
				use:haptic={100}
				class="text-white absolute left-0 pl-4"
			>
				<Arrow />
			</button>
			<span class="text-white text-center text-3xl ml-4">{$_('mana_counter')}</span>
		</div>

		<div class="flex flex-col">
			<div class="w-full text-center text-white flex flex-col items-center">
				<div class="w-2/4 flex justify-center">
					<ul class="w-full flex flex-col gap-2">
						<ManaCounter type="white" />
						<ManaCounter type="blue" />
						<ManaCounter type="black" />
						<ManaCounter type="red" />
						<ManaCounter type="green" />
						<ManaCounter type="waste" />
					</ul>
				</div>
			</div>

			<hr class="border-gray-700 mx-4 mb-1 mt-4 mb-4" />

			<div class="w-full text-center text-white my-2 flex flex-col items-center">
				<span class="text-white text-center text-3xl ml-4">{$_('storm_counter')}</span>
				<div class="w-2/4 flex justify-center">
					<ul class="w-full">
						<ManaCounter type="storm" />
					</ul>
				</div>
			</div>
			<div class="flex justify-center gap-2 py-2">
				<!-- Close and clear are separate because clearing resources is destructive. -->
				<button
					type="button"
					on:click={() => toggleIsMenuOpen('')}
					use:haptic={100}
					on:contextmenu|preventDefault
					draggable="false"
					class="no-longpress h-12 w-42 whitespace-nowrap rounded-md border border-gray-500 bg-[#2d2f30] px-3"
				>
					{$_('close')} ❌
				</button>
				<button
					type="button"
					on:click={resetResources}
					use:haptic={100}
					on:contextmenu|preventDefault
					draggable="false"
					class="no-longpress h-12 w-42 whitespace-nowrap rounded-md border border-red-500 bg-[#2d2f30] px-3"
				>
					{$_('clear')} 🗑️
				</button>
			</div>
		</div>
	</div>
</div>
