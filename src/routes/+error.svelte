<script lang="ts">
	import { page } from '$app/state';
	import { _ } from 'svelte-i18n';

	let clearing = false;
	let copyStatus = '';

	const reloadPage = () => {
		window.location.reload();
	};

	const getErrorDetails = () => {
		const parts = [
			`Status: ${page.status}`,
			`Message: ${page.error?.message ?? 'Unknown error'}`,
			`URL: ${window.location.href}`,
			`User agent: ${navigator.userAgent}`
		];
		if (import.meta.env.DEV && page.error instanceof Error && page.error.stack) {
			parts.push(`Stack:\n${page.error.stack}`);
		}
		return parts.join('\n');
	};

	const copyErrorDetails = async () => {
		try {
			await navigator.clipboard.writeText(getErrorDetails());
			copyStatus = $_('error_copy_success');
		} catch {
			copyStatus = $_('error_copy_failed');
		}
	};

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
		<button
			class="mt-3 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 font-semibold text-neutral-100 transition hover:bg-white/10"
			on:click={reloadPage}
		>
			{$_('error_reload')}
		</button>

		<details class="mt-5 rounded-xl border border-white/10 bg-black/30 p-3">
			<summary class="cursor-pointer text-sm font-medium text-neutral-300">
				{$_('error_technical_details')}
			</summary>
			<pre class="mt-3 whitespace-pre-wrap break-all text-xs text-neutral-400">
				{page.error?.message ?? $_('error_unknown')}
			</pre>
			{#if import.meta.env.DEV}
				<button
					class="mt-3 w-full rounded-lg border border-white/10 px-3 py-2 text-sm text-neutral-200"
					on:click={copyErrorDetails}
				>
					{$_('error_copy_details')}
				</button>
				{#if copyStatus}
					<p class="mt-2 text-xs text-neutral-400" aria-live="polite">{copyStatus}</p>
				{/if}
			{/if}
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
