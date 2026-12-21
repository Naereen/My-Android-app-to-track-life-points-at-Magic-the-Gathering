import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const settingsSource = readFileSync(
	resolve(process.cwd(), 'src/lib/components/menu/subcomponents/settings/Settings.svelte'),
	'utf-8'
);

describe('Settings toggle row text', () => {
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
});
