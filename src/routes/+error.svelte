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

<div class="flex min-h-screen w-full items-center justify-center bg-neutral-950 p-5 text-white">
	<section
		class="w-full max-w-md rounded-2xl border border-white/10 bg-neutral-900 p-6 shadow-2xl"
		aria-labelledby="error-heading"
	>
		<div
			class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/15 text-2xl font-bold text-amber-300"
			aria-hidden="true"
		>
			!
		</div>

		<h1 id="error-heading" class="mt-4 text-center text-2xl font-bold">
			{$_('error_heading')} <span class="text-amber-300">{page.status}</span>
		</h1>
		<p class="mt-3 text-center text-sm leading-6 text-neutral-300">
			{$_('error_description')}
		</p>

		<button
			class="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-wait disabled:opacity-70"
			disabled={clearing}
			on:click={clearCacheAndReload}
		>
			{clearing ? $_('error_clearing') : $_('error_clear_cache_reload')}
		</button>

		<details class="mt-5 rounded-xl border border-white/10 bg-black/30 p-3">
			<summary class="cursor-pointer text-sm font-medium text-neutral-300">
				{$_('error_technical_details')}
			</summary>
			<pre class="mt-3 whitespace-pre-wrap break-all text-xs text-neutral-400">
				{page.error?.message ?? $_('error_unknown')}
			</pre>
		</details>

		<p class="mt-5 text-center text-sm text-neutral-400">
			{$_('error_issue_prompt')}
			<a
				class="font-semibold text-blue-400 underline decoration-blue-400/50 underline-offset-4 hover:text-blue-300"
				href="https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/issues/201"
				target="_blank"
				rel="noreferrer"
			>
				{$_('error_issue_link')}
			</a>
		</p>
	</section>
</div>
