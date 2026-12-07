<script lang="ts">
	import { _ } from 'svelte-i18n';
	import { roturierShowcase } from '$lib/store/roturierShowcase';
	import { appState, getRoturierRecolteTitleKey } from '$lib/store/appState';
	import { fetchCardArtBySetCollector } from '$lib/utils/scryfall';

	const cacheKeyPrefix = 'roturier-card-art-image:';
	const inMemoryCache = new Map<string, string>();
	let phaseImages: Record<'recolte' | 'culture', string | null> = {
		recolte: null,
		culture: null
	};
	let loadedPhase: 'recolte' | 'culture' | null = null;

	const readCache = (key: string): string | null => {
		const inMemory = inMemoryCache.get(key);
		if (inMemory) return inMemory;
		try {
			const cached = localStorage.getItem(cacheKeyPrefix + key);
			if (cached) inMemoryCache.set(key, cached);
			return cached;
		} catch {
			return null;
		}
	};

	const writeCache = (key: string, url: string) => {
		inMemoryCache.set(key, url);
		try {
			localStorage.setItem(cacheKeyPrefix + key, url);
		} catch {
			// Cache is optional; the in-memory copy remains available for this session.
		}
	};

	const loadCardImage = async (phase: 'recolte' | 'culture') => {
		if (loadedPhase === phase) return;
		loadedPhase = phase;
		const key = phase === 'recolte' ? 'soa51' : 'blb246';
		const cached = readCache(key);
		if (cached) {
			phaseImages = { ...phaseImages, [phase]: cached };
			return;
		}

		const imageUrl =
			phase === 'recolte'
				? await fetchCardArtBySetCollector('soa', '51')
				: await fetchCardArtBySetCollector('blb', '246');
		if (imageUrl) {
			writeCache(key, imageUrl);
			phaseImages = { ...phaseImages, [phase]: imageUrl };
		}
	};

	$: if ($roturierShowcase.visible) {
		loadCardImage($roturierShowcase.phase);
	}
	$: phase = $roturierShowcase.phase;
	$: isRecolte = phase === 'recolte';
	$: recolteTitleKey = getRoturierRecolteTitleKey($appState.turnCount);
	$: phaseLabel = isRecolte
		? String(
				$_(recolteTitleKey, {
					values: { turn: $appState.turnCount }
				})
			)
		: String($_('culture'));
</script>

{#if $roturierShowcase.visible}
	<div
		class="pointer-events-none fixed inset-0 z-[190] flex items-center justify-center bg-black/55 p-5 backdrop-blur-sm"
	>
		<div
			class="roturier-shell"
			role="status"
			aria-live="polite"
			aria-label={`Roturier: ${phaseLabel}`}
		>
			<div class="roturier-frame">
				<p class="roturier-title">{phaseLabel}</p>
				{#if phaseImages[phase]}
					<img class="roturier-card" src={phaseImages[phase]} alt="" />
				{:else}
					<div class="roturier-placeholder" aria-hidden="true">
						<span>{isRecolte ? '🌾' : '📚'}</span>
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	.roturier-shell {
		width: min(78vw, 22rem);
		max-height: 82vh;
		animation: roturier-enter 240ms ease-out;
		filter: drop-shadow(0 30px 50px rgba(0, 0, 0, 0.55));
	}
	.roturier-frame {
		position: relative;
		border-radius: 1.25rem;
		padding: 0.55rem;
		background: linear-gradient(145deg, rgba(255, 255, 255, 0.92), rgba(255, 255, 255, 0.2));
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16);
	}
	.roturier-title {
		position: absolute;
		z-index: 2;
		left: 50%;
		top: 0.9rem;
		transform: translateX(-50%);
		margin: 0;
		border-radius: 9999px;
		background: rgba(15, 23, 42, 0.82);
		padding: 0.45rem 1rem;
		color: white;
		font-size: 1.15rem;
		font-weight: 900;
		letter-spacing: 0.08em;
		white-space: nowrap;
	}
	.roturier-card {
		display: block;
		width: 100%;
		max-height: 72vh;
		object-fit: contain;
		border-radius: 0.85rem;
	}
	.roturier-placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 25rem;
		border-radius: 0.85rem;
		background: linear-gradient(145deg, #365314, #1e293b);
		font-size: 7rem;
	}
	@keyframes roturier-enter {
		from {
			opacity: 0;
			transform: translateY(0.75rem) scale(0.94);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}
</style>
