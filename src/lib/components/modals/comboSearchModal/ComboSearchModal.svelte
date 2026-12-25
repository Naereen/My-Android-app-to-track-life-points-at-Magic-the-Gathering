<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { _ } from 'svelte-i18n';
	import { closeComboSearchModal, comboSearchModalData } from '$lib/store/modal';
	import { appSettings } from '$lib/store/appSettings';
	import { optimize } from '$lib/utils';
	import {
		buildCommanderSpellbookSearchUrl,
		ComboSearchCache,
		ComboSearchError,
		CommanderSpellbookProvider,
		type ComboResult
	} from '$lib/utils/comboSearch';

	const provider = new CommanderSpellbookProvider();
	const cache = new ComboSearchCache();
	const colorOptions = ['W', 'U', 'B', 'R', 'G', 'C'];
	const manaSymbolImages: Record<string, string> = {
		W: 'white-mana-symbol.webp',
		U: 'blue-mana-symbol.webp',
		B: 'black-mana-symbol.webp',
		R: 'red-mana-symbol.webp',
		G: 'green-mana-symbol.webp',
		C: 'waste-mana-symbol.webp'
	};

	let query = '';
	let selectedColors: string[] = [];
	let results: ComboResult[] = [];
	let isSearching = false;
	let hasSearched = false;
	let error: ComboSearchError | null = null;
	let expandedId: string | null = null;
	let debounceTimer: ReturnType<typeof setTimeout> | null = null;
	let activeController: AbortController | null = null;

	const examples = ['Marwyn', 'Kiki-Jiki', "Painter's Servant", 'Demonic Consultation'];

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') closeComboSearchModal();
	}

	onMount(() => window.addEventListener('keydown', handleKeydown));
	onDestroy(() => {
		window.removeEventListener('keydown', handleKeydown);
		if (debounceTimer) clearTimeout(debounceTimer);
		activeController?.abort();
	});

	function clearSearch() {
		if (debounceTimer) clearTimeout(debounceTimer);
		activeController?.abort();
		query = '';
		results = [];
		error = null;
		hasSearched = false;
		isSearching = false;
		expandedId = null;
	}

	function chooseExample(example: string) {
		query = example;
		scheduleSearch();
	}

	function toggleColor(color: string) {
		selectedColors = selectedColors.includes(color)
			? selectedColors.filter((item) => item !== color)
			: [...selectedColors, color];
		if (query.trim()) scheduleSearch();
	}

	function scheduleSearch() {
		if (debounceTimer) clearTimeout(debounceTimer);
		activeController?.abort();
		results = [];
		error = null;
		debounceTimer = setTimeout(() => doSearch(), 350);
	}

	function getRelayProxyBasePath(): string | undefined {
		if (!$appSettings.isStreamMode) return undefined;
		const rawUrl = $appSettings.remoteServerUrl.trim();
		if (!rawUrl) return undefined;
		try {
			const url = new URL(rawUrl);
			if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined;
			return `${rawUrl.replace(/\/+$/, '')}/api/commander-spellbook`;
		} catch {
			return undefined;
		}
	}

	async function doSearch() {
		const trimmed = query.trim();
		if (!trimmed) {
			clearSearch();
			return;
		}

		activeController?.abort();
		activeController = new AbortController();
		const controller = activeController;
		hasSearched = true;
		isSearching = true;
		error = null;

		const cached = cache.get('commander-spellbook', trimmed, selectedColors);
		if (cached) {
			results = cached.items;
			isSearching = false;
			return;
		}

		try {
			const response = await provider.search(trimmed, {
				colors: selectedColors,
				signal: controller.signal,
				basePath: getRelayProxyBasePath()
			});
			if (controller !== activeController) return;
			results = response.items;
			cache.set('commander-spellbook', trimmed, selectedColors, response);
		} catch (caught) {
			if (controller !== activeController) return;
			error =
				caught instanceof ComboSearchError
					? caught
					: new ComboSearchError('network', 'Could not reach Commander Spellbook');
			results = [];
		} finally {
			if (controller === activeController) isSearching = false;
		}
	}

	function toggleExpanded(id: string) {
		expandedId = expandedId === id ? null : id;
	}

	function scryfallCardUrl(card: string): string {
		return `https://scryfall.com/search?q=${encodeURIComponent(`!"${card}"`)}`;
	}

	function fallbackUrl(): string {
		return buildCommanderSpellbookSearchUrl(query, selectedColors);
	}
</script>

{#if $comboSearchModalData.isOpen}
	<div
		class="fixed inset-0 z-[300] flex items-center justify-center bg-black/80"
		role="button"
		tabindex="0"
		aria-label={$_('close_modal') || 'Close'}
		on:click={(event) => {
			if (event.target === event.currentTarget) closeComboSearchModal();
		}}
		on:keydown={handleKeydown}
	>
		<div
			class="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-gray-900 text-white mx-2"
			role="dialog"
			aria-modal="true"
			aria-labelledby="combo-search-title"
		>
			<button
				class="absolute right-3 top-3 z-10 text-2xl leading-none text-white"
				on:click={closeComboSearchModal}
				on:contextmenu|preventDefault
				draggable="false"
				aria-label={$_('close_modal') || 'Close'}
			>
				✕
			</button>

			<div class="border-b border-gray-700 px-4 pb-3 pt-4">
				<h2 id="combo-search-title" class="pr-10 text-lg font-semibold">
					{$_('combo_search_title') || 'Search MTG combos'}
				</h2>
				<div class="mt-3 flex gap-2">
					<input
						class="min-w-0 flex-1 rounded-xl border border-gray-700 bg-gray-800 px-3 py-2 text-white outline-none focus:border-violet-400"
						bind:value={query}
						on:input={scheduleSearch}
						on:keydown={(event) => {
							if (event.key === 'Enter') {
								event.preventDefault();
								if (debounceTimer) clearTimeout(debounceTimer);
								doSearch();
							}
						}}
						placeholder={$_('combo_search_placeholder') || 'Search card names or combo text'}
						aria-label={$_('combo_search_placeholder') || 'Search combos'}
					/>
					{#if query}
						<button
							class="rounded-xl bg-gray-700 px-3 text-sm hover:bg-gray-600"
							on:click={clearSearch}
							aria-label={$_('combo_search_clear') || 'Clear search'}
						>
							{$_('combo_search_clear') || 'Clear'}
						</button>
					{/if}
				</div>

				<div
					class="mt-3 flex flex-wrap gap-2"
					aria-label={$_('combo_search_colors') || 'Color identity'}
				>
					{#each colorOptions as color}
						<button
							class="flex h-10 w-10 items-center justify-center rounded-full border transition-colors"
							class:border-violet-400={selectedColors.includes(color)}
							class:bg-violet-700={selectedColors.includes(color)}
							class:border-gray-600={!selectedColors.includes(color)}
							class:bg-gray-800={!selectedColors.includes(color)}
							on:click={() => toggleColor(color)}
							aria-pressed={selectedColors.includes(color)}
							title={$_(`combo_color_${color.toLowerCase()}`) || color}
						>
							<img
								src={optimize(manaSymbolImages[color])}
								alt={$_(`combo_color_${color.toLowerCase()}`) || color}
								class="h-7 w-7"
								draggable="false"
							/>
						</button>
					{/each}
				</div>
			</div>

			<div class="min-h-0 flex-1 overflow-y-auto p-4">
				{#if isSearching}
					<div class="flex items-center justify-center py-10 text-gray-300" role="status">
						<span class="mr-2 animate-pulse">⏳</span>
						{$_('combo_search_loading') || 'Searching combos...'}
					</div>
				{:else if error}
					<div class="rounded-xl border border-red-700 bg-red-950/50 p-4">
						<p class="font-semibold">
							{error.code === 'offline'
								? $_('combo_search_offline') || 'You appear to be offline.'
								: error.code === 'rate-limit'
									? $_('combo_search_rate_limit') || 'The combo service is temporarily busy.'
									: $_('combo_search_error') || 'Could not reach Commander Spellbook.'}
						</p>
						<div class="mt-3 flex flex-wrap gap-2">
							<button
								class="rounded-lg bg-violet-700 px-3 py-2 text-sm hover:bg-violet-600"
								on:click={doSearch}
							>
								{$_('combo_search_retry') || 'Retry'}
							</button>
							<a
								class="rounded-lg bg-gray-700 px-3 py-2 text-sm hover:bg-gray-600"
								href={fallbackUrl()}
								target="_blank"
								rel="noopener noreferrer"
							>
								{$_('combo_search_open_fallback') || 'Open in Commander Spellbook'}
							</a>
						</div>
					</div>
				{:else if !hasSearched}
					<div class="py-5 text-center">
						<p class="text-sm text-gray-400">
							{$_('combo_search_idle') || 'Search by card name, text, or color identity.'}
						</p>
						<div class="mt-4 flex flex-wrap justify-center gap-2">
							{#each examples as example}
								<button
									class="rounded-full border border-gray-600 px-3 py-2 text-sm hover:bg-gray-800"
									on:click={() => chooseExample(example)}
								>
									{example}
								</button>
							{/each}
						</div>
					</div>
				{:else if results.length === 0}
					<div class="py-10 text-center text-gray-400">
						{$_('combo_search_empty') || 'No combos found.'}
					</div>
				{:else}
					<div class="mb-3 text-sm text-gray-400">
						{results.length}
						{$_('combo_search_results') || 'results'}
					</div>
					<div class="space-y-3">
						{#each results as combo (combo.id)}
							<article class="overflow-hidden rounded-xl border border-gray-700 bg-gray-800">
								<button
									class="w-full px-4 py-3 text-left"
									on:click={() => toggleExpanded(combo.id)}
									aria-expanded={expandedId === combo.id}
								>
									<div class="flex items-start justify-between gap-3">
										<div class="font-semibold">
											{combo.cards.join(' + ') || $_('combo_search_unknown_cards') || 'Combo'}
										</div>
										<span class="text-gray-400">{expandedId === combo.id ? '▲' : '▼'}</span>
									</div>
									{#if combo.results.length > 0}
										<div class="mt-2 text-sm text-emerald-300">
											{combo.results.join(' · ')}
										</div>
									{/if}
								</button>

								{#if expandedId === combo.id}
									<div class="border-t border-gray-700 px-4 py-3 text-sm">
										{#if combo.cards.length > 0}
											<section>
												<h3 class="font-semibold text-gray-300">
													{$_('combo_search_cards') || 'Cards'}
												</h3>
												<div class="mt-1 flex flex-wrap gap-2">
													{#each combo.cards as card}
														<a
															class="rounded-full bg-gray-700 px-2 py-1 hover:bg-gray-600"
															href={scryfallCardUrl(card)}
															target="_blank"
															rel="noopener noreferrer"
														>
															{card}
														</a>
													{/each}
												</div>
											</section>
										{/if}
										{#if combo.manaNeeded}
											<p class="mt-3">
												<strong>{$_('combo_search_mana') || 'Mana'}:</strong>
												{combo.manaNeeded}
											</p>
										{/if}
										{#if combo.prerequisites.length > 0}
											<section class="mt-3">
												<h3 class="font-semibold text-gray-300">
													{$_('combo_search_prerequisites') || 'Prerequisites'}
												</h3>
												<ul class="mt-1 list-disc pl-5 text-gray-200">
													{#each combo.prerequisites as prerequisite}
														<li>{prerequisite}</li>
													{/each}
												</ul>
											</section>
										{/if}
										{#if combo.steps.length > 0}
											<section class="mt-3">
												<h3 class="font-semibold text-gray-300">
													{$_('combo_search_steps') || 'Steps'}
												</h3>
												<ol class="mt-1 list-decimal pl-5 text-gray-200">
													{#each combo.steps as step}
														<li>{step}</li>
													{/each}
												</ol>
											</section>
										{/if}
										{#if combo.results.length > 0}
											<section class="mt-3">
												<h3 class="font-semibold text-gray-300">
													{$_('combo_search_results_label') || 'Results'}
												</h3>
												<ul class="mt-1 list-disc pl-5 text-emerald-200">
													{#each combo.results as result}
														<li>{result}</li>
													{/each}
												</ul>
											</section>
										{/if}
										<a
											class="mt-4 inline-block rounded-lg bg-violet-700 px-3 py-2 font-medium hover:bg-violet-600"
											href={combo.url}
											target="_blank"
											rel="noopener noreferrer"
										>
											{$_('combo_search_view_source') || 'View on Commander Spellbook'}
										</a>
									</div>
								{/if}
							</article>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}
