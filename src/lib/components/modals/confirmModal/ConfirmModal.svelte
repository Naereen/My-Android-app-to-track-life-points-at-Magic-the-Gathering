<script lang="ts">
	import { confirmModalData, respondConfirm } from '$lib/store/modal';
	import X from '$lib/assets/icons/X.svelte';
	import Crown from '$lib/assets/icons/Crown.svelte';
	import { players } from '$lib/store/player';
	import { appSettings } from '$lib/store/appSettings';
	import { _ } from 'svelte-i18n';
	import { formatLifeTotalLabel } from '$lib/utils/lifeTotal';

	export let confirmText = $_('confirm_modal');
	export let cancelText = $_('cancel_modal');

	let checkboxValues: boolean[] = [];
	let radioValue: number = 0;
	let winnerRadioValue: number = 0;
	let previousIsOpen = false;
	let previousWinnerRadioValue = -1;

	// Reset checkbox and radio values only when modal transitions from closed to open
	$: if ($confirmModalData.isOpen && !previousIsOpen) {
		const labels = $confirmModalData.checkboxLabel;
		const def = $confirmModalData.checkboxDefaultValue;
		if (Array.isArray(labels)) {
			const defs = Array.isArray(def) ? def : [];
			checkboxValues = labels.map((_, i) => defs[i] ?? false);
		} else {
			checkboxValues = [Array.isArray(def) ? (def[0] ?? false) : (def ?? false)];
		}
		radioValue = $confirmModalData.radioDefaultValue ?? 0;
		winnerRadioValue = $confirmModalData.winnerRadioDefaultValue ?? 0;
		previousWinnerRadioValue = winnerRadioValue;
		previousIsOpen = true;
	} else if (!$confirmModalData.isOpen) {
		previousIsOpen = false;
		previousWinnerRadioValue = -1;
	}

	$: if (
		$confirmModalData.isOpen &&
		$confirmModalData.winnerRadioOptions &&
		$confirmModalData.winnerRadioOptions.length > 0 &&
		winnerRadioValue !== previousWinnerRadioValue
	) {
		previousWinnerRadioValue = winnerRadioValue;
		if ($confirmModalData.radioOptions?.length === 3) {
			if (winnerRadioValue === 0) radioValue = 1;
			else if (winnerRadioValue === 1) radioValue = 0;
			else radioValue = 2;
		}
	}

	/**
	 * Returns checkbox payload in the shape expected by confirm modal consumers.
	 * Multi-checkbox mode returns `boolean[]`, single-checkbox mode returns `boolean`.
	 * @returns {unknown} Result produced by getCheckboxValue.
	 * @throws {Error} Propagates runtime errors from dependent browser, network, or store APIs.
	 */
	function getCheckboxValue() {
		return Array.isArray($confirmModalData.checkboxLabel)
			? checkboxValues
			: (checkboxValues[0] ?? false);
	}

	const confirmReset = (
		shuffleSeats: boolean,
		clearProfiles: boolean,
		randomizeProfiles: boolean = false
	) => {
		respondConfirm(
			true,
			[false, shuffleSeats, clearProfiles, randomizeProfiles],
			radioValue,
			winnerRadioValue
		);
	};

	$: resetTitle = String($_('reset_game_restart_title') || 'Restart game');
	$: touchWinnerLabel = String(
		$_('reset_game_touch_winner_optional') || 'Touch the winner (optional)'
	);
	$: resetLifeDescription = String(
		$_('reset_game_reset_life_continue') || 'This resets life totals to {life}. Continue?'
	).replace('{life}', formatLifeTotalLabel($appSettings.startingLifeTotal));
	$: resetActionLabel = String($_('reset') || 'Reset');
	$: shuffleActionLabel = String(
		$_('reset_player_profiles_checkbox_plus_randomize_seats') || 'Reset and randomize player seats'
	);
	$: clearProfilesActionLabel = String(
		$_('reset_player_profiles_checkbox_plus_clear_profile') || 'Reset and clear player profiles'
	);
	$: randomizeProfilesActionLabel = String(
		$_('reset_player_profiles_checkbox_plus_random_profiles') ||
			'Reset with random Planeswalker profiles'
	);
	$: cancelActionLabel = cancelText;
	$: resetPlayerCount =
		$confirmModalData.winnerRadioOptions && $confirmModalData.winnerRadioOptions.length > 0
			? $confirmModalData.winnerRadioOptions.length - 1
			: 0;
</script>

{#if $confirmModalData.isOpen}
	<div
		class="fixed inset-0 z-[200] flex items-center justify-center bg-black/75"
		on:click={(event) => {
			if (event.target === event.currentTarget) {
				respondConfirm(false, getCheckboxValue(), radioValue, winnerRadioValue);
			}
		}}
		role="button"
		aria-label="close dialog"
		tabindex="0"
		on:keydown={(e) => {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				respondConfirm(false, getCheckboxValue(), radioValue, winnerRadioValue);
			}
		}}
	>
		<div
			role="dialog"
			aria-modal="true"
			class={$confirmModalData.winnerRadioOptions
				? 'relative flex max-h-[92dvh] w-full flex-col overflow-y-auto rounded-t-3xl bg-gray-950 text-white shadow-2xl sm:w-[min(92vw,680px)] sm:rounded-3xl'
				: 'relative flex max-h-[92dvh] w-11/12 max-w-[85%] flex-col items-center justify-center rounded-2xl bg-white p-5 text-black sm:max-w-[680px]'}
		>
			{#if $confirmModalData.winnerRadioOptions}
				<div class="px-5 pb-3 pt-6 text-left sm:px-8 sm:pt-8">
					<h2 class="pr-12 text-2xl font-bold text-white">{resetTitle}</h2>
					<p class="mt-1 text-base text-gray-300">{touchWinnerLabel}</p>
				</div>

				<div class="grid grid-cols-2 gap-3 px-5 sm:px-8">
					{#each $players.slice(0, resetPlayerCount) as player, i (player.id)}
						<button
							type="button"
							class="flex min-h-[72px] items-center justify-between rounded-xl border px-4 py-3 text-left transition-all"
							class:border-green-300={winnerRadioValue === i}
							class:bg-green-500={winnerRadioValue === i}
							class:text-white={winnerRadioValue === i}
							class:ring-2={winnerRadioValue === i}
							class:ring-green-200={winnerRadioValue === i}
							class:border-gray-600={winnerRadioValue !== i}
							class:bg-gray-800={winnerRadioValue !== i}
							class:text-gray-100={winnerRadioValue !== i}
							on:click={() => (winnerRadioValue = i)}
							aria-pressed={winnerRadioValue === i}
						>
							<span class="min-w-0 truncate text-base font-semibold">{player.playerName}</span>
							{#if winnerRadioValue === i}
								<Crown />
							{/if}
							<span class="ml-3 flex items-center gap-1 text-xl font-bold">
								{formatLifeTotalLabel(player.lifeTotal)}
							</span>
						</button>
					{/each}

					<button
						type="button"
						class="col-span-2 flex min-h-[58px] items-center justify-center gap-2 rounded-xl border text-base font-semibold transition-all"
						class:border-purple-300={winnerRadioValue === resetPlayerCount}
						class:bg-purple-900={winnerRadioValue === resetPlayerCount}
						class:text-white={winnerRadioValue === resetPlayerCount}
						class:ring-2={winnerRadioValue === resetPlayerCount}
						class:ring-purple-200={winnerRadioValue === resetPlayerCount}
						class:border-gray-600={winnerRadioValue !== resetPlayerCount}
						class:bg-gray-800={winnerRadioValue !== resetPlayerCount}
						class:text-gray-100={winnerRadioValue !== resetPlayerCount}
						on:click={() => (winnerRadioValue = resetPlayerCount)}
						aria-pressed={winnerRadioValue === resetPlayerCount}
					>
						<span aria-hidden="true">🤝</span>
						<span
							>{$confirmModalData.winnerRadioOptions[resetPlayerCount] ||
								$_('reset_game_draw') ||
								'Draw'}</span
						>
					</button>
				</div>

				{#if $confirmModalData.radioOptions && $confirmModalData.radioOptions.length > 0}
					<div class="mt-4 px-5 sm:px-8">
						<p class="mb-2 text-xl font-semibold text-gray-300">
							{$confirmModalData.radioGroupLabel}
						</p>
						<div class="grid grid-cols-3 gap-2">
							{#each $confirmModalData.radioOptions as option, i}
								<button
									type="button"
									class="min-h-[48px] rounded-lg border px-2 py-2 text-xs font-semibold sm:text-sm"
									class:border-emerald-400={radioValue === i}
									class:bg-emerald-600={radioValue === i}
									class:text-white={radioValue === i}
									class:border-gray-600={radioValue !== i}
									class:bg-gray-900={radioValue !== i}
									class:text-gray-300={radioValue !== i}
									on:click={() => (radioValue = i)}
								>
									{option}
								</button>
							{/each}
						</div>
					</div>
				{/if}

				<p class="px-5 pb-3 pt-5 text-left text-base leading-snug text-gray-200 sm:px-8">
					{resetLifeDescription}
				</p>

				<div class="flex flex-col gap-3 px-5 pb-5 sm:px-8">
					<button
						type="button"
						class="min-h-[42px] rounded-xl bg-emerald-700 px-4 text-lg font-bold text-white shadow-lg hover:bg-emerald-600"
						on:click={() => confirmReset(false, false)}
					>
						↻ {resetActionLabel}
					</button>
					<button
						type="button"
						class="min-h-[42px] rounded-xl bg-slate-700 px-4 text-base font-bold text-white shadow-lg hover:bg-slate-600"
						on:click={() => confirmReset(true, false)}
					>
						⇄ {shuffleActionLabel}
					</button>
					<button
						type="button"
						class="min-h-[42px] rounded-xl bg-slate-800 px-4 text-base font-bold text-white shadow-lg hover:bg-slate-700"
						on:click={() => confirmReset(false, true)}
					>
						⌫ {clearProfilesActionLabel}
					</button>
					<button
						type="button"
						class="min-h-[42px] rounded-xl bg-orange-800 px-4 text-base font-bold text-white shadow-lg hover:bg-orange-700"
						on:click={() => confirmReset(false, false, true)}
					>
						🎲 {randomizeProfilesActionLabel}
					</button>
					<button
						type="button"
						class="min-h-[42px] rounded-xl border border-gray-600 bg-gray-900 px-4 text-lg font-bold text-gray-100"
						on:click={() => respondConfirm(false, getCheckboxValue(), radioValue, winnerRadioValue)}
					>
						× {cancelActionLabel}
					</button>
				</div>
			{:else}
				<button
					class="absolute right-3 top-3"
					on:click={() => respondConfirm(false, getCheckboxValue(), radioValue, winnerRadioValue)}
					on:contextmenu|preventDefault
					draggable="false"><X /></button
				>
				<div class="max-w-[120%] p-5 text-center">
					<p class="mb-4 text-xl font-bold">{$confirmModalData.message}</p>
					{#if $confirmModalData.checkboxLabel}
						{#if Array.isArray($confirmModalData.checkboxLabel)}
							<div class="mb-4 flex flex-col items-start gap-2">
								{#each $confirmModalData.checkboxLabel as label, i}
									<div class="flex items-center gap-2">
										<input
											type="checkbox"
											id={'confirm-checkbox-' + i}
											bind:checked={checkboxValues[i]}
										/>
										<label for={'confirm-checkbox-' + i} class="text-sm">{label}</label>
									</div>
								{/each}
							</div>
						{:else}
							<div class="mb-4 flex items-center justify-center gap-2">
								<input type="checkbox" id="confirm-checkbox" bind:checked={checkboxValues[0]} />
								<label for="confirm-checkbox" class="text-sm"
									>{$confirmModalData.checkboxLabel}</label
								>
							</div>
						{/if}
					{/if}
					{#if $confirmModalData.radioOptions && $confirmModalData.radioOptions.length > 0}
						<div class="mb-4 flex flex-col items-start gap-2">
							{#if $confirmModalData.radioGroupLabel}
								<p class="text-sm font-semibold">{$confirmModalData.radioGroupLabel}</p>
							{/if}
							{#each $confirmModalData.radioOptions as option, i}
								<div class="flex items-center gap-2">
									<input
										type="radio"
										id={'confirm-radio-' + i}
										name="confirm-radio-group"
										value={i}
										bind:group={radioValue}
									/>
									<label for={'confirm-radio-' + i} class="text-sm">{option}</label>
								</div>
							{/each}
						</div>
					{/if}
					<div class="flex gap-4 justify-center">
						<button
							class="px-4 py-2 rounded-lg text-lg bg-gray-200"
							on:click={() =>
								respondConfirm(false, getCheckboxValue(), radioValue, winnerRadioValue)}
							>{cancelText}</button
						>
						<button
							class="px-4 py-2 rounded-lg text-lg bg-cyan-600 text-white"
							on:click={() =>
								respondConfirm(true, getCheckboxValue(), radioValue, winnerRadioValue)}
							>{confirmText}</button
						>
					</div>
				</div>
			{/if}
		</div>
	</div>
{/if}
