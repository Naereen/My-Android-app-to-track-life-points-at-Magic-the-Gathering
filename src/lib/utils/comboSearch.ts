import { Capacitor, CapacitorHttp } from '@capacitor/core';
import {
	Configuration,
	FetchError,
	ResponseError,
	VariantsApi,
	type FetchAPI
} from '@space-cow-media/spellbook-client';

export type ComboProviderId = 'commander-spellbook' | 'edh-combos';

export type ComboResult = {
	id: string;
	provider: ComboProviderId;
	cards: string[];
	colorIdentity: string[];
	prerequisites: string[];
	steps: string[];
	results: string[];
	url: string;
	manaNeeded?: string;
};

export type ComboSearchResponse = {
	items: ComboResult[];
	total?: number;
	nextCursor?: string | null;
	provider: ComboProviderId;
};

export type ComboSearchOptions = {
	colors?: string[];
	cursor?: string | null;
	signal?: AbortSignal;
	timeoutMs?: number;
	basePath?: string;
};

export interface ComboProvider {
	search(query: string, options?: ComboSearchOptions): Promise<ComboSearchResponse>;
}

export type ComboSearchErrorCode =
	| 'offline'
	| 'timeout'
	| 'aborted'
	| 'rate-limit'
	| 'http'
	| 'network'
	| 'invalid-response';

export class ComboSearchError extends Error {
	readonly code: ComboSearchErrorCode;
	readonly status?: number;

	constructor(code: ComboSearchErrorCode, message: string, status?: number) {
		super(message);
		this.name = 'ComboSearchError';
		this.code = code;
		this.status = status;
	}
}

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const uniqueStrings = (values: string[]): string[] =>
	Array.from(new Set(values.map((value) => value.trim()).filter((value) => value.length > 0)));

export const normalizeComboQuery = (query: string): string =>
	query.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

export const normalizeComboColors = (colors: string[] = []): string[] =>
	uniqueStrings(
		colors
			.map((color) => color.toUpperCase())
			.filter((color) => ['W', 'U', 'B', 'R', 'G', 'C'].includes(color))
	).sort(
		(a, b) => ['W', 'U', 'B', 'R', 'G', 'C'].indexOf(a) - ['W', 'U', 'B', 'R', 'G', 'C'].indexOf(b)
	);

export const buildCommanderSpellbookQuery = (query: string, colors: string[] = []): string => {
	const terms = [normalizeComboQuery(query)];
	const normalizedColors = normalizeComboColors(colors);
	if (normalizedColors.length > 0) {
		terms.push(`ci:${normalizedColors.join('').toLowerCase()}`);
	}
	return terms.filter((term) => term.length > 0).join(' ');
};

export const buildCommanderSpellbookUrl = (id: string): string =>
	`https://commanderspellbook.com/combo/${encodeURIComponent(id)}/`;

export const buildCommanderSpellbookSearchUrl = (query: string, colors: string[] = []): string => {
	const searchQuery = buildCommanderSpellbookQuery(query, colors);
	return `https://commanderspellbook.com/search/?q=${encodeURIComponent(searchQuery)}`;
};

export const getCommanderSpellbookBasePath = (dev: boolean, hostname: string): string =>
	dev && hostname.length > 0 && !['localhost', '127.0.0.1', '::1'].includes(hostname)
		? '/api/commander-spellbook'
		: 'https://backend.commanderspellbook.com';

const extractStringList = (value: unknown): string[] => {
	if (!Array.isArray(value)) return [];
	const result: string[] = [];
	for (const item of value) {
		if (typeof item === 'string') {
			result.push(item.trim());
			continue;
		}
		if (!isRecord(item)) continue;
		const name =
			(typeof item.name === 'string' && item.name) ||
			(isRecord(item.feature) && typeof item.feature.name === 'string' ? item.feature.name : null);
		if (name) result.push(name.trim());
	}
	return uniqueStrings(result);
};

const splitDescription = (description: unknown): string[] => {
	if (typeof description !== 'string') return [];
	const normalized = description.trim();
	if (!normalized) return [];
	const newlineParts = normalized
		.split(/\r?\n/)
		.map((part) => part.trim())
		.filter((part) => part.length > 0);
	if (newlineParts.length > 1) return newlineParts;
	return normalized
		.split(/(?<=[.!?])\s+/)
		.map((part) => part.trim())
		.filter((part) => part.length > 0);
};

export const normalizeCommanderVariant = (raw: unknown): ComboResult | null => {
	if (!isRecord(raw)) return null;
	const id = typeof raw.id === 'string' ? raw.id.trim() : '';
	if (!id) return null;

	const cards: string[] = [];
	if (Array.isArray(raw.uses)) {
		for (const use of raw.uses) {
			if (!isRecord(use) || !isRecord(use.card)) continue;
			if (typeof use.card.name === 'string') cards.push(use.card.name.trim());
		}
	}

	const identity =
		typeof raw.identity === 'string'
			? raw.identity
					.toUpperCase()
					.split('')
					.filter((color) => ['W', 'U', 'B', 'R', 'G', 'C'].includes(color))
			: [];

	const prerequisites = uniqueStrings([
		...(typeof raw.easyPrerequisites === 'string' ? [raw.easyPrerequisites] : []),
		...(typeof raw.notablePrerequisites === 'string' ? [raw.notablePrerequisites] : []),
		...extractStringList(raw.requires)
	]);

	return {
		id,
		provider: 'commander-spellbook',
		cards: uniqueStrings(cards),
		colorIdentity: uniqueStrings(identity),
		prerequisites,
		steps: splitDescription(raw.description),
		results: extractStringList(raw.produces),
		url: buildCommanderSpellbookUrl(id),
		...(typeof raw.manaNeeded === 'string' && raw.manaNeeded.trim()
			? { manaNeeded: raw.manaNeeded.trim() }
			: {})
	};
};

export const parseCommanderSpellbookResponse = (payload: unknown): ComboSearchResponse => {
	if (!isRecord(payload) || !Array.isArray(payload.results)) {
		throw new ComboSearchError('invalid-response', 'Malformed Commander Spellbook response');
	}
	const items = payload.results
		.map(normalizeCommanderVariant)
		.filter((item): item is ComboResult => item !== null);
	const total = typeof payload.count === 'number' ? payload.count : undefined;
	const nextCursor =
		typeof payload.next === 'string' ? payload.next : payload.next == null ? null : undefined;
	return {
		items,
		...(total !== undefined ? { total } : {}),
		nextCursor: nextCursor ?? null,
		provider: 'commander-spellbook'
	};
};

export class CommanderSpellbookProvider implements ComboProvider {
	async search(query: string, options: ComboSearchOptions = {}): Promise<ComboSearchResponse> {
		const normalizedQuery = normalizeComboQuery(query);
		if (!normalizedQuery) return { items: [], provider: 'commander-spellbook', nextCursor: null };

		const combinedQuery = buildCommanderSpellbookQuery(normalizedQuery, options.colors);

		if (typeof navigator !== 'undefined' && navigator.onLine === false) {
			throw new ComboSearchError('offline', 'The device is offline');
		}

		const timeoutMs = options.timeoutMs ?? 10_000;
		const timeoutController = new AbortController();
		const timeoutId = globalThis.setTimeout(() => timeoutController.abort(), timeoutMs);
		const abort = () => timeoutController.abort();
		options.signal?.addEventListener('abort', abort, { once: true });
		if (options.signal?.aborted) abort();

		try {
			let fetchApi: FetchAPI | undefined;
			const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
			const basePath =
				options.basePath?.trim() || getCommanderSpellbookBasePath(import.meta.env.DEV, hostname);
			if (Capacitor.isNativePlatform()) {
				fetchApi = async (input, init) => {
					const response = await CapacitorHttp.request({
						url: input.toString(),
						method: 'GET',
						headers: { Accept: 'application/json' },
						responseType: 'json',
						connectTimeout: timeoutMs,
						readTimeout: timeoutMs
					});
					const data =
						typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
					return new Response(data, {
						status: response.status,
						headers: { 'Content-Type': 'application/json' }
					});
				};
			}

			const variants = new VariantsApi(
				new Configuration({
					basePath: Capacitor.isNativePlatform()
						? 'https://backend.commanderspellbook.com'
						: basePath,
					headers: { Accept: 'application/json' },
					...(fetchApi ? { fetchApi } : {})
				})
			);
			const payload = await variants.variantsList(
				{
					q: combinedQuery,
					limit: 30,
					...(options.cursor ? { offset: Number(options.cursor) || undefined } : {})
				},
				{ signal: timeoutController.signal }
			);
			return parseCommanderSpellbookResponse({
				count: payload.count,
				next: payload.next,
				results: payload.results
			});
		} catch (error) {
			if (options.signal?.aborted) {
				throw new ComboSearchError('aborted', 'Combo search aborted');
			}
			if (timeoutController.signal.aborted) {
				throw new ComboSearchError('timeout', 'Commander Spellbook request timed out');
			}
			if (error instanceof ComboSearchError) throw error;
			if (error instanceof ResponseError) {
				if (error.response.status === 429) {
					throw new ComboSearchError('rate-limit', 'Commander Spellbook rate limit reached', 429);
				}
				throw new ComboSearchError(
					'http',
					`Commander Spellbook returned HTTP ${error.response.status}`,
					error.response.status
				);
			}
			if (error instanceof FetchError) {
				throw new ComboSearchError('network', 'Could not reach Commander Spellbook');
			}
			if (error instanceof SyntaxError) {
				throw new ComboSearchError('invalid-response', 'Malformed Commander Spellbook response');
			}
			if (error instanceof TypeError) {
				throw new ComboSearchError('network', 'Could not reach Commander Spellbook');
			}
			throw new ComboSearchError('network', 'Could not reach Commander Spellbook');
		} finally {
			globalThis.clearTimeout(timeoutId);
			options.signal?.removeEventListener('abort', abort);
		}
	}
}

type CacheEntry = { response: ComboSearchResponse; expiresAt: number };

export class ComboSearchCache {
	private readonly entries = new Map<string, CacheEntry>();

	constructor(
		private readonly maxEntries = 30,
		private readonly ttlMs = 60_000
	) {}

	key(provider: ComboProviderId, query: string, colors: string[] = []): string {
		return `${provider}|${normalizeComboQuery(query)}|${normalizeComboColors(colors).join('')}`;
	}

	get(provider: ComboProviderId, query: string, colors: string[] = []): ComboSearchResponse | null {
		const key = this.key(provider, query, colors);
		const entry = this.entries.get(key);
		if (!entry) return null;
		if (entry.expiresAt <= Date.now()) {
			this.entries.delete(key);
			return null;
		}
		this.entries.delete(key);
		this.entries.set(key, entry);
		return entry.response;
	}

	set(
		provider: ComboProviderId,
		query: string,
		colors: string[],
		response: ComboSearchResponse
	): void {
		const key = this.key(provider, query, colors);
		this.entries.delete(key);
		this.entries.set(key, { response, expiresAt: Date.now() + this.ttlMs });
		while (this.entries.size > this.maxEntries) {
			const oldest = this.entries.keys().next().value as string | undefined;
			if (oldest === undefined) break;
			this.entries.delete(oldest);
		}
	}

	clear(): void {
		this.entries.clear();
	}
}
