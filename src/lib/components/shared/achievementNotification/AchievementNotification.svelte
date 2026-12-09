<script lang="ts">
	import { onDestroy } from 'svelte';
	import { _ } from 'svelte-i18n';
	import {
		achievementNotification,
		achievements,
		dismissAchievementNotification
	} from '$lib/store/achievements';

	let timeout: ReturnType<typeof setTimeout> | null = null;

	$: if ($achievementNotification) {
		if (timeout) clearTimeout(timeout);
		timeout = setTimeout(dismissAchievementNotification, 7000);
	}

	$: currentAchievement =
		achievements.find((achievement) => achievement.id === $achievementNotification) ?? null;

	onDestroy(() => {
		if (timeout) clearTimeout(timeout);
	});
</script>

{#if currentAchievement}
	<div
		class="pointer-events-none fixed inset-0 z-[120] flex items-start justify-center pt-20"
		role="status"
		aria-live="polite"
	>
		<div class="confetti" aria-hidden="true">
			{#each [...Array(180).keys()] as index}
				<span
					style={`--i:${index}; --x:${28 + ((index * 47) % 44)}; --dx:${-320 + ((index * 83) % 640)}px; --dx-end:${-400 + ((index * 97) % 800)}px; --d:${(index % 18) * 0.055}s; --size:${5 + (index % 5)}px; --rot-mid:${60 + ((index * 17) % 500)}deg; --rot:${240 + ((index * 29) % 1440)}deg`}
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
				<div class="text-lg font-bold">{$_(currentAchievement.titleKey)}</div>
				<div class="text-sm text-gray-300">{$_(currentAchievement.descriptionKey)}</div>
			</div>
		</div>
	</div>
{/if}

<style>
	.achievement-notification {
		animation: achievement-pop 7s ease both;
	}
	.confetti {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	.confetti span {
		position: absolute;
		top: 10%;
		left: calc(var(--x) * 1%);
		width: var(--size);
		height: calc(var(--size) * 1.65);
		border-radius: calc(var(--size) * 0.25);
		background: hsl(calc(var(--i) * 29deg) 85% 60%);
		box-shadow: 0 0 5px hsl(calc(var(--i) * 29deg) 90% 70%);
		animation: confetti-burst 5.8s var(--d) cubic-bezier(0.12, 0.74, 0.22, 1) both;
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
			transform: translate(-50%, -20px) scale(0.2) rotate(0deg);
		}
		18% {
			opacity: 1;
			transform: translate(var(--dx), 18vh) scale(1) rotate(var(--rot-mid));
		}
		100% {
			opacity: 0;
			transform: translate(var(--dx-end), 82vh) scale(0.85) rotate(var(--rot));
		}
	}
</style>
