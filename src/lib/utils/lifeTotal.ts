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

export function formatLifeTotal(value: number): { number: string; suffix: string } {
	if (value === Infinity) return { number: '∞', suffix: '' };
	const absolute = Math.abs(value);
	if (absolute < 1000) return { number: String(value), suffix: '' };
	const suffixes = ['k', 'M', 'B', 'T', 'Q'];
	let unit = Math.min(Math.floor(Math.log10(absolute) / 3), suffixes.length);
	let scaled = value / 1000 ** unit;
	let rounded = Number(scaled.toPrecision(3));
	if (Math.abs(rounded) >= 1000 && unit < suffixes.length) {
		unit++;
		scaled = value / 1000 ** unit;
		rounded = Number(scaled.toPrecision(3));
	}
	return { number: String(rounded), suffix: suffixes[unit - 1] };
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
