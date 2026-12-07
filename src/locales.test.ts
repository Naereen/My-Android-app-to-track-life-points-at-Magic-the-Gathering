import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const localesDir = join(process.cwd(), 'src', 'locales');

const readLocale = (fileName: string) =>
	JSON.parse(readFileSync(join(localesDir, fileName), 'utf-8')) as Record<string, string>;

describe('locale files', () => {
	it('keep all locales in sync with the French and English key sets', () => {
		const frenchKeys = Object.keys(readLocale('fr.json')).sort();
		const englishKeys = Object.keys(readLocale('en.json')).sort();
		expect(frenchKeys).toEqual(englishKeys);

		const localeFiles = readdirSync(localesDir)
			.filter((fileName) => fileName.endsWith('.json'))
			.sort();

		for (const localeFile of localeFiles) {
			expect(
				Object.keys(readLocale(localeFile)).sort(),
				`${localeFile} should match en.json keys`
			).toEqual(englishKeys);
		}
	});
});
