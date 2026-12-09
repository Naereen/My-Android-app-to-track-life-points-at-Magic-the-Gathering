export const DOCUMENTATION_BASE_URL =
	'https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/blob/main';

const LOCALIZED_DOCUMENTATION_CODES = new Set([
	'de',
	'el',
	'es',
	'fr',
	'it',
	'ja',
	'ko',
	'nl',
	'pl',
	'pt',
	'ru',
	'tr',
	'zh-CN'
]);

export const getDocumentationUrl = (localeCode: string): string => {
	const normalizedLocale = (localeCode || 'en').trim();
	if (normalizedLocale === 'en') {
		return `${DOCUMENTATION_BASE_URL}/APP-DOCUMENTATION.md`;
	}
	if (!LOCALIZED_DOCUMENTATION_CODES.has(normalizedLocale)) {
		return `${DOCUMENTATION_BASE_URL}/APP-DOCUMENTATION.md`;
	}
	return `${DOCUMENTATION_BASE_URL}/APP-DOCUMENTATION.${normalizedLocale}.md`;
};
