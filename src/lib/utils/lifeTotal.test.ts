import { describe, expect, it } from 'vitest';
import {
	formatLifeTotal,
	lifeTotalInput,
	lifeTotalJsonReplacer,
	lifeTotalJsonReviver,
	parseLifeTotal
} from './lifeTotal';

describe('life totals', () => {
	it('parses safe integers and the infinity shorthand without accepting invalid input', () => {
		expect(parseLifeTotal(' oo ')).toBe(Infinity);
		expect(parseLifeTotal('∞')).toBe(Infinity);
		expect(parseLifeTotal('-10000')).toBe(-10000);
		expect(parseLifeTotal(String(Number.MAX_SAFE_INTEGER))).toBe(Number.MAX_SAFE_INTEGER);
		expect(parseLifeTotal('9007199254740992')).toBeNull();
		expect(parseLifeTotal('')).toBeNull();
		expect(parseLifeTotal('2e3')).toBeNull();
		expect(lifeTotalInput(Infinity)).toBe('oo');
	});

	it('formats large values with bounded compact suffixes', () => {
		expect(formatLifeTotal(-999)).toEqual({ number: '-999', suffix: '' });
		expect(formatLifeTotal(1000)).toEqual({ number: '1', suffix: 'k' });
		expect(formatLifeTotal(-12345)).toEqual({ number: '-12.3', suffix: 'k' });
		expect(formatLifeTotal(999999)).toEqual({ number: '1', suffix: 'M' });
		expect(formatLifeTotal(Number.MAX_SAFE_INTEGER)).toEqual({ number: '9.01', suffix: 'Q' });
		expect(formatLifeTotal(Infinity)).toEqual({ number: '∞', suffix: '' });
	});

	it('round trips infinity without changing ordinary strings', () => {
		const original = { lifeTotal: Infinity, name: 'Infinity', nested: [Infinity, 20] };
		const encoded = JSON.stringify(original, lifeTotalJsonReplacer);
		expect(JSON.parse(encoded, lifeTotalJsonReviver)).toEqual(original);
	});
});
