export const safeStorageGet = (storage: Storage | undefined, key: string): string | null => {
	if (!storage) return null;
	try {
		return storage.getItem(key);
	} catch {
		return null;
	}
};

export const safeStorageSet = (
	storage: Storage | undefined,
	key: string,
	value: string
): boolean => {
	if (!storage) return false;
	try {
		storage.setItem(key, value);
		return true;
	} catch {
		return false;
	}
};

export const safeStorageRemove = (storage: Storage | undefined, key: string): boolean => {
	if (!storage) return false;
	try {
		storage.removeItem(key);
		return true;
	} catch {
		return false;
	}
};

export const safeStorageParse = <T>(
	raw: string | null,
	reviver?: (this: unknown, key: string, value: unknown) => unknown
): T | null => {
	if (!raw) return null;
	try {
		return JSON.parse(raw, reviver) as T;
	} catch {
		return null;
	}
};
