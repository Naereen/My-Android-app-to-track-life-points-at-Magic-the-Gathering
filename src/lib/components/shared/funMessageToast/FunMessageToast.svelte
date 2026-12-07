<script lang="ts">
	import { onDestroy } from 'svelte';
	import { funMessage } from '$lib/store/funMessages';
	import { secureRandomInt } from '$lib/utils/cryptoRandom';
	import type { FunMessageEvent } from '$lib/store/funMessages';

	let visible = false;
	let hideTimer: ReturnType<typeof setTimeout> | null = null;
	let unsubscribe: (() => void) | null = null;
	let displayedIcon = '💥';

	const iconChoices: Record<FunMessageEvent, string[]> = {
		bigLifeGain: ['✨', '💚', '😷', '👩‍⚕️', '⛑️', '🚑', '💝', '💊'],
		bigLifeDamage: ['💥', '😵', '🤕', '🩸', '🔥', '💢', '🫨', '🌋'],
		commanderDamage: ['⚔️', '🗡️', '🛡️', '💥', '🩸', '⚡', '🏹', '🎯'],
		ko: ['💀', '☠️', '🪦', '👻', '🩻', '🏴', '🌑', '🕯️'],
		victory: ['🏆', '🎉', '👑', '🥇', '✨', '🎊', '🌟', '🪄']
	};

	const recentIcons = new Map<FunMessageEvent, string[]>();

	const chooseIcon = (event: FunMessageEvent): string => {
		const choices = iconChoices[event];
		const recent = recentIcons.get(event) ?? [];
		const candidates = choices.filter((icon) => !recent.includes(icon));
		const pool = candidates.length > 0 ? candidates : choices;
		let selected = pool[0];
		try {
			selected = pool[secureRandomInt(0, pool.length - 1)];
		} catch {
			selected = pool[Math.floor(Math.random() * pool.length)];
		}
		recentIcons.set(event, [...recent.filter((icon) => icon !== selected), selected].slice(-2));
		return selected;
	};

	unsubscribe = funMessage.subscribe((message) => {
		if (!message) return;
		displayedIcon = chooseIcon(message.event);
		visible = false;
		if (hideTimer) clearTimeout(hideTimer);
		requestAnimationFrame(() => {
			visible = true;
		});
		hideTimer = setTimeout(() => {
			visible = false;
		}, 3400);
	});

	onDestroy(() => {
		unsubscribe?.();
		if (hideTimer) clearTimeout(hideTimer);
	});
</script>

{#if $funMessage && visible}
	<div class="fun-message-toast" role="status" aria-live="polite">
		<span class="fun-message-icon">
			{displayedIcon}
		</span>
		<span>{$funMessage.text}</span>
	</div>
{/if}

<style>
	.fun-message-toast {
		position: fixed;
		z-index: 1000;
		left: 50%;
		bottom: max(1.25rem, env(safe-area-inset-bottom));
		transform: translateX(-50%);
		display: flex;
		align-items: center;
		gap: 0.65rem;
		max-width: min(88vw, 34rem);
		padding: 0.85rem 1.1rem;
		border: 1px solid rgba(255, 215, 120, 0.72);
		border-radius: 999px;
		background: linear-gradient(135deg, rgba(28, 24, 46, 0.96), rgba(74, 42, 98, 0.96));
		color: white;
		font-weight: 800;
		text-align: center;
		box-shadow:
			0 12px 35px rgba(0, 0, 0, 0.48),
			0 0 24px rgba(255, 190, 70, 0.18);
		animation: fun-message-in 420ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	.fun-message-icon {
		font-size: 1.35rem;
		filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.4));
	}

	@keyframes fun-message-in {
		0% {
			opacity: 0;
			transform: translate(-50%, 1.5rem) scale(0.85);
		}
		65% {
			transform: translate(-50%, -0.15rem) scale(1.04);
		}
		100% {
			opacity: 1;
			transform: translate(-50%, 0) scale(1);
		}
	}
</style>
