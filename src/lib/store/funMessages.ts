import { get, writable } from 'svelte/store';
import { _ } from 'svelte-i18n';
import '../utils/i18n.js';
import { appSettings } from './appSettings';
import { playGameplaySound } from '$lib/utils/gameplaySound';
import { secureRandomInt } from '$lib/utils/cryptoRandom';

export type FunMessageEvent =
	| 'bigLifeGain'
	| 'bigLifeDamage'
	| 'commanderDamage'
	| 'ko'
	| 'victory';

export type FunMessage = {
	id: number;
	key: string;
	text: string;
	event: FunMessageEvent;
	playerId?: number;
};

export const funMessage = writable<FunMessage | null>(null);
export const activeFunMessages = writable<FunMessage[]>([]);

const recentKeys = new Map<FunMessageEvent, string[]>();
let messageSequence = 0;

const getRandomKey = (event: FunMessageEvent): string => {
	const keys = Array.from({ length: 10 }, (_, index) => `fun_message_${event}_${index + 1}`);
	const recent = recentKeys.get(event) ?? [];
	const candidates = keys.filter((key) => !recent.includes(key));
	const pool = candidates.length > 0 ? candidates : keys;
	let selected = pool[0];
	try {
		selected = pool[secureRandomInt(0, pool.length - 1)];
	} catch {
		selected = pool[Math.floor(Math.random() * pool.length)];
	}

	recentKeys.set(event, [...recent.filter((key) => key !== selected), selected].slice(-2));
	return selected;
};

/**
 * Displays a contextual, randomized message for a documented game event.
 * Messages never repeat immediately; the preference and individual event sound are independent.
 */
export const triggerFunMessage = (event: FunMessageEvent, playerId?: number) => {
	if (!get(appSettings).funMessagesEnabled) return;

	const key = getRandomKey(event);
	const text = get(_)(key);
	funMessage.set({
		id: ++messageSequence,
		key,
		text: text === key ? key : text,
		event,
		playerId
	});
	const activeMessage = get(funMessage);
	if (activeMessage) {
		activeFunMessages.update((messages) => [...messages, activeMessage]);
		setTimeout(() => {
			activeFunMessages.update((messages) =>
				messages.filter((message) => message.id !== activeMessage.id)
			);
		}, 1800);
	}

	if (event === 'ko') playGameplaySound('ko');
	if (event === 'victory') playGameplaySound('victory');
};
