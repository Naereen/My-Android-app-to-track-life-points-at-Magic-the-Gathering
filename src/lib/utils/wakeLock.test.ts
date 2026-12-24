import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initWakeLock, setKeepAwake, stopWakeLockManager } from './wakeLock';

const listeners = new Map<string, EventListener>();
const documentStub = {
	visibilityState: 'visible',
	addEventListener: vi.fn((type: string, handler: EventListener) => listeners.set(type, handler)),
	removeEventListener: vi.fn((type: string, handler: EventListener) => listeners.delete(type))
};

beforeEach(() => {
	listeners.clear();
	documentStub.visibilityState = 'visible';
	vi.stubGlobal('document', documentStub);
	vi.stubGlobal('window', {
		addEventListener: vi.fn(),
		removeEventListener: vi.fn()
	});
});

afterEach(() => {
	setKeepAwake(false);
	stopWakeLockManager();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe('wake lock lifecycle', () => {
	it('requests a screen lock when enabled while visible', async () => {
		const sentinel = {
			release: vi.fn(async () => undefined),
			addEventListener: vi.fn()
		};
		const request = vi.fn(async () => sentinel);
		vi.stubGlobal('navigator', { wakeLock: { request } });

		setKeepAwake(true);
		await Promise.resolve();
		expect(request).toHaveBeenCalledWith('screen');
	});

	it('does nothing when Wake Lock is unsupported', () => {
		vi.stubGlobal('navigator', {});
		expect(() => setKeepAwake(true)).not.toThrow();
	});

	it('swallows wake-lock acquisition failures', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		vi.stubGlobal('navigator', {
			wakeLock: { request: vi.fn(async () => Promise.reject({ name: 'NotAllowedError' })) }
		});

		setKeepAwake(true);
		await vi.waitFor(() => expect(console.warn).toHaveBeenCalled());
	});

	it('releases the lock when disabled', async () => {
		const sentinel = {
			release: vi.fn(async () => undefined),
			addEventListener: vi.fn()
		};
		vi.stubGlobal('navigator', { wakeLock: { request: vi.fn(async () => sentinel) } });

		setKeepAwake(true);
		await Promise.resolve();
		setKeepAwake(false);
		await Promise.resolve();
		expect(sentinel.release).toHaveBeenCalled();
	});

	it('registers visibility and unload lifecycle listeners', () => {
		initWakeLock();
		expect(documentStub.addEventListener).toHaveBeenCalledWith(
			'visibilitychange',
			expect.any(Function)
		);
		expect(window.addEventListener).toHaveBeenCalledWith('beforeunload', expect.any(Function));
	});

	it('releases on hidden visibility and reacquires when visible', async () => {
		const request = vi.fn(async () => ({
			release: vi.fn(async () => undefined),
			addEventListener: vi.fn()
		}));
		vi.stubGlobal('navigator', { wakeLock: { request } });
		initWakeLock();
		setKeepAwake(true);
		await Promise.resolve();

		documentStub.visibilityState = 'hidden';
		listeners.get('visibilitychange')?.(new Event('visibilitychange'));
		documentStub.visibilityState = 'visible';
		listeners.get('visibilitychange')?.(new Event('visibilitychange'));
		await Promise.resolve();

		expect(request).toHaveBeenCalled();
	});

	it('stops lifecycle handling and removes listeners', () => {
		initWakeLock();
		stopWakeLockManager();
		expect(documentStub.removeEventListener).toHaveBeenCalledWith(
			'visibilitychange',
			expect.any(Function)
		);
	});
});
