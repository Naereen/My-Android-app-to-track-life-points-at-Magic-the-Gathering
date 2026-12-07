<script lang="ts">
	import { onDestroy } from 'svelte';
	import { activeFunMessages } from '$lib/store/funMessages';
	import { secureRandomInt } from '$lib/utils/cryptoRandom';
	import type { FunMessageEvent } from '$lib/store/funMessages';
	import type { FunMessage } from '$lib/store/funMessages';

	export let playerId: number | undefined = undefined;
	export let orientation: App.Player.Orientation = 'up';

	let visible = false;
	let hideTimer: ReturnType<typeof setTimeout> | null = null;
	let unsubscribe: (() => void) | null = null;
	let displayedIcon = '💥';
	let displayedMessage: FunMessage | null = null;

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

	unsubscribe = activeFunMessages.subscribe((messages) => {
		const message =
			playerId === undefined
				? messages[messages.length - 1]
				: [...messages].reverse().find((item) => item.playerId === playerId);
		if (!message) {
			visible = false;
			return;
		}
		displayedMessage = message;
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

{#if displayedMessage && visible}
	<div
		class="fun-message-toast"
		role="status"
		aria-live="polite"
		style:bottom="0.75rem"
		style:transform={orientation === 'left'
			? 'translate(-50%, -50%) rotate(-90deg)'
			: orientation === 'right'
				? 'translate(-50%, -50%) rotate(90deg)'
				: 'translate(-50%, -50%)'}
	>
		<span class="fun-message-icon">
			{displayedIcon}
		</span>
		<span>{displayedMessage.text}</span>
	</div>
{/if}

<style>
	.fun-message-toast {
		position: absolute;
		z-index: 1000;
		left: 50%;
		display: flex;
		align-items: center;
		gap: 0.65rem;
		max-width: min(88vw, 34rem);
		padding: 0.55rem 0.75rem;
		border: 1px solid rgba(255, 215, 120, 0.72);
		border-radius: 999px;
		background: linear-gradient(135deg, rgba(28, 24, 46, 0.96), rgba(74, 42, 98, 0.96));
		color: white;
		font-size: 0.78rem;
		font-weight: 750;
		text-align: center;
		box-shadow:
			0 12px 35px rgba(0, 0, 0, 0.48),
			0 0 24px rgba(255, 190, 70, 0.18);
		animation: fun-message-in 420ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	.fun-message-icon {
		font-size: 0.95rem;
		filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.4));
	}

	@keyframes fun-message-in {
		0% {
			opacity: 0;
			scale: 0.85;
		}
		65% {
			scale: 1.04;
		}
		100% {
			opacity: 1;
			scale: 1;
		}
	}
</style>
