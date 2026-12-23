<script lang="ts">
	import { page } from '$app/state';
	import { _ } from 'svelte-i18n';

	let clearing = false;

	const clearCacheAndReload = async () => {
		if (clearing) return;
		clearing = true;

		try {
			try {
				localStorage.clear();
			} catch {
				// Restricted storage must not prevent cache cleanup or reload.
			}

			if ('serviceWorker' in navigator) {
				try {
					const registrations = await navigator.serviceWorker.getRegistrations();
					await Promise.all(registrations.map((registration) => registration.unregister()));
				} catch {
					// Continue with Cache Storage cleanup even if service-worker access fails.
				}
			}

			if ('caches' in window) {
				try {
					const keys = await caches.keys();
					await Promise.all(keys.map((key) => caches.delete(key)));
				} catch {
					// Reload is still the best recovery action.
				}
			}

			try {
				sessionStorage.clear();
			} catch {
				// Restricted storage must not prevent reload.
			}
		} finally {
			window.location.reload();
		}
	};
</script>

<div class="p-6 text-white bg-neutral-900 min-h-screen">
	<h1 class="text-2xl font-bold text-red-400">{$_('error_title')} {page.status}</h1>
	<pre class="mt-4 p-3 bg-black/60 rounded text-xs whitespace-pre-wrap break-all">
    {page.error?.message ?? $_('error_unknown')}
  </pre>
	<button
		class="mt-6 px-4 py-2 rounded bg-blue-600"
		disabled={clearing}
		on:click={clearCacheAndReload}
	>
		{clearing ? $_('error_clearing') : $_('error_clear_cache_reload')}
	</button>
</div>
