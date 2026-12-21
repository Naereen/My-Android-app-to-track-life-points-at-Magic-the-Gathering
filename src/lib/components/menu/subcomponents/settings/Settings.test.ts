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
});
