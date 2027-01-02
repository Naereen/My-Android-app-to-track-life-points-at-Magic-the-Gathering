import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const settingsSource = readFileSync(
	resolve(process.cwd(), 'src/lib/components/menu/subcomponents/settings/Settings.svelte'),
	'utf-8'
);
const appCssSource = readFileSync(resolve(process.cwd(), 'src/app.css'), 'utf-8');

const literalCandidateIds = Array.from(
	settingsSource.matchAll(/data-setting-id="([^"]+)"/g),
	(match) => match[1]
);

describe('Settings toggle row text', () => {
	it('connects each danger animation toggle to its own preference', () => {
		for (const [id, setting, handler] of [
			['danger-flames', 'dangerFlamesEnabled', 'handleDangerFlamesChange'],
			['poison-bubbles', 'poisonBubblesEnabled', 'handlePoisonBubblesChange']
		]) {
			const start = settingsSource.indexOf(`data-setting-id="${id}"`);
			const end = settingsSource.indexOf('</div>', start);
			expect(start).toBeGreaterThan(-1);
			expect(settingsSource.slice(start, end)).toContain(`checked={$appSettings.${setting}}`);
			expect(settingsSource.slice(start, end)).toContain(`on:change={${handler}}`);
		}
	});

	it('attaches a delegated row-click action to the Settings root', () => {
		expect(settingsSource).toContain('use:toggleSettingRowFromText');
		expect(settingsSource).toContain("target.closest('input, button, a, select, textarea, label')");
		expect(settingsSource).toContain('div.flex.items-center.justify-between');
		expect(settingsSource).toContain('checkbox.click()');
		expect(settingsSource).toContain('input[type="checkbox"]:not(:disabled)');
	});

	it('keeps the fullscreen row at the standard settings row height', () => {
		expect(settingsSource).toContain(
			'class="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-white'
		);
		expect(settingsSource).toContain('<ToggleSwitch');
		expect(settingsSource).toContain('checked={isFullscreen}');
		expect(settingsSource).toContain('on:change={toggleFullscreen}');
		expect(settingsSource).not.toContain(
			'{#if showFullscreenButton}\n\t\t\t<div class="px-4 py-3">'
		);
	});

	it('registers every structural control and setting candidate', () => {
		const requiredIds = [
			'players',
			'starting-life',
			'layout-3',
			'layout-4',
			'layout-5',
			'layout-6',
			'layout-8',
			'fullscreen',
			'global-timer',
			'turn-timer',
			'scryfall',
			'combo-search',
			'yawgatog',
			'academy-ruins',
			'usual-tokens',
			'sync',
			'stream-enable',
			'stream-config',
			'about',
			'reset'
		];

		for (const id of requiredIds) {
			expect(literalCandidateIds, `missing DOM candidate ${id}`).toContain(id);
		}
		expect(settingsSource).toContain('data-setting-id={`language-${lang.code}`}');
		expect(new Set(literalCandidateIds).size).toBe(literalCandidateIds.length);
	});

	it('derives searchable text from the DOM with only a compact alias map', () => {
		const aliasStart = settingsSource.indexOf('const settingsSearchAliases');
		const aliasEnd = settingsSource.indexOf('const settingsCandidateSelector', aliasStart);
		expect(aliasStart).toBeGreaterThan(-1);
		expect(aliasEnd).toBeGreaterThan(aliasStart);
		expect(settingsSource.slice(aliasStart, aliasEnd).split('\n').length).toBeLessThan(65);
		expect(settingsSource).not.toContain('registeredSettings');
		expect(settingsSource).toContain('candidate.textContent?.trim() ??');
		expect(settingsSource).toContain('getSettingsSectionTitle(node, candidate)');
		expect(settingsSource).toContain("settingsSearchAliases[candidate.dataset.settingId ?? '']");
		expect(settingsSource).toContain("'combo-search':");
		expect(settingsSource).toContain('yawgatog:');
		expect(settingsSource).toContain("'academy-ruins':");
		expect(settingsSource).toContain("'usual-tokens':");
		expect(settingsSource).not.toMatch(/usual-tokens[^}]*\brock\b/);
		expect(settingsSource).toContain('module de descente');
		expect(settingsSource).toContain('boiscœur');
	});

	it('connects live input and reactive updates to the real Settings content', () => {
		expect(settingsSource).toContain('bind:this={settingsSearchInput}');
		expect(settingsSource).toContain('on:input={handleSettingsSearchInput}');
		expect(settingsSource).toContain('settingsSearchQuery = target.value');
		expect(settingsSource).toContain('runLiveSettingsSearch?.(target.value)');
		expect(settingsSource).toContain('bind:this={settingsContentNode}');
		expect(settingsSource).toContain('use:settingsSearchAction={settingsSearchActionOptions}');
		expect(settingsSource).toContain('runLiveSettingsSearch = apply');
		expect(settingsSource).toContain('afterUpdate(() => {');
		expect(settingsSource).toContain('runLiveSettingsSearch?.(settingsSearchInput.value)');
	});

	it('hides unmatched candidates, containers, separators, and sections with live text', () => {
		expect(settingsSource).toContain("const settingsCandidateSelector = '[data-setting-id]'");
		expect(settingsSource).toContain('setSettingsSearchHidden(candidate, !matches)');
		expect(settingsSource).toMatch(/setSettingsSearchHidden\(\s*container,/);
		expect(settingsSource).toContain(
			'setSettingsSearchHidden(divider, normalizedQuery.length > 0)'
		);
		expect(settingsSource).toContain('setSettingsSearchHidden(section, !sectionMatch)');
		expect(settingsSource).toContain('matchesSettingQuery(metadata, normalizedQuery)');
		expect(appCssSource).toContain("[data-settings-search-hidden='true']");
		expect(appCssSource).toContain('display: none !important');
	});

	it('renders the localized empty state and restores the normal tree when cleared', () => {
		expect(settingsSource).toContain(
			'{#if settingsSearchQuery.trim().length > 0 && settingsMatchCount === 0}'
		);
		expect(settingsSource).toContain(
			"{$_('settings_search_empty')} « {settingsSearchQuery.trim()} »"
		);
		expect(settingsSource).toContain("{$_('settings_search_clear')}");
		expect(settingsSource).toContain('!normalizedQuery ||');
		expect(settingsSource).toContain('setSettingsSearchHidden(section, false)');
		expect(settingsSource).toContain('delete element.dataset.settingsSearchHidden');
	});

	it('keeps highlighting data-safe and outside Svelte-owned text nodes', () => {
		expect(settingsSource).not.toContain('{@html}');
		expect(settingsSource).not.toContain('innerHTML');
		expect(settingsSource).toContain('splitHighlightSegments(textNode.textContent ??');
		expect(settingsSource).toContain('range.setStart(textNode, offset)');
		expect(settingsSource).toContain('new HighlightApi(...ranges)');
		expect(appCssSource).toContain('::highlight(settings-search-match)');
	});
});
