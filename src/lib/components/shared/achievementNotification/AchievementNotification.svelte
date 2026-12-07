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
		timeout = setTimeout(dismissAchievementNotification, 4000);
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
			{#each [...Array(36).keys()] as index}
				<span style={`--i:${index}; --x:${(index * 37) % 100}; --d:${(index % 6) * 0.12}s`}></span>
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
		animation: achievement-pop 4s ease both;
	}
	.confetti {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	.confetti span {
		position: absolute;
		top: -10%;
		left: calc(var(--x) * 1%);
		width: 8px;
		height: 14px;
		border-radius: 2px;
		background: hsl(calc(var(--i) * 29deg) 85% 60%);
		animation: confetti-fall 2.8s var(--d) linear both;
	}
	@keyframes achievement-pop {
		0% {
			opacity: 0;
			transform: translateY(-20px) scale(0.85);
		}
		12%,
		82% {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
		100% {
			opacity: 0;
			transform: translateY(-12px) scale(0.96);
		}
	}
	@keyframes confetti-fall {
		0% {
			opacity: 1;
			transform: translateY(-20px) rotate(0deg);
		}
		100% {
			opacity: 0;
			transform: translateY(65vh) rotate(720deg);
		}
	}
</style>
