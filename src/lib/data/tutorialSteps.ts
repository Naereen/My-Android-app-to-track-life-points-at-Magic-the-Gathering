export type TutorialPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center';

export interface TutorialStep {
	id: string;
	targetSelector: string | null;
	placement: TutorialPlacement;
	titleKey: string;
	bodyKey: string;
	optional?: boolean;
}

export const TUTORIAL_VERSION = 1;

export const tutorialSteps: readonly TutorialStep[] = [
	{
		id: 'welcome',
		targetSelector: null,
		placement: 'center',
		titleKey: 'tutorial_welcome_title',
		bodyKey: 'tutorial_welcome_body'
	},
	{
		id: 'life-controls',
		targetSelector: '[data-tutorial="life-controls"]',
		placement: 'bottom',
		titleKey: 'tutorial_life_title',
		bodyKey: 'tutorial_life_body'
	},
	{
		id: 'player-details',
		targetSelector: '[data-tutorial="player-details"]',
		placement: 'bottom',
		titleKey: 'tutorial_player_title',
		bodyKey: 'tutorial_player_body'
	},
	{
		id: 'player-data-tabs',
		targetSelector: '[data-tutorial="player-data-tabs"]',
		placement: 'bottom',
		titleKey: 'tutorial_tabs_title',
		bodyKey: 'tutorial_tabs_body'
	},
	{
		id: 'commander-drag',
		targetSelector: '[data-tutorial="commander-drag"]',
		placement: 'bottom',
		titleKey: 'tutorial_commander_title',
		bodyKey: 'tutorial_commander_body'
	},
	{
		id: 'emblem-dungeon',
		targetSelector: '[data-tutorial="emblem-menu"]',
		placement: 'bottom',
		titleKey: 'tutorial_emblem_title',
		bodyKey: 'tutorial_emblem_body'
	},
	{
		id: 'scryfall',
		targetSelector: '[data-tutorial="scryfall-search"]',
		placement: 'bottom',
		titleKey: 'tutorial_scryfall_title',
		bodyKey: 'tutorial_scryfall_body'
	},
	{
		id: 'turn-counter',
		targetSelector: '[data-tutorial="turn-counter"]',
		placement: 'top',
		titleKey: 'tutorial_turn_title',
		bodyKey: 'tutorial_turn_body'
	},
	{
		id: 'game-timer',
		targetSelector: '[data-tutorial="global-timer"]',
		placement: 'bottom',
		titleKey: 'tutorial_timer_title',
		bodyKey: 'tutorial_timer_body'
	},
	{
		id: 'history-charts',
		targetSelector: '[data-tutorial="history-menu"]',
		placement: 'bottom',
		titleKey: 'tutorial_history_title',
		bodyKey: 'tutorial_history_body'
	},
	{
		id: 'p2p-sync',
		targetSelector: '[data-tutorial="sync-menu"]',
		placement: 'bottom',
		titleKey: 'tutorial_sync_title',
		bodyKey: 'tutorial_sync_body'
	},
	{
		id: 'achievements',
		targetSelector: '[data-tutorial="achievements-menu"]',
		placement: 'bottom',
		titleKey: 'tutorial_achievements_title',
		bodyKey: 'tutorial_achievements_body'
	},
	{
		id: 'settings',
		targetSelector: '[data-tutorial="settings-menu"]',
		placement: 'bottom',
		titleKey: 'tutorial_settings_title',
		bodyKey: 'tutorial_settings_body'
	},
	{
		id: 'finish',
		targetSelector: null,
		placement: 'center',
		titleKey: 'tutorial_finish_title',
		bodyKey: 'tutorial_finish_body'
	}
];
