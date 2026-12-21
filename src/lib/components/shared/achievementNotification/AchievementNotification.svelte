<script lang="ts">
	import { onDestroy } from 'svelte';
	import { writable, type Writable } from 'svelte/store';
	import { _ } from 'svelte-i18n';
	import {
		achievementNotification,
		achievements,
		dismissAchievementNotification
	} from '$lib/store/achievements';
	import { playAchievementUnlockSound } from '$lib/utils/gameplaySound';

	let timeout: ReturnType<typeof setTimeout> | null = null;
	let detailsTimeout: ReturnType<typeof setTimeout> | null = null;
	let lastNotifiedAchievement: string | null = null;
	let showAchievementDetails: Writable<boolean> = writable(false);

	$: if ($achievementNotification) {
		if (lastNotifiedAchievement !== $achievementNotification) {
			lastNotifiedAchievement = $achievementNotification;
			showAchievementDetails.set(false);
			if (detailsTimeout) clearTimeout(detailsTimeout);
			detailsTimeout = setTimeout(() => {
				showAchievementDetails.set(true);
				detailsTimeout = null;
			}, 2000);
			playAchievementUnlockSound();
		}
		if (timeout) clearTimeout(timeout);
		timeout = setTimeout(dismissAchievementNotification, 10000);
	} else {
		lastNotifiedAchievement = null;
		showAchievementDetails.set(false);
		if (detailsTimeout) {
			clearTimeout(detailsTimeout);
			detailsTimeout = null;
		}
	}

	$: currentAchievement =
		achievements.find((achievement) => achievement.id === $achievementNotification) ?? null;

	onDestroy(() => {
		if (timeout) clearTimeout(timeout);
		if (detailsTimeout) clearTimeout(detailsTimeout);
	});
</script>

{#if currentAchievement}
	<div
		class="pointer-events-none fixed inset-0 z-[120] flex items-start justify-center pt-20"
		role="status"
		aria-live="polite"
	>
		<div class="confetti" aria-hidden="true">
			{#each [...Array(200).keys()] as index}
				<span
					style={`--i:${index}; --x:${18 + ((index * 43) % 64)}; --y:${-8 + ((index * 7) % 16)}; --dx:${-380 + ((index * 79) % 760)}px; --dx-mid:${-220 + ((index * 61) % 440)}px; --dx-end:${-480 + ((index * 103) % 960)}px; --d:${(index % 24) * 0.045}s; --size:${3 + (index % 6)}px; --rot-mid:${80 + ((index * 19) % 560)}deg; --rot:${300 + ((index * 31) % 1620)}deg`}
				></span>
			{/each}
		</div>
		<div
			class="achievement-notification flex items-center gap-3 rounded-2xl border border-yellow-500/70 bg-gray-900 px-5 py-4 text-white shadow-2xl"
		>
			<span class="text-4xl" aria-hidden="true">{currentAchievement.icon}</span>
			<div>
				<div class="text-xs font-bold uppercase tracking-wider text-yellow-400">
					{$_('achievement_unlocked')}
				</div>
				{#if $showAchievementDetails}
					<div class="text-lg font-bold">{$_(currentAchievement.titleKey)}</div>
					<div class="text-sm text-gray-300">{$_(currentAchievement.descriptionKey)}</div>
				{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	.achievement-notification {
		animation: achievement-pop 5s ease both;
	}
	.confetti {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	.confetti span {
		position: absolute;
		top: calc(var(--y) * 1%);
		left: calc(var(--x) * 1%);
		width: var(--size);
		height: calc(var(--size) * 1.65);
		border-radius: calc(var(--size) * 0.25);
		background: hsl(calc(var(--i) * 29deg) 85% 60%);
		box-shadow:
			0 0 4px hsl(calc(var(--i) * 29deg) 100% 78%),
			0 0 10px hsl(calc(var(--i) * 29deg) 95% 65%),
			0 0 18px hsl(calc(var(--i) * 29deg) 90% 55%);
		animation: confetti-burst 6.2s var(--d) cubic-bezier(0.12, 0.74, 0.22, 1) both;
	}
	.confetti span:nth-child(3n) {
		border-radius: 50%;
		height: var(--size);
	}
	.confetti span:nth-child(5n) {
		width: calc(var(--size) * 0.7);
		height: calc(var(--size) * 2.2);
		background: linear-gradient(
			180deg,
			white 0%,
			hsl(calc(var(--i) * 29deg) 95% 68%) 55%,
			transparent 100%
		);
		box-shadow:
			0 0 6px hsl(calc(var(--i) * 29deg) 100% 82%),
			0 0 16px hsl(calc(var(--i) * 29deg) 95% 62%);
	}
	.confetti span:nth-child(7n) {
		width: calc(var(--size) * 1.8);
		height: calc(var(--size) * 1.8);
		border-radius: 50%;
		clip-path: polygon(50% 0%, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0% 50%, 38% 38%);
		background: white;
		box-shadow:
			0 0 8px white,
			0 0 16px hsl(calc(var(--i) * 29deg) 100% 72%);
	}
	@keyframes achievement-pop {
		0% {
			opacity: 0;
			transform: translateY(-20px) scale(0.85);
		}
		12%,
		88% {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
		100% {
			opacity: 0;
			transform: translateY(-12px) scale(0.96);
		}
	}
	@keyframes confetti-burst {
		0% {
			opacity: 1;
			filter: brightness(1.5) saturate(1.2);
			transform: translate(-50%, -30px) scale(0.15) rotate(0deg);
		}
		18% {
			opacity: 1;
			filter: brightness(2) saturate(1.35);
			transform: translate(var(--dx), 20vh) scale(1.15) rotate(var(--rot-mid));
		}
		32% {
			opacity: 0.9;
			filter: brightness(1.15) saturate(1.1);
			transform: translate(var(--dx-mid), 38vh) scale(0.95) rotate(var(--rot));
		}
		48% {
			opacity: 1;
			filter: brightness(1.9) saturate(1.25);
			transform: translate(var(--dx), 52vh) scale(1.05) rotate(var(--rot-mid));
		}
		68% {
			opacity: 0.75;
			filter: brightness(1.25) saturate(1.1);
			transform: translate(var(--dx-mid), 68vh) scale(0.9) rotate(var(--rot));
		}
		100% {
			opacity: 0;
			filter: brightness(0.8) saturate(0.9);
			transform: translate(var(--dx-end), 92vh) scale(0.7) rotate(var(--rot));
		}
	}
</style>
