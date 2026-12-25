import { describe, expect, it } from 'vitest';
import { matchesSettingQuery, normalizeSearchText, splitHighlightSegments } from './settingsSearch';

describe('settingsSearch', () => {
	it('normalizes case, accents, and surrounding whitespace', () => {
		expect(normalizeSearchText('  Effet Écran Fissuré  ')).toBe('effet ecran fissure');
	});

	it('matches empty and whitespace queries', () => {
		const setting = { title: 'Prevent screen sleep' };
		expect(matchesSettingQuery(setting, '')).toBe(true);
		expect(matchesSettingQuery(setting, '   ')).toBe(true);
	});

	it('matches progressively longer word-prefix queries', () => {
		const setting = { title: 'Plot twist', keywords: ['planechase', 'plot'] };
		expect(matchesSettingQuery(setting, 'p')).toBe(true);
		expect(matchesSettingQuery(setting, 'pl')).toBe(true);
		expect(matchesSettingQuery(setting, 'plot')).toBe(true);
		expect(matchesSettingQuery(setting, 'plane')).toBe(true);
	});

	it('does not match the usual-tokens setting for an unrelated removed token', () => {
		const setting = {
			title: 'Suivre les jetons courants par joueur',
			keywords: [
				'usual tokens treasure food gold shard clue blood powerstone lithoforce incubator map junk lander mutagen vibranium heartwood feather etherium cell icy manalith land mine lotus meteorite munitions'
			]
		};
		expect(matchesSettingQuery(setting, 'ro')).toBe(false);
	});

	it('matches progressively longer translated titles', () => {
		const setting = { title: 'Activer le mode Roturier', keywords: ['roturier'] };
		expect(matchesSettingQuery(setting, 'rot')).toBe(true);
		expect(matchesSettingQuery(setting, 'rotu')).toBe(true);
		expect(matchesSettingQuery(setting, 'roturier')).toBe(true);
	});

	it('matches case-insensitively and accent-insensitively', () => {
		expect(matchesSettingQuery({ title: 'Effet Écran Fissuré' }, 'ecran')).toBe(true);
		expect(matchesSettingQuery({ title: 'Verticales' }, 'VE')).toBe(true);
		expect(matchesSettingQuery({ title: 'Verre' }, 've')).toBe(true);
	});

	it('uses AND semantics across all searchable fields', () => {
		const setting = {
			title: 'Turn timer',
			description: 'Countdown for the active player',
			category: 'Timers',
			keywords: ['clock', 'minutes']
		};
		expect(matchesSettingQuery(setting, 'timer clock')).toBe(true);
		expect(matchesSettingQuery(setting, 'timer seconds')).toBe(false);
		expect(matchesSettingQuery(setting, 'minutes active')).toBe(true);
	});

	it('does not match a token inside an unrelated word', () => {
		expect(matchesSettingQuery({ title: 'Options supplémentaires' }, 'pl')).toBe(false);
		expect(matchesSettingQuery({ title: 'Plein écran' }, 'pl')).toBe(true);
		expect(matchesSettingQuery({ title: 'Rechercher Planechase' }, 'pl')).toBe(true);
	});

	it('splits highlight segments while preserving casing and accents', () => {
		expect(splitHighlightSegments('Effet Écran Fissuré', 'ecran')).toEqual([
			{ text: 'Effet ', match: false },
			{ text: 'Écran', match: true },
			{ text: ' Fissuré', match: false }
		]);
	});

	it('handles multiple matches and merged overlapping matches', () => {
		expect(splitHighlightSegments('Vertical Verre', 've')).toEqual([
			{ text: 'Ve', match: true },
			{ text: 'rtical ', match: false },
			{ text: 'Ve', match: true },
			{ text: 'rre', match: false }
		]);
	});

	it('returns a single non-match for empty queries and zero matches', () => {
		expect(splitHighlightSegments('Setting', '')).toEqual([{ text: 'Setting', match: false }]);
		expect(splitHighlightSegments('Setting', 'timer')).toEqual([{ text: 'Setting', match: false }]);
	});

	it('keeps HTML-like and Unicode text as escaped data segments', () => {
		const text = '🎲 <img src=x onerror=alert(1)> Écran';
		expect(splitHighlightSegments(text, 'img ecran')).toEqual([
			{ text: '🎲 <', match: false },
			{ text: 'img', match: true },
			{ text: ' src=x onerror=alert(1)> ', match: false },
			{ text: 'Écran', match: true }
		]);
		expect(splitHighlightSegments('🎲 Écran', 'ecran')).toEqual([
			{ text: '🎲 ', match: false },
			{ text: 'Écran', match: true }
		]);
	});
});
