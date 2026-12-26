import { describe, expect, it, vi } from 'vitest';
import { safeStorageGet, safeStorageParse, safeStorageSet } from './safeStorage';

describe('safeStorage', () => {
	it('falls back safely for malformed JSON', () => {
		expect(safeStorageParse<{ enabled: boolean }>('{broken')).toBeNull();
		expect(safeStorageParse<{ enabled: boolean }>('null')).toBeNull();
		expect(safeStorageParse<{ enabled: boolean }>('{"enabled":true}')?.enabled).toBe(true);
	});

	it('does not throw when storage access or writes are blocked', () => {
		const storage = {
			getItem: vi.fn(() => {
				throw new Error('blocked');
			}),
			setItem: vi.fn(() => {
				throw new Error('quota');
			})
		} as unknown as Storage;

		expect(safeStorageGet(storage, 'corrupted')).toBeNull();
		expect(safeStorageSet(storage, 'corrupted', '{}')).toBe(false);
	});
});
