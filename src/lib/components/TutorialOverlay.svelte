<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { _ } from 'svelte-i18n';
	import { tutorialSteps, TUTORIAL_VERSION } from '$lib/data/tutorialSteps';
	import type { TutorialStep } from '$lib/data/tutorialSteps';
	import { tutorialActive, closeTutorial } from '$lib/store/tutorial';
	import { openPlayerModal, resetPlayerModalData } from '$lib/store/modal';
	import { setShowEmblemMenu } from '$lib/store/appSettings';
	import { playTutorialCompletionSound } from '$lib/utils/gameplaySound';
	import {
		computeTooltipPosition,
		resolveActiveTutorialSteps,
		saveTutorialCompleted,
		type TutorialTargetRect
	} from '$lib/utils/tutorial';

	let activeIndex = 0;
	let targetRect: TutorialTargetRect | null = null;
	let viewportWidth = 0;
	let viewportHeight = 0;
	let tooltipWidth = 320;
	let tooltipHeight = 180;
	let tooltipElement: HTMLElement | undefined;
	let stepPreparing = false;
	let preparedStepId: string | null = null;
	let stepPreparationTimer: ReturnType<typeof setTimeout> | null = null;

	const isTargetCurrentlyVisible = (selector: string): boolean => {
		if (typeof document === 'undefined') return false;
		const element = document.querySelector<HTMLElement>(selector);
		if (!element) return false;
		const rect = element.getBoundingClientRect();
		const style = getComputedStyle(element);
		return (
			style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0
		);
	};

	let resolvedSteps: TutorialStep[] = [];

	const refreshTarget = async () => {
		await tick();
		if (typeof window === 'undefined') return;
		viewportWidth = window.innerWidth;
		viewportHeight = window.innerHeight;
		const step = resolvedSteps[activeIndex];
		if (!step?.targetSelector) {
			targetRect = null;
		} else {
			const element = document.querySelector<HTMLElement>(step.targetSelector);
			targetRect = element?.getBoundingClientRect() ?? null;
		}
		if (tooltipElement) {
			const rect = tooltipElement.getBoundingClientRect();
			tooltipWidth = Math.min(rect.width || 320, viewportWidth - 24);
			tooltipHeight = rect.height || 180;
		}
	};

	const prepareActiveStep = async (step: TutorialStep) => {
		if (step.id !== 'player-data-tabs' && step.id !== 'emblem-dungeon') {
			if (stepPreparationTimer) {
				clearTimeout(stepPreparationTimer);
				stepPreparationTimer = null;
			}
			stepPreparing = false;
			preparedStepId = null;
			resetPlayerModalData();
			return;
		}

		if (preparedStepId === step.id) return;
		preparedStepId = step.id;
		stepPreparing = true;
		if (step.id === 'player-data-tabs') {
			openPlayerModal(1, 'status_effects');
		} else {
			resetPlayerModalData();
			setShowEmblemMenu(true);
		}

		await tick();
		if (stepPreparationTimer) clearTimeout(stepPreparationTimer);
		stepPreparationTimer = setTimeout(() => {
			stepPreparationTimer = null;
			if ($tutorialActive && activeStep?.id === step.id) {
				stepPreparing = false;
				void refreshTarget();
			}
		}, 2000);
	};

	$: if ($tutorialActive) {
		resolvedSteps = resolveActiveTutorialSteps(tutorialSteps, isTargetCurrentlyVisible);
		if (activeIndex >= resolvedSteps.length) activeIndex = resolvedSteps.length - 1;
		void refreshTarget();
	}

	$: activeStep = resolvedSteps[activeIndex];
	$: if ($tutorialActive && activeStep) {
		void prepareActiveStep(activeStep);
	}
	$: tooltipPosition =
		activeStep && viewportWidth && viewportHeight
			? computeTooltipPosition(
					activeStep.targetSelector ? targetRect : null,
					{ width: viewportWidth, height: viewportHeight },
					activeStep.placement,
					tooltipWidth,
					tooltipHeight
				)
			: { left: 12, top: 12 };

	const finishTutorial = (completed: boolean) => {
		if (completed) {
			saveTutorialCompleted(true, TUTORIAL_VERSION);
			playTutorialCompletionSound();
		}
		if (stepPreparationTimer) {
			clearTimeout(stepPreparationTimer);
			stepPreparationTimer = null;
		}
		stepPreparing = false;
		preparedStepId = null;
		resetPlayerModalData();
		closeTutorial();
		activeIndex = 0;
	};

	const next = () => {
		if (activeIndex >= resolvedSteps.length - 1) {
			finishTutorial(true);
			return;
		}
		activeIndex += 1;
		void refreshTarget();
	};

	const previous = () => {
		activeIndex = Math.max(0, activeIndex - 1);
		void refreshTarget();
	};

	const handleKeydown = (event: KeyboardEvent) => {
		if (!$tutorialActive) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			finishTutorial(false);
		}
	};

	onMount(() => {
		window.addEventListener('resize', refreshTarget);
		window.addEventListener('orientationchange', refreshTarget);
		window.addEventListener('keydown', handleKeydown);
	});

	onDestroy(() => {
		window.removeEventListener('resize', refreshTarget);
		window.removeEventListener('orientationchange', refreshTarget);
		window.removeEventListener('keydown', handleKeydown);
		if (stepPreparationTimer) clearTimeout(stepPreparationTimer);
	});
</script>

{#if $tutorialActive && activeStep && !stepPreparing}
	<div class="tutorial-backdrop" aria-hidden="true"></div>
	{#if targetRect}
		<div
			class="tutorial-spotlight"
			aria-hidden="true"
			style={`left:${targetRect.left - 8}px;top:${targetRect.top - 8}px;width:${targetRect.width + 16}px;height:${targetRect.height + 16}px`}
		></div>
	{/if}

	<section
		bind:this={tooltipElement}
		class="tutorial-tooltip"
		role="dialog"
		aria-modal="true"
		aria-label={$_('tutorial_help_label')}
		style={`left:${tooltipPosition.left}px;top:${tooltipPosition.top}px`}
	>
		<div class="tutorial-progress" aria-label={$_('tutorial_progress_label')}>
			{activeIndex + 1} / {resolvedSteps.length}
		</div>
		<h2>{$_(activeStep.titleKey)}</h2>
		<p>{$_(activeStep.bodyKey)}</p>
		<div class="tutorial-actions">
			{#if activeIndex < resolvedSteps.length - 1}
				<button type="button" class="tutorial-secondary" on:click={() => finishTutorial(false)}>
					{$_('tutorial_skip')}
				</button>
			{/if}
			{#if activeIndex > 0}
				<button type="button" class="tutorial-secondary" on:click={previous}>
					{$_('tutorial_previous')}
				</button>
			{/if}
			<button type="button" class="tutorial-primary" on:click={next}>
				{activeIndex === resolvedSteps.length - 1 ? $_('tutorial_finish') : $_('tutorial_next')}
			</button>
		</div>
	</section>
{/if}

<style>
	.tutorial-backdrop,
	.tutorial-spotlight,
	.tutorial-tooltip {
		position: fixed;
	}

	.tutorial-backdrop {
		inset: 0;
		z-index: 2147483000;
		background: rgba(0, 0, 0, 0.68);
		pointer-events: auto;
	}

	.tutorial-spotlight {
		z-index: 2147483001;
		border-radius: 14px;
		border: 3px solid rgba(96, 165, 250, 0.95);
		box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.68);
		pointer-events: none;
		transition:
			left 160ms ease,
			top 160ms ease,
			width 160ms ease,
			height 160ms ease;
	}

	.tutorial-tooltip {
		z-index: 2147483002;
		width: min(420px, calc(100vw - 24px));
		box-sizing: border-box;
		border-radius: 16px;
		background: #111827;
		color: white;
		border: 1px solid rgba(148, 163, 184, 0.5);
		padding: 16px;
		box-shadow: 0 12px 35px rgba(0, 0, 0, 0.55);
		transition:
			left 160ms ease,
			top 160ms ease,
			opacity 160ms ease;
	}

	.tutorial-tooltip h2 {
		margin: 4px 0 8px;
		font-size: 1.1rem;
	}

	.tutorial-tooltip p {
		margin: 0 0 14px;
		color: #d1d5db;
		line-height: 1.35;
	}

	.tutorial-progress {
		font-size: 0.75rem;
		color: #93c5fd;
		font-weight: 700;
	}

	.tutorial-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}

	.tutorial-actions button {
		border: 0;
		border-radius: 9999px;
		padding: 8px 12px;
		font-weight: 700;
		font-size: 0.875rem;
	}

	.tutorial-actions button:focus-visible {
		outline: 3px solid #60a5fa;
		outline-offset: 2px;
	}

	.tutorial-secondary {
		background: #374151;
		color: white;
	}

	.tutorial-primary {
		background: #2563eb;
		color: white;
	}

	.tutorial-secondary:disabled {
		opacity: 0.45;
	}

	@media (prefers-reduced-motion: reduce) {
		.tutorial-spotlight,
		.tutorial-tooltip {
			transition: none;
		}
	}
</style>
