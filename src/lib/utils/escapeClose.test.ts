import { get } from 'svelte/store';
import { beforeEach, describe, expect, it } from 'vitest';
import './i18n.js';
import { appState } from '$lib/store/appState';
import { randomizerModalData, resetRandomizer } from '$lib/store/modal';
import { closeCurrentModalOrMenu } from './escapeClose';

describe('closeCurrentModalOrMenu', () => {
	beforeEach(() => {
		appState.set({
			isMenuOpen: false,
			activeMenu: '',
			dayNightCycleEnabled: false,
			dayNightPhase: 'day',
			roturierCycleEnabled: false,
			roturierPhase: 'culture',
			roturierPhaseChanged: false,
			currentTurn: -1,
			turnCount: 0,
			startingPlayerIndex: null
		});
		resetRandomizer();
	});

	it('closes the randomizer modal before the menu', () => {
		randomizerModalData.set({
			isOpen: true,
			result: 6,
			type: 'd6',
			playerId: null,
			playerName: null,
			backgroundImage: null
		});
		appState.update((state) => ({ ...state, isMenuOpen: true, activeMenu: 'settings' }));

		expect(closeCurrentModalOrMenu()).toBe(true);
		expect(get(randomizerModalData).isOpen).toBe(false);
		expect(get(appState).isMenuOpen).toBe(true);
	});

	it('closes the settings menu when no modal is open', () => {
		appState.update((state) => ({ ...state, isMenuOpen: true, activeMenu: 'settings' }));

		expect(closeCurrentModalOrMenu()).toBe(true);
		expect(get(appState).isMenuOpen).toBe(false);
		expect(get(appState).activeMenu).toBe('');
	});

	it('returns false when no overlay is open', () => {
		expect(closeCurrentModalOrMenu()).toBe(false);
	});
});
