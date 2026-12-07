import { describe, expect, it } from 'vitest';
import { formatTurnTimerElapsed } from './turnTimerFormat';

describe('formatTurnTimerElapsed', () => {
	it('shows seconds only below one minute', () => {
		expect(formatTurnTimerElapsed(23)).toBe('23s');
	});

	it('shows minutes and seconds from one through 99 minutes', () => {
		expect(formatTurnTimerElapsed(60)).toBe('01:00');
		expect(formatTurnTimerElapsed(99 * 60 + 3)).toBe('99:03');
	});

	it('shows minutes only above 99 minutes', () => {
		expect(formatTurnTimerElapsed(102 * 60 + 3)).toBe('102min');
	});
});
