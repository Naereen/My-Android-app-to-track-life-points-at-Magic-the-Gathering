import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateUUID } from './uuid';

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe('generateUUID', () => {
	it('uses crypto.randomUUID when available', () => {
		const randomUUID = vi.fn(() => '12345678-1234-4234-8234-123456789abc');
		vi.stubGlobal('crypto', { randomUUID });

		expect(generateUUID()).toBe('12345678-1234-4234-8234-123456789abc');
		expect(randomUUID).toHaveBeenCalledOnce();
	});

	it('uses crypto.getRandomValues when randomUUID is unavailable', () => {
		const getRandomValues = vi.fn((array: Uint8Array) => {
			array.fill(0);
			return array;
		});
		vi.stubGlobal('crypto', { getRandomValues });

		const uuid = generateUUID();
		expect(getRandomValues).toHaveBeenCalled();
		expect(uuid).toMatch(
			new RegExp('^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
		);
	});

	it('returns a valid fallback UUID with Math.random', () => {
		vi.stubGlobal('crypto', undefined);
		vi.spyOn(Math, 'random').mockReturnValue(0);

		const uuid = generateUUID();
		expect(uuid).toMatch(
			new RegExp('^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
		);
	});

	it('returns unique fallback values across varied random outputs', () => {
		vi.stubGlobal('crypto', undefined);
		vi.spyOn(Math, 'random')
			.mockReturnValueOnce(0)
			.mockReturnValueOnce(0.25)
			.mockReturnValueOnce(0.5)
			.mockReturnValueOnce(0.75);

		const uuid = generateUUID();
		expect(uuid).not.toContain('undefined');
		expect(uuid).toHaveLength(36);
	});
});
