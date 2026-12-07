import { writable } from 'svelte/store';

export type RoturierPhase = 'recolte' | 'culture';

interface RoturierShowcaseState {
	visible: boolean;
	phase: RoturierPhase;
	sequence: number;
}

const SHOWCASE_DURATION_MS = 3000;
const initialState: RoturierShowcaseState = {
	visible: false,
	phase: 'recolte',
	sequence: 0
};

let hideTimer: ReturnType<typeof setTimeout> | null = null;

const createRoturierShowcase = () => {
	const { subscribe, update, set } = writable<RoturierShowcaseState>(initialState);

	return {
		subscribe,
		show: (phase: RoturierPhase) => {
			if (hideTimer) clearTimeout(hideTimer);
			update((state) => ({
				visible: true,
				phase,
				sequence: state.sequence + 1
			}));
			hideTimer = setTimeout(() => {
				update((state) => ({ ...state, visible: false }));
				hideTimer = null;
			}, SHOWCASE_DURATION_MS);
		},
		hide: () => {
			if (hideTimer) {
				clearTimeout(hideTimer);
				hideTimer = null;
			}
			update((state) => ({ ...state, visible: false }));
		},
		reset: () => {
			if (hideTimer) {
				clearTimeout(hideTimer);
				hideTimer = null;
			}
			set(initialState);
		}
	};
};

export const roturierShowcase = createRoturierShowcase();
export const showRoturierShowcase = (phase: RoturierPhase) => roturierShowcase.show(phase);
export const hideRoturierShowcase = () => roturierShowcase.hide();
export const resetRoturierShowcase = () => roturierShowcase.reset();
export const roturierShowcaseDurationMs = SHOWCASE_DURATION_MS;
