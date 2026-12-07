<script lang="ts">
	import { _ } from 'svelte-i18n';
	import {
		achievements,
		wonAchievements,
		type AchievementDefinition
	} from '$lib/store/achievements';
	import { closeAchievementsModal } from '$lib/store/modal';

	const isWon = (achievement: AchievementDefinition) => $wonAchievements.includes(achievement.id);
</script>

<div
	class="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
	role="dialog"
	aria-modal="true"
	aria-label={$_('achievements')}
>
	<div
		class="flex max-h-[80vh] w-full max-w-md flex-col rounded-2xl bg-gray-900 text-white shadow-2xl"
	>
		<div class="flex items-center justify-between border-b border-gray-700 px-5 py-4">
			<h2 class="text-xl font-bold">{$_('achievements')}</h2>
			<button
				type="button"
				class="rounded-full px-3 py-1 text-gray-300 hover:bg-gray-800"
				on:click={closeAchievementsModal}
			>
				{$_('close')}
			</button>
		</div>

		<div class="overflow-y-auto p-4">
			{#if $wonAchievements.length === 0}
				<p class="py-10 text-center text-gray-400">{$_('achievements_empty')}</p>
			{:else}
				<div class="grid gap-3">
					{#each achievements.filter(isWon) as achievement}
						<div
							class="flex items-center gap-4 rounded-xl border border-yellow-700/50 bg-gray-800 p-4"
						>
							<span
								class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-yellow-900/60 text-3xl"
								aria-hidden="true"
							>
								{achievement.icon}
							</span>
							<div>
								<div class="font-bold text-yellow-300">{$_(achievement.titleKey)}</div>
								<div class="text-sm text-gray-300">{$_(achievement.descriptionKey)}</div>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</div>
