import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import '../utils/i18n.js';
import {
	resetRoturierShowcase,
	roturierShowcase,
	roturierShowcaseDurationMs
} from './roturierShowcase';
import { appState, setRoturierCycleEnabled, toggleRoturierPhase } from './appState';

const storage = new Map<string, string>();

vi.stubGlobal('localStorage', {
	getItem: (key: string) => storage.get(key) ?? null,
	setItem: (key: string, value: string) => storage.set(key, value),
	removeItem: (key: string) => storage.delete(key),
	clear: () => storage.clear()
});

describe('Roturier showcase', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		storage.clear();
		resetRoturierShowcase();
		appState.set({
			isMenuOpen: false,
			activeMenu: '',
			dayNightCycleEnabled: false,
			dayNightPhase: 'day',
			roturierCycleEnabled: false,
			roturierPhase: 'recolte',
			currentTurn: -1,
			turnCount: 0,
			startingPlayerIndex: null
		});
	});

	it('shows Recolte when Roturier tracking is enabled', () => {
		setRoturierCycleEnabled(true);

		expect(get(roturierShowcase)).toMatchObject({
			visible: true,
			phase: 'recolte'
		});
	});

	it('alternates phases and refreshes the dismissal timer', () => {
		setRoturierCycleEnabled(true);
		vi.advanceTimersByTime(roturierShowcaseDurationMs - 100);
		toggleRoturierPhase();

		expect(get(roturierShowcase)).toMatchObject({
			visible: true,
			phase: 'culture'
		});
		vi.advanceTimersByTime(roturierShowcaseDurationMs);
		expect(get(roturierShowcase).visible).toBe(false);
	});

	it('hides immediately and resets to Recolte when disabled', () => {
		setRoturierCycleEnabled(true);
		toggleRoturierPhase();
		setRoturierCycleEnabled(false);

		expect(get(roturierShowcase).visible).toBe(false);
		expect(get(appState).roturierPhase).toBe('recolte');
	});
});
