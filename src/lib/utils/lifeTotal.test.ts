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

	it('uses unit-aware decimal precision and removes trailing decimals', () => {
		expect(formatLifeTotal(1024)).toEqual({ number: '1', suffix: 'k' });
		expect(formatLifeTotal(10240)).toEqual({ number: '10.2', suffix: 'k' });
		expect(formatLifeTotal(102400)).toEqual({ number: '102.4', suffix: 'k' });
		expect(formatLifeTotal(1024000)).toEqual({ number: '1.02', suffix: 'M' });
		expect(formatLifeTotal(10240000)).toEqual({ number: '10.2', suffix: 'M' });
		expect(formatLifeTotal(102400000)).toEqual({ number: '102', suffix: 'M' });
		expect(formatLifeTotal(1024000000)).toEqual({ number: '1.02', suffix: 'B' });
		expect(formatLifeTotal(10240000000)).toEqual({ number: '10.2', suffix: 'B' });
		expect(formatLifeTotal(102400000000)).toEqual({ number: '102', suffix: 'B' });
		expect(formatLifeTotal(1024000000000)).toEqual({ number: '1.02', suffix: 'T' });
		expect(formatLifeTotal(10240000000000)).toEqual({ number: '10.2', suffix: 'T' });
		expect(formatLifeTotal(102400000000000)).toEqual({ number: '102', suffix: 'T' });
	});

	it('round trips infinity without changing ordinary strings', () => {
		const original = { lifeTotal: Infinity, name: 'Infinity', nested: [Infinity, 20] };
		const encoded = JSON.stringify(original, lifeTotalJsonReplacer);
		expect(JSON.parse(encoded, lifeTotalJsonReviver)).toEqual(original);
	});
});
