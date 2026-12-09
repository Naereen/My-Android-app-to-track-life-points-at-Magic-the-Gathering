import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import {
	endCurrentTurn,
	formatDuration,
	getLivePlayerSeconds,
	resetTurnTimeStats,
	startTurnFor,
	turnTimeStats,
	turnTimeStatsSummary
} from './turnTimeStats';

describe('turn time statistics', () => {
	beforeEach(() => {
		resetTurnTimeStats();
		vi.useRealTimers();
	});

	it('accumulates elapsed seconds when switching active players', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
		startTurnFor(0);
		vi.setSystemTime(new Date('2026-01-01T00:00:12Z'));

		startTurnFor(1);

		expect(get(turnTimeStats).playerSeconds[0]).toBe(12);
		expect(get(turnTimeStats).currentPlayerIndex).toBe(1);
	});

	it('commits time when the current turn ends', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
		startTurnFor(2);
		vi.setSystemTime(new Date('2026-01-01T00:01:05Z'));

		endCurrentTurn();

		expect(get(turnTimeStats).playerSeconds[2]).toBe(65);
		expect(get(turnTimeStats).currentPlayerIndex).toBeNull();
		expect(get(turnTimeStats).currentTurnStartMs).toBeNull();
	});

	it('returns live and committed player seconds', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
		turnTimeStats.update((state) => ({
			...state,
			playerSeconds: state.playerSeconds.map((value, index) => (index === 3 ? 20 : value)),
			currentPlayerIndex: 3,
			currentTurnStartMs: Date.now()
		}));
		vi.setSystemTime(new Date('2026-01-01T00:00:09Z'));

		expect(getLivePlayerSeconds(3)).toBe(29);
		expect(get(turnTimeStatsSummary).times[3]).toBe(29);
		expect(get(turnTimeStatsSummary).total).toBe(29);
	});

	it('formats durations with hours only when needed', () => {
		expect(formatDuration(-1)).toBe('0:00');
		expect(formatDuration(65)).toBe('1:05');
		expect(formatDuration(3661)).toBe('1:01:01');
	});
});
