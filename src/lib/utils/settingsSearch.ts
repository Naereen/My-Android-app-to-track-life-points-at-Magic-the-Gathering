export interface SettingSearchMetadata {
	title: string;
	description?: string;
	category?: string;
	keywords?: string[];
}

export interface HighlightSegment {
	text: string;
	match: boolean;
}

export const normalizeSearchText = (text: string): string =>
	text
		.normalize('NFD')
		.toLowerCase()
		.replace(/\p{Diacritic}/gu, '')
		.trim();

const isSearchWordCharacter = (char: string): boolean => /[\p{L}\p{N}]/u.test(char);

const getWordStartMatches = (
	text: string,
	token: string
): Array<{ start: number; end: number }> => {
	const matches: Array<{ start: number; end: number }> = [];
	let from = 0;

	while (from < text.length) {
		const found = text.indexOf(token, from);
		if (found === -1) break;

		const previous = found > 0 ? text.slice(found - 1, found) : '';
		if (!previous || !isSearchWordCharacter(previous)) {
			matches.push({ start: found, end: found + token.length });
		}
		from = found + 1;
	}

	return matches;
};

export const matchesSettingQuery = (setting: SettingSearchMetadata, query: string): boolean => {
	const normalizedQuery = normalizeSearchText(query);
	if (!normalizedQuery) return true;

	const searchableText = normalizeSearchText(
		[
			setting.title,
			setting.description ?? '',
			setting.category ?? '',
			...(setting.keywords ?? [])
		].join(' ')
	);
	const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
	return tokens.every((token) => getWordStartMatches(searchableText, token).length > 0);
};

export const splitHighlightSegments = (text: string, query: string): HighlightSegment[] => {
	const normalizedQuery = normalizeSearchText(query);
	if (!text || !normalizedQuery) return [{ text, match: false }];

	const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
	if (tokens.length === 0) return [{ text, match: false }];

	const chars = Array.from(text);
	const normalizedChars: string[] = [];
	const originalIndexes: number[] = [];
	const originalCharacterLengths: number[] = [];
	let originalOffset = 0;

	for (const originalChar of chars) {
		for (const char of originalChar.normalize('NFD').toLowerCase()) {
			if (/\p{Diacritic}/u.test(char)) continue;
			normalizedChars.push(char);
			for (let unit = 0; unit < char.length; unit += 1) {
				originalIndexes.push(originalOffset);
				originalCharacterLengths.push(originalChar.length);
			}
		}
		originalOffset += originalChar.length;
	}

	const normalizedText = normalizedChars.join('');
	const ranges: Array<{ start: number; end: number }> = [];

	for (const token of tokens) {
		for (const match of getWordStartMatches(normalizedText, token)) {
			const normalizedEnd = match.end;
			const start = originalIndexes[match.start];
			const endIndex = Math.min(normalizedEnd - 1, originalIndexes.length - 1);
			const end =
				endIndex >= 0 ? originalIndexes[endIndex] + originalCharacterLengths[endIndex] : start;
			if (start !== undefined && end > start) ranges.push({ start, end });
		}
	}

	if (ranges.length === 0) return [{ text, match: false }];

	ranges.sort((a, b) => a.start - b.start);
	const merged: Array<{ start: number; end: number }> = [];
	for (const range of ranges) {
		const previous = merged.at(-1);
		if (previous && range.start <= previous.end) {
			previous.end = Math.max(previous.end, range.end);
		} else {
			merged.push({ ...range });
		}
	}

	const segments: HighlightSegment[] = [];
	let cursor = 0;
	for (const range of merged) {
		if (range.start > cursor) {
			segments.push({ text: text.slice(cursor, range.start), match: false });
		}
		segments.push({ text: text.slice(range.start, range.end), match: true });
		cursor = range.end;
	}
	if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false });
	return segments;
};
