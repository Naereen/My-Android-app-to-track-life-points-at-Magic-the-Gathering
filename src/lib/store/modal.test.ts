import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { pushState } from '$app/navigation';
import { get } from 'svelte/store';
import '../utils/i18n.js';
import {
	closeHistoryModal,
	handleHistoryModalBackNavigation,
	historyModalData,
	pushHistoryModalHistoryEntry
} from './modal';

vi.mock('$app/navigation', () => ({
	pushState: vi.fn()
}));

describe('history modal browser-back handling', () => {
	beforeEach(() => {
		historyModalData.set({ isOpen: false, tab: 'life' });
		vi.restoreAllMocks();
		vi.stubGlobal('window', {
			history: {
				state: {},
				pushState: vi.fn(),
				back: vi.fn()
			},
			location: { href: 'http://localhost/' }
		});
	});

	it('keeps the shared confirm overlay fixed, centered, and above other UI layers', () => {
		const source = readFileSync(
			new URL('../components/modals/confirmModal/ConfirmModal.svelte', import.meta.url),
			'utf8'
		);

		expect(source).toMatch(/class="[^"]*fixed[^"]*z-\[200\][^"]*bg-black\/75[^"]*"/);
		expect(source).toMatch(/class="[^"]*flex[^"]*items-center[^"]*justify-center[^"]*"/);
	});

	it('renders winner selection before the next-start options', () => {
		const source = readFileSync(
			new URL('../components/modals/confirmModal/ConfirmModal.svelte', import.meta.url),
			'utf8'
		);

		expect(source.indexOf('$confirmModalData.winnerRadioOptions')).toBeLessThan(
			source.indexOf('$confirmModalData.radioOptions')
		);
	});

	it('pushes a synthetic browser-history entry and closes the modal on back navigation', () => {
		historyModalData.set({ isOpen: true, tab: 'life' });
		pushHistoryModalHistoryEntry();

		expect(pushState).toHaveBeenCalledWith(
			'',
			expect.objectContaining({ __mtgHistoryModalOpen: true })
		);

		closeHistoryModal();
		expect(window.history.back).toHaveBeenCalledTimes(1);

		handleHistoryModalBackNavigation();
		expect(get(historyModalData).isOpen).toBe(false);
	});
});
