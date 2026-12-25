<script lang="ts">
	import { scryfallModalData, closeScryfallModal } from '$lib/store/modal';
	import { _ } from 'svelte-i18n';
	import {
		recordAchievementScryfallSearch,
		recordAchievementScryfallRulings,
		recordAchievementScryfallEditions,
		recordAchievementScryfallLegality
	} from '$lib/store/achievements';

	type ScryfallCard = {
		id: string;
		name: string;
		set_name: string;
		artist: string;
		released_at?: string;
		image_uris?: { normal?: string; large?: string; png?: string };
		card_faces?: Array<{ image_uris?: { normal?: string; large?: string; png?: string } }>;
		oracle_text?: string;
		rulings_uri: string;
		prints_search_uri: string;
		legalities?: Record<string, string>;
		prices?: {
			usd?: string | null;
			usd_foil?: string | null;
			eur?: string | null;
			eur_foil?: string | null;
		};
	};

	type Ruling = {
		published_at: string;
		comment: string;
	};

	let query = '';
	let isSearching = false;
	let results: ScryfallCard[] = [];
	let totalCards = 0;
	let searchError = false;

	// Per-card expanded state: 'rulings' | 'printings' | 'legality' | null
	let expandedCard: string | null = null;
	let expandedMode: 'rulings' | 'printings' | 'legality' | null = null;
	let rulings: Ruling[] = [];
	let printings: ScryfallCard[] = [];
	let isLoadingExpanded = false;

	// Fullscreen image overlay
	let fullscreenImageUrl: string | null = null;
	type ScryfallSearchCacheEntry = { results: ScryfallCard[]; totalCards: number };
	const searchCache = new Map<string, ScryfallSearchCacheEntry>();
	const inFlightSearches = new Map<string, Promise<ScryfallSearchCacheEntry>>();
	let lastPrefilledQuery = '';

	$: if (!$scryfallModalData.isOpen) {
		lastPrefilledQuery = '';
	}

	$: if (
		$scryfallModalData.isOpen &&
		$scryfallModalData.query &&
		$scryfallModalData.query !== lastPrefilledQuery
	) {
		lastPrefilledQuery = $scryfallModalData.query;
		query = $scryfallModalData.query;
		void doSearch();
	}

	function getCardImage(card: ScryfallCard): string | null {
		if (card.image_uris?.normal) return card.image_uris.normal;
		if (card.card_faces?.[0]?.image_uris?.normal) return card.card_faces[0].image_uris.normal;
		return null;
	}

	function getLargeCardImage(card: ScryfallCard): string | null {
		if (card.image_uris?.large) return card.image_uris.large;
		if (card.image_uris?.png) return card.image_uris.png;
		if (card.image_uris?.normal) return card.image_uris.normal;
		if (card.card_faces?.[0]?.image_uris?.large) return card.card_faces[0].image_uris.large;
		if (card.card_faces?.[0]?.image_uris?.normal) return card.card_faces[0].image_uris.normal;
		return null;
	}

	async function doSearch() {
		if (!query.trim()) return;
		recordAchievementScryfallSearch();
		const trimmedQuery = query.trim();
		const cacheKey = trimmedQuery.toLowerCase();
		const cached = searchCache.get(cacheKey);
		if (cached) {
			results = cached.results;
			totalCards = cached.totalCards;
			searchError = false;
			isSearching = false;
			await openDefaultExpandedMode();
			return;
		}
		isSearching = true;
		searchError = false;
		results = [];
		totalCards = 0;
		expandedCard = null;
		expandedMode = null;
		rulings = [];
		printings = [];
		try {
			let request = inFlightSearches.get(cacheKey);
			if (!request) {
				request = (async () => {
					const url = `https://api.scryfall.com/cards/search?q=${encodeURIComponent(trimmedQuery)}&unique=cards&order=released&dir=desc`;
					const resp = await fetch(url);
					if (!resp.ok) throw new Error(`Scryfall error ${resp.status}`);
					const data = await resp.json();
					const searchResults = (data.data ?? []) as ScryfallCard[];
					const entry = {
						results: searchResults,
						totalCards: data.total_cards ?? searchResults.length
					};
					searchCache.set(cacheKey, entry);
					return entry;
				})();
				inFlightSearches.set(cacheKey, request);
			}
			const entry = await request;
			results = entry.results;
			totalCards = entry.totalCards;
			await openDefaultExpandedMode();
		} catch {
			searchError = true;
		} finally {
			inFlightSearches.delete(cacheKey);
			isSearching = false;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') {
			e.stopPropagation();
			doSearch();
		}
	}

	async function openRulings(card: ScryfallCard, recordUse = true) {
		if (recordUse) recordAchievementScryfallRulings();
		expandedCard = card.id;
		expandedMode = 'rulings';
		rulings = [];
		printings = [];
		isLoadingExpanded = true;
		try {
			const resp = await fetch(card.rulings_uri);
			if (resp.ok) {
				const data = await resp.json();
				rulings = data.data ?? [];
			}
		} catch {
			// ignore
		} finally {
			isLoadingExpanded = false;
		}
	}

	async function openDefaultExpandedMode() {
		if ($scryfallModalData.openExpandedMode !== 'rulings' || results.length === 0) return;
		await openRulings(results[0], false);
	}

	async function toggleRulings(card: ScryfallCard) {
		if (expandedCard === card.id && expandedMode === 'rulings') {
			expandedCard = null;
			expandedMode = null;
			return;
		}
		await openRulings(card, true);
	}

	async function togglePrintings(card: ScryfallCard) {
		if (expandedCard === card.id && expandedMode === 'printings') {
			expandedCard = null;
			expandedMode = null;
			return;
		}
		recordAchievementScryfallEditions();
		expandedCard = card.id;
		expandedMode = 'printings';
		rulings = [];
		printings = [];
		isLoadingExpanded = true;
		try {
			const printsUrl = new URL(card.prints_search_uri);
			printsUrl.searchParams.set('unique', 'prints');
			const resp = await fetch(printsUrl.toString());
			if (resp.ok) {
				const data = await resp.json();
				printings = data.data ?? [];
			}
		} catch {
			// ignore
		} finally {
			isLoadingExpanded = false;
		}
	}

	function toggleLegality(card: ScryfallCard) {
		if (expandedCard === card.id && expandedMode === 'legality') {
			expandedCard = null;
			expandedMode = null;
			return;
		}
		recordAchievementScryfallLegality();
		expandedCard = card.id;
		expandedMode = 'legality';
		rulings = [];
		printings = [];
	}

	function openFullscreen(card: ScryfallCard) {
		const large = getLargeCardImage(card);
		if (large) fullscreenImageUrl = large;
	}

	function openFullscreenUrl(url: string) {
		fullscreenImageUrl = url;
	}

	function closeFullscreen() {
		fullscreenImageUrl = null;
	}

	function handleBackdropKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
			closeScryfallModal();
		}
	}

	function handleFullscreenKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
			closeFullscreen();
		}
	}
</script>

{#if $scryfallModalData.isOpen}
	<!-- Backdrop -->
	<div
		class="fixed inset-0 z-[300] flex items-center justify-center bg-black/80"
		role="button"
		tabindex="0"
		aria-label={$_('close_modal') || 'Close'}
		on:click={(event) => {
			if (event.target === event.currentTarget) closeScryfallModal();
		}}
		on:keydown={handleBackdropKeydown}
	>
		<!-- Modal panel -->
		<div
			class="relative bg-gray-900 text-white w-full max-w-lg mx-2 rounded-2xl flex flex-col overflow-hidden"
			style="max-height: 90vh;"
			role="dialog"
			aria-modal="true"
		>
			<!-- Close button -->
			<button
				class="absolute right-3 top-3 z-10 text-white text-2xl leading-none"
				on:click={closeScryfallModal}
				on:contextmenu|preventDefault
				draggable="false"
				aria-label={$_('close_modal') || 'Close'}
			>
				✕
			</button>

			<!-- Search bar -->
			<div class="px-4 pt-4 pb-3 flex-shrink-0">
				<div class="bg-gray-800 rounded-xl px-3 py-2 flex items-center gap-2">
					<div class="flex flex-col flex-1 min-w-0">
						<span class="text-xs text-gray-400 leading-none mb-0.5"
							>{$_('search_scryfall_title') || 'Search Scryfall'}</span
						>
						<input
							class="bg-transparent text-white text-lg outline-none w-full placeholder-gray-500"
							placeholder={$_('scryfall_search') || 'Search card name'}
							bind:value={query}
							on:keydown={handleKeydown}
							enterkeyhint="search"
							aria-label={$_('scryfall_search') || 'Search card name'}
						/>
					</div>
					<button
						class="flex-shrink-0 text-2xl"
						on:click={doSearch}
						aria-label={$_('search_scryfall_title') || 'Search'}
					>
						🔍
					</button>
				</div>
			</div>

			<!-- Status line -->
			{#if isSearching}
				<p class="text-center text-sm text-gray-400 py-2 flex-shrink-0">
					{$_('scryfall_searching') || 'Searching Scryfall...'}
				</p>
			{:else if searchError}
				<p class="text-center text-sm text-yellow-400 py-2 px-4 flex-shrink-0">
					{$_('scryfall_search_noresult') ||
						'Scryfall syntax is supported. No result. Offline? Try another search?'}
				</p>
				{#if $scryfallModalData.offlineOracleText}
					<div class="mx-4 mb-3 bg-gray-800 rounded-lg p-3 flex-shrink-0">
						<p class="text-xs text-gray-400 text-center mb-1">
							{$_('scryfall_oracle_text') || 'Oracle Text'}
						</p>
						<hr class="border-gray-700 mb-2" />
						<p class="text-sm text-gray-200 whitespace-pre-line">
							{$scryfallModalData.offlineOracleText}
						</p>
					</div>
				{/if}
				{#if $scryfallModalData.fallbackUrl}
					<a
						class="text-center text-sm text-blue-300 underline py-1 px-4 flex-shrink-0"
						href={$scryfallModalData.fallbackUrl}
						target="_blank"
						rel="noopener noreferrer"
					>
						{$_('open_scryfall_web_search') || 'Open in Scryfall web search'}
					</a>
				{/if}
			{:else if results.length > 0}
				<p class="text-center text-sm text-gray-400 py-1 flex-shrink-0">
					{totalCards}
					{$_('scryfall_results') || 'results'}
				</p>
			{/if}

			<!-- Results list -->
			<div class="overflow-y-auto flex-1 px-3 pb-4 space-y-3">
				{#each results as card (card.id)}
					{@const thumb = getCardImage(card)}
					<div class="bg-gray-800 rounded-xl p-3 flex flex-col gap-2">
						<div class="flex gap-3 items-start">
							<!-- Card info -->
							<div class="flex-1 min-w-0">
								<div class="text-base font-bold leading-tight">{card.name}</div>
								<div class="text-sm text-gray-300">{card.set_name}</div>
								<div class="text-sm text-gray-400">{card.artist}</div>
								<div class="text-xs text-gray-500 mt-0.5">© Wizards of the Coast</div>
								<!-- Prices -->
								{#if card.prices && (card.prices.usd || card.prices.eur)}
									<div class="text-xs text-gray-300 mt-1 leading-snug">
										<span>
											{#if card.prices.usd}${card.prices.usd}
											{/if}{#if card.prices.usd && card.prices.eur}
												|
											{/if}{#if card.prices.eur}{card.prices.eur} €{/if}
										</span>
										{#if card.prices.usd_foil || card.prices.eur_foil}
											<span class="ml-1 text-gray-400">
												{$_('scryfall_foil') || 'Foil'}:
												{#if card.prices.usd_foil}${card.prices.usd_foil}
												{/if}{#if card.prices.usd_foil && card.prices.eur_foil}
													|
												{/if}{#if card.prices.eur_foil}{card.prices.eur_foil} €{/if}
											</span>
										{/if}
									</div>
								{/if}
								<!-- Rulings / Printings / Legality buttons -->
								<div class="flex gap-2 mt-2 flex-wrap">
									<button
										class="px-3 py-1 rounded-full text-sm font-medium border border-gray-600 bg-gray-700 hover:bg-gray-600 transition-colors"
										class:bg-blue-700={expandedCard === card.id && expandedMode === 'rulings'}
										class:border-blue-500={expandedCard === card.id && expandedMode === 'rulings'}
										on:click={() => toggleRulings(card)}
									>
										{$_('scryfall_rulings') || 'Rulings'}
									</button>
									<button
										class="px-3 py-1 rounded-full text-sm font-medium border border-gray-600 bg-gray-700 hover:bg-gray-600 transition-colors"
										class:bg-blue-700={expandedCard === card.id && expandedMode === 'printings'}
										class:border-blue-500={expandedCard === card.id && expandedMode === 'printings'}
										on:click={() => togglePrintings(card)}
									>
										{$_('scryfall_printings') || 'Printings'}
									</button>
									<button
										class="px-3 py-1 rounded-full text-sm font-medium border border-gray-600 bg-gray-700 hover:bg-gray-600 transition-colors"
										class:bg-blue-700={expandedCard === card.id && expandedMode === 'legality'}
										class:border-blue-500={expandedCard === card.id && expandedMode === 'legality'}
										on:click={() => toggleLegality(card)}
									>
										{$_('scryfall_legality') || 'Legality'}
									</button>
								</div>
							</div>
							<!-- Card thumbnail -->
							{#if thumb}
								<button
									class="flex-shrink-0 w-20 rounded-lg overflow-hidden focus:outline-none"
									on:click={() => openFullscreen(card)}
									title={$_('scryfall_fullscreen') || 'View fullscreen'}
									aria-label={$_('scryfall_fullscreen') || 'View fullscreen'}
								>
									<img
										src={thumb}
										alt={card.name}
										class="w-full h-auto object-cover"
										loading="lazy"
									/>
								</button>
							{/if}
						</div>

						<!-- Expanded rulings/printings/legality panel -->
						{#if expandedCard === card.id}
							<div class="mt-1">
								{#if isLoadingExpanded}
									<p class="text-xs text-gray-400 text-center py-2">
										{$_('scryfall_loading') || 'Loading...'}
									</p>
								{:else if expandedMode === 'rulings'}
									{#if card.oracle_text}
										<div class="bg-gray-900 rounded-lg p-2 mb-2">
											<p class="text-xs text-gray-400 text-center mb-1">
												{$_('scryfall_oracle_text') || 'Oracle Text'}
											</p>
											<hr class="border-gray-700 mb-1" />
											<p class="text-sm text-gray-200 whitespace-pre-line">{card.oracle_text}</p>
										</div>
									{/if}
									{#each rulings as ruling}
										<div class="bg-gray-900 rounded-lg p-2 mb-2">
											<p class="text-xs text-gray-400 text-center mb-1">
												{$_('scryfall_ruling') || 'Ruling'} ({ruling.published_at})
											</p>
											<hr class="border-gray-700 mb-1" />
											<p class="text-sm text-gray-200">{ruling.comment}</p>
										</div>
									{/each}
									{#if !card.oracle_text && rulings.length === 0}
										<p class="text-xs text-gray-400 text-center py-1">
											{$_('scryfall_no_rulings') || 'No rulings available.'}
										</p>
									{/if}
								{:else if expandedMode === 'printings'}
									<div class="grid grid-cols-3 gap-2">
										{#each printings as printing}
											{@const pThumb = getCardImage(printing)}
											{#if pThumb}
												<button
													class="rounded-lg overflow-hidden focus:outline-none"
													on:click={() => {
														const large = getLargeCardImage(printing);
														if (large) openFullscreenUrl(large);
													}}
													title={printing.set_name}
													aria-label={printing.set_name}
												>
													<img
														src={pThumb}
														alt={printing.name}
														class="w-full h-auto object-cover"
														loading="lazy"
													/>
												</button>
											{/if}
										{/each}
									</div>
									{#if printings.length === 0}
										<p class="text-xs text-gray-400 text-center py-1">
											{$_('scryfall_no_printings') || 'No other printings found.'}
										</p>
									{/if}
								{:else if expandedMode === 'legality'}
									{#if card.legalities && Object.keys(card.legalities).length > 0}
										<div class="space-y-1">
											{#each Object.entries(card.legalities) as [format, status]}
												<div class="flex items-center gap-2">
													<span
														class="inline-block px-2 py-0.5 rounded text-xs font-bold uppercase min-w-[80px] text-center text-white"
														class:bg-green-600={status === 'legal'}
														class:bg-red-600={status === 'not_legal'}
														class:bg-yellow-600={status === 'restricted'}
														class:bg-orange-700={status === 'banned'}
													>
														{#if status === 'legal'}
															{$_('scryfall_legal') || 'Legal'}
														{:else if status === 'not_legal'}
															{$_('scryfall_not_legal') || 'Not Legal'}
														{:else if status === 'restricted'}
															{$_('scryfall_restricted') || 'Restricted'}
														{:else if status === 'banned'}
															{$_('scryfall_banned') || 'Banned'}
														{:else}
															{status}
														{/if}
													</span>
													<span class="text-sm text-gray-200 capitalize"
														>{format.replace(/_/g, ' ')}</span
													>
												</div>
											{/each}
										</div>
									{:else}
										<p class="text-xs text-gray-400 text-center py-1">
											{$_('scryfall_no_legality') || 'No legality data available.'}
										</p>
									{/if}
								{/if}
							</div>
						{/if}
					</div>
				{/each}
			</div>
		</div>
	</div>

	<!-- Fullscreen image overlay -->
	{#if fullscreenImageUrl}
		<div
			class="fixed inset-0 z-[400] flex items-center justify-center bg-black/90"
			role="button"
			tabindex="0"
			aria-label={$_('close_modal') || 'Close'}
			on:click={closeFullscreen}
			on:keydown={handleFullscreenKeydown}
		>
			<button
				class="absolute top-4 right-4 text-white text-3xl z-10 leading-none"
				on:click={closeFullscreen}
				aria-label={$_('close_modal') || 'Close'}
			>
				❌
			</button>
			<img
				src={fullscreenImageUrl}
				alt="Card fullscreen"
				class="max-h-[90vh] max-w-[90vw] rounded-xl object-contain"
			/>
		</div>
	{/if}
{/if}
