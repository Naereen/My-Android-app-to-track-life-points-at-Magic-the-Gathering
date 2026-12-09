import { describe, expect, it } from 'vitest';
import { getDocumentationUrl } from './documentation';

describe('localized application documentation URLs', () => {
	it('uses the English documentation for English and unsupported locales', () => {
		expect(getDocumentationUrl('en')).toContain('/APP-DOCUMENTATION.md');
		expect(getDocumentationUrl('')).toContain('/APP-DOCUMENTATION.md');
		expect(getDocumentationUrl('unknown')).toContain('/APP-DOCUMENTATION.md');
	});

	it('uses French and regionalized Chinese filenames', () => {
		expect(getDocumentationUrl('fr')).toContain('/APP-DOCUMENTATION.fr.md');
		expect(getDocumentationUrl('zh-CN')).toContain('/APP-DOCUMENTATION.zh-CN.md');
	});

	it('uses localized filenames for every supported locale', () => {
		for (const locale of ['de', 'el', 'es', 'it', 'ja', 'ko', 'nl', 'pl', 'pt', 'ru', 'tr']) {
			expect(getDocumentationUrl(locale)).toContain(`/APP-DOCUMENTATION.${locale}.md`);
		}
	});
});
