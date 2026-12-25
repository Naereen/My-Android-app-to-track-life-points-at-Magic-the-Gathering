export type UsualTokenId =
	| 'treasure'
	| 'food'
	| 'clue'
	| 'blood'
	| 'map'
	| 'gold'
	| 'lander'
	| 'mutagen'
	| 'vibranium'
	| 'heartwood'
	| 'lotus'
	| 'meteorite'
	| 'powerstone'
	| 'incubator'
	| 'junk'
	| 'shard'
	| 'munitions'
	| 'feather'
	| 'etherium_cell'
	| 'icy_manalith'
	| 'land_mine';

export type UsualTokenDefinition = {
	id: UsualTokenId;
	emoji: string;
	nameKey: string;
	query: string;
};

export const USUAL_TOKENS: readonly UsualTokenDefinition[] = [
	{
		id: 'treasure',
		emoji: '🪙',
		nameKey: 'usual_token_treasure',
		query: '!"Treasure" type=Treasure type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'food',
		emoji: '🍲',
		nameKey: 'usual_token_food',
		query: '!"Food" type=Food type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'clue',
		emoji: '🔎',
		nameKey: 'usual_token_clue',
		query: '!"Clue" type=Clue type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'blood',
		emoji: '🩸',
		nameKey: 'usual_token_blood',
		query: '!"Blood" type=Blood type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'map',
		emoji: '🗺️',
		nameKey: 'usual_token_map',
		query: '!"Map" type=Map type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'gold',
		emoji: '🏅',
		nameKey: 'usual_token_gold',
		query: '!"Gold" type=Gold type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'lander',
		emoji: '🚀',
		nameKey: 'usual_token_lander',
		query: '!"Lander" type=Lander type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'mutagen',
		emoji: '🧬',
		nameKey: 'usual_token_mutagen',
		query: '!"Mutagen" type=Mutagen type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'vibranium',
		emoji: '📳',
		nameKey: 'usual_token_vibranium',
		query: '!"Vibranium" type=Vibranium type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'heartwood',
		emoji: '🌳',
		nameKey: 'usual_token_heartwood',
		query: '!"Heartwood" type=Heartwood type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'lotus',
		emoji: '🪷',
		nameKey: 'usual_token_lotus',
		query: '!"Lotus" type=Lotus type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'meteorite',
		emoji: '☄️',
		nameKey: 'usual_token_meteorite',
		query: '!"Meteorite" type=Meteorite type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'powerstone',
		emoji: '🔋',
		nameKey: 'usual_token_powerstone',
		query: '!"Powerstone" type=Powerstone type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'incubator',
		emoji: '🧪',
		nameKey: 'usual_token_incubator',
		query: '!"Incubator" type=Incubator type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'junk',
		emoji: '🗑️',
		nameKey: 'usual_token_junk',
		query: '!"Junk" type=Junk type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'shard',
		emoji: '🔮',
		nameKey: 'usual_token_shard',
		query: '!"Shard" type=Shard type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'munitions',
		emoji: '💥',
		nameKey: 'usual_token_munitions',
		query: '!"Munitions" type=Munitions type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'feather',
		emoji: '🪶',
		nameKey: 'usual_token_feather',
		query: '!"Feather" type=Feather type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'etherium_cell',
		emoji: '💠',
		nameKey: 'usual_token_etherium_cell',
		query: '!"Etherium Cell" type=Etherium type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'icy_manalith',
		emoji: '🧊',
		nameKey: 'usual_token_icy_manalith',
		query: '!"Icy Manalith" type=Manalith type=token order:released dir:desc -is:dfc'
	},
	{
		id: 'land_mine',
		emoji: '💣',
		nameKey: 'usual_token_land_mine',
		query: '!"Land Mine" type=Mine type=token order:released dir:desc -is:dfc'
	}
] as const;

export type UsualTokenCounts = Partial<Record<UsualTokenId, number>>;

export const getUsualToken = (tokenId: UsualTokenId): UsualTokenDefinition | undefined =>
	USUAL_TOKENS.find((token) => token.id === tokenId);

export const buildUsualTokenScryfallQuery = (tokenId: UsualTokenId): string => {
	return getUsualToken(tokenId)?.query ?? '';
};

export const buildUsualTokenScryfallUrl = (tokenId: UsualTokenId): string => {
	const query = buildUsualTokenScryfallQuery(tokenId);
	return `https://scryfall.com/search?q=${encodeURIComponent(query)}&unique=prints&as=grid&order=released&dir=desc`;
};

export const normalizeUsualTokenCounts = (input: unknown): UsualTokenCounts => {
	if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
	const source = input as Record<string, unknown>;
	const normalized: UsualTokenCounts = {};
	for (const token of USUAL_TOKENS) {
		const value = source[token.id];
		if (typeof value === 'number' && Number.isFinite(value)) {
			normalized[token.id] = Math.max(0, Math.floor(value));
		} else {
			normalized[token.id] = 0;
		}
	}
	return normalized;
};
