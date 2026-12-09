import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';

vi.mock('svelte-i18n', () => {
	const store = {
		subscribe: (run: (value: unknown) => void) => {
			run((key: string) => `translated:${key}`);
			return () => undefined;
		}
	};
	return {
		_: store,
		locale: store,
		register: vi.fn(),
		init: vi.fn(),
		getLocaleFromNavigator: () => 'en'
	};
});

vi.mock('$lib/utils/gameplaySound', () => ({
	playGameplaySound: vi.fn()
}));

vi.mock('$lib/utils/cryptoRandom', () => ({
	secureRandomInt: (min: number) => min
}));

import { appSettings } from './appSettings';
import { activeFunMessages, funMessage, triggerFunMessage } from './funMessages';

describe('fun game messages', () => {
	beforeEach(() => {
		appSettings.update((settings) => ({ ...settings, funMessagesEnabled: true }));
		funMessage.set(null);
		activeFunMessages.set([]);
		vi.useFakeTimers();
	});

	it('creates a translated contextual message and adds it to the active list', () => {
		triggerFunMessage('ko', 2);

		expect(get(funMessage)).toMatchObject({
			event: 'ko',
			playerId: 2,
			key: 'fun_message_ko_1',
			text: 'translated:fun_message_ko_1'
		});
		expect(get(activeFunMessages)).toHaveLength(1);
	});

	it('removes active messages after the toast duration', () => {
		triggerFunMessage('victory', 1);
		vi.advanceTimersByTime(3400);

		expect(get(activeFunMessages)).toEqual([]);
	});

	it('does not trigger messages when the preference is disabled', () => {
		appSettings.update((settings) => ({ ...settings, funMessagesEnabled: false }));
		triggerFunMessage('bigLifeDamage', 3);

		expect(get(funMessage)).toBeNull();
		expect(get(activeFunMessages)).toEqual([]);
	});
});
