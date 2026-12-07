export const MAX_LIFE_TOTAL = Number.MAX_SAFE_INTEGER;

export function parseLifeTotal(input: string): number | null {
	const value = input.trim();
	if (/^(oo|∞)$/i.test(value)) return Infinity;
	if (!/^[+-]?\d+$/.test(value)) return null;
	const number = Number(value);
	return Number.isSafeInteger(number) ? number : null;
}

export function lifeTotalInput(value: number): string {
	return value === Infinity ? 'oo' : String(value);
}

export function formatLifeTotalLabel(value: number): string {
	return value === Infinity ? '∞' : String(value);
}

export function formatLifeTotal(value: number): { number: string; suffix: string } {
	if (value === Infinity) return { number: '∞', suffix: '' };
	const absolute = Math.abs(value);
	if (absolute < 1000) return { number: String(value), suffix: '' };
	const suffixes = ['k', 'M', 'B', 'T', 'Q'];
	let unit = Math.min(Math.floor(Math.log10(absolute) / 3), suffixes.length);
	let scaled = value / 1000 ** unit;
	let suffix = suffixes[unit - 1];

	const decimalPlaces = (amount: number, currentSuffix: string) => {
		const magnitude = Math.abs(amount);
		if (Number.isInteger(amount)) return 0;
		if (currentSuffix === 'k') return 1;
		if (magnitude < 10) return 2;
		if (magnitude < 100) return 1;
		return 0;
	};

	let places = decimalPlaces(scaled, suffix);
	let roundedText = scaled.toFixed(places);
	let rounded = Number(roundedText);
	if (Math.abs(rounded) >= 1000 && unit < suffixes.length) {
		unit++;
		scaled = value / 1000 ** unit;
		suffix = suffixes[unit - 1];
		places = decimalPlaces(scaled, suffix);
		roundedText = scaled.toFixed(places);
	}
	if (
		suffix === 'k' &&
		Math.abs(scaled) >= 1 &&
		Math.abs(scaled) < 10 &&
		!Number.isInteger(scaled)
	) {
		// Keep one decimal in the 1k range: 1024 is 1.0k, while 1000 is 1k.
		roundedText = scaled.toFixed(1);
	} else if (places > 0) {
		roundedText = roundedText.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
	}
	return { number: roundedText, suffix };
}

export function lifeTotalJsonReplacer(_key: string, value: unknown): unknown {
	return value === Infinity ? { __mtgLifeInfinity: true } : value;
}

export function lifeTotalJsonReviver(_key: string, value: unknown): unknown {
	if (
		value &&
		typeof value === 'object' &&
		Object.keys(value).length === 1 &&
		'__mtgLifeInfinity' in value &&
		value.__mtgLifeInfinity === true
	)
		return Infinity;
	return value;
}
