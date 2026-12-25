import { get } from 'svelte/store';
import { appState, toggleIsMenuOpen } from '$lib/store/appState';
import { archenemyState, closeArchenemyModal } from '$lib/store/archenemy';
import { closeCoinFlipModal, coinFlipModalOpen } from '$lib/store/coinFlipStore';
import { closeSelectedEmblem, emblemModalOpen, emblemState } from '$lib/store/emblem';
import {
	achievementsModalOpen,
	closeAchievementsModal,
	closeComboSearchModal,
	closeHistoryModal,
	closeScryfallModal,
	closeSyncModal,
	comboSearchModalData,
	confirmModalData,
	historyModalData,
	playerModalData,
	randomizerModalData,
	resetPlayerModalData,
	resetRandomizer,
	respondConfirm,
	scryfallModalData,
	syncModalOpen
} from '$lib/store/modal';
import { closePlanechaseModal, planechaseState } from '$lib/store/planechase';
import { dismissFirstPlayerTouchSelection, firstPlayerTouchSelection } from '$lib/store/player';

const closeCommanderDamagePopoverEvent = 'mtg:close-commander-damage-popover';

/**
 * Closes the currently open top-level modal or global menu on Escape.
 * @returns {boolean} Whether an overlay or menu was closed.
 */
export const closeCurrentModalOrMenu = (): boolean => {
	if (typeof window !== 'undefined') {
		const detail = { closed: false };
		window.dispatchEvent(new CustomEvent(closeCommanderDamagePopoverEvent, { detail }));
		if (detail.closed) return true;
	}
	if (get(firstPlayerTouchSelection).phase !== 'idle') {
		dismissFirstPlayerTouchSelection();
		return true;
	}
	if (get(achievementsModalOpen)) {
		closeAchievementsModal();
		return true;
	}
	if (get(syncModalOpen)) {
		closeSyncModal();
		return true;
	}
	if (get(coinFlipModalOpen)) {
		closeCoinFlipModal();
		return true;
	}
	if (get(comboSearchModalData).isOpen) {
		closeComboSearchModal();
		return true;
	}
	if (get(scryfallModalData).isOpen) {
		closeScryfallModal();
		return true;
	}
	if (get(archenemyState).isOpen) {
		closeArchenemyModal();
		return true;
	}
	if (get(planechaseState).isOpen) {
		closePlanechaseModal();
		return true;
	}
	if (get(historyModalData).isOpen) {
		closeHistoryModal();
		return true;
	}
	if (get(emblemModalOpen) && get(emblemState).selected) {
		closeSelectedEmblem();
		return true;
	}
	if (get(playerModalData).isOpen) {
		resetPlayerModalData();
		return true;
	}
	if (get(randomizerModalData).isOpen) {
		resetRandomizer();
		return true;
	}
	if (get(confirmModalData).isOpen) {
		respondConfirm(false);
		return true;
	}
	if (get(appState).isMenuOpen) {
		toggleIsMenuOpen('');
		return true;
	}
	return false;
};
