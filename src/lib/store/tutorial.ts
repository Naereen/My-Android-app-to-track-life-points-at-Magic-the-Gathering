import { writable } from 'svelte/store';

export const tutorialActive = writable(false);

export const openTutorial = () => tutorialActive.set(true);
export const closeTutorial = () => tutorialActive.set(false);
