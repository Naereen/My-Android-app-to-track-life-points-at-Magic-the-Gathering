import { addMessages, init } from 'svelte-i18n';

import en from '../../locales/en.json';
import fr from '../../locales/fr.json';
import es from '../../locales/es.json';
import de from '../../locales/de.json';
import it from '../../locales/it.json';
import pt from '../../locales/pt.json';
import ja from '../../locales/ja.json';
import ru from '../../locales/ru.json';
import zhCN from '../../locales/zh-CN.json';
import nl from '../../locales/nl.json';
import pl from '../../locales/pl.json';
import tr from '../../locales/tr.json';
import ko from '../../locales/ko.json';
import el from '../../locales/el.json';

export const SUPPORTED_LOCALES = [
	'en',
	'fr',
	'es',
	'pt',
	'de',
	'it',
	'ja',
	'ru',
	'zh-CN',
	'nl',
	'pl',
	'tr',
	'ko',
	'el'
];

const bundledMessages = {
	en,
	fr,
	es,
	pt,
	de,
	it,
	ja,
	ru,
	'zh-CN': zhCN,
	nl,
	pl,
	tr,
	ko,
	el
};

for (const [locale, messages] of Object.entries(bundledMessages)) {
	try {
		addMessages(locale, messages);
	} catch (error) {
		console.warn(`Unable to bundle locale ${locale}`, error);
	}
}

/** @param {unknown} locale @returns {string|null} */
const normalizeLocale = (locale) => {
	if (typeof locale !== 'string') return null;
	const trimmed = locale.trim();
	if (SUPPORTED_LOCALES.includes(trimmed)) return trimmed;
	const base = trimmed.split(/[-_]/)[0].toLowerCase();
	return SUPPORTED_LOCALES.find((supported) => supported.toLowerCase().startsWith(base)) ?? null;
};

export const resolveInitialLocale = () => {
	try {
		if (typeof localStorage !== 'undefined') {
			const rawSettings = localStorage.getItem('appSettings');
			if (rawSettings) {
				const parsed = JSON.parse(rawSettings);
				const storedLocale = normalizeLocale(parsed?.locale);
				if (storedLocale) return storedLocale;
			}

			const directLocale = normalizeLocale(localStorage.getItem('locale'));
			if (directLocale) return directLocale;
		}
	} catch {
		// Restricted or corrupted storage must not block i18n initialization.
	}

	try {
		return normalizeLocale(globalThis.navigator?.language) ?? 'en';
	} catch {
		return 'en';
	}
};

const initialLocale = resolveInitialLocale();

try {
	init({
		fallbackLocale: 'en',
		initialLocale
	});
} catch (error) {
	console.warn('Unable to initialize the requested locale; using English', error);
	try {
		init({
			fallbackLocale: 'en',
			initialLocale: 'en'
		});
	} catch (fallbackError) {
		console.error('Unable to initialize bundled fallback messages', fallbackError);
	}
}
