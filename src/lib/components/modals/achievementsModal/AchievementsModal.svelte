<script lang="ts">
	import { _ } from 'svelte-i18n';
	import {
		achievements,
		wonAchievements,
		achievementUnlockDates,
		achievementProgress,
		getDungeonExploredProgress,
		getDungeonFinishedProgress,
		resetAchievement,
		type AchievementDefinition
	} from '$lib/store/achievements';
	import { closeAchievementsModal, showConfirm } from '$lib/store/modal';

	$: wonAchievementIds = new Set($wonAchievements);
	$: wonAchievementsList = achievements.filter((achievement) =>
		wonAchievementIds.has(achievement.id)
	);

	const formatUnlockDate = (achievement: AchievementDefinition) => {
		const isoDate = $achievementUnlockDates[achievement.id];
		if (!isoDate) return '';
		const date = new Date(isoDate);
		if (Number.isNaN(date.getTime())) return '';
		return new Intl.DateTimeFormat(undefined, {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		}).format(date);
	};

	const getDungeonProgressLabel = (achievement: AchievementDefinition): string => {
		void $achievementProgress;
		if (achievement.id === 'dungeon_explore_all_four') {
			return String($_('achievement_dungeon_explore_progress')).replace(
				'{count}',
				String(getDungeonExploredProgress().length)
			);
		}
		if (achievement.id === 'dungeon_finish_all_four') {
			return String($_('achievement_dungeon_finish_progress')).replace(
				'{count}',
				String(getDungeonFinishedProgress().length)
			);
		}
		return '';
	};

	const resetOneAchievement = async (achievement: AchievementDefinition) => {
		const title = String($_(achievement.titleKey));
		const confirmed = await showConfirm(
			String($_('achievement_reset_confirm')).replace('{achievement}', title)
		);
		if (confirmed === true) resetAchievement(achievement.id);
	};
</script>

<div
	class="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
	role="dialog"
	aria-modal="true"
	aria-label={$_('discovered_achievements')}
>
	<div
		class="flex max-h-[80vh] w-full max-w-md flex-col rounded-2xl bg-gray-900 text-white shadow-2xl"
	>
		<div class="flex items-start justify-between border-b border-gray-700 px-5 py-4">
			<div class="min-w-0 flex-1 pr-4">
				<h2 class="text-xl font-bold">
					🏆 {$_('discovered_achievements')} ({$wonAchievements.length}/{achievements.length})
				</h2>
				<progress
					class="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-700 accent-yellow-500"
					value={$wonAchievements.length}
					max={achievements.length}
					aria-label={$_('discovered_achievements')}
				></progress>
			</div>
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
				<div class="grid gap-4">
					{#each wonAchievementsList as achievement (achievement.id)}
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
								<div class="font-bold text-xl text-yellow-300">{$_(achievement.titleKey)}</div>
								<div class="text-sm text-gray-300">{$_(achievement.descriptionKey)}</div>
								{#if getDungeonProgressLabel(achievement)}
									<div class="mt-1 text-xs font-semibold text-cyan-300">
										{getDungeonProgressLabel(achievement)}
									</div>
								{/if}
								{#if formatUnlockDate(achievement)}
									<div class="mt-1 text-xs text-gray-400">
										{$_('achievement_obtained')}: {formatUnlockDate(achievement)}
									</div>
								{/if}
							</div>
							<button
								type="button"
								class="ml-auto shrink-0 rounded-full bg-red-900 px-3 py-2 text-xs font-medium text-white hover:bg-red-800"
								on:click={() => resetOneAchievement(achievement)}
							>
								{$_('achievement_reset')}
							</button>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</div>
