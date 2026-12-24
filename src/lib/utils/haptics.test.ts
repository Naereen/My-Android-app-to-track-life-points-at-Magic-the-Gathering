import { afterEach, describe, expect, it, vi } from 'vitest';

const settings = vi.hoisted(() => ({ hapticsEnabled: true }));
vi.mock('svelte/store', () => ({
	get: () => settings
}));
vi.mock('$lib/store/appSettings', () => ({ appSettings: {} }));

import { confirm, error, haptic, tap, vibrate } from './haptics';

afterEach(() => {
	settings.hapticsEnabled = true;
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe('haptics', () => {
	it('does nothing when haptics are disabled', () => {
		settings.hapticsEnabled = false;
		const vibrateMock = vi.fn();
		vi.stubGlobal('navigator', { vibrate: vibrateMock });

		tap(50);
		expect(vibrateMock).not.toHaveBeenCalled();
	});

	it('does nothing when vibration is unsupported', () => {
		vi.stubGlobal('navigator', {});
		expect(() => tap(20)).not.toThrow();
	});

	it('vibrates a custom pattern', () => {
		const vibrateMock = vi.fn();
		vi.stubGlobal('navigator', { vibrate: vibrateMock });

		tap([10, 20, 10]);
		expect(vibrateMock).toHaveBeenCalledWith([10, 20, 10]);
	});

	it('provides confirm, error, and symmetric convenience patterns', () => {
		const vibrateMock = vi.fn();
		vi.stubGlobal('navigator', { vibrate: vibrateMock });

		confirm();
		error();
		vibrate(10);

		expect(vibrateMock).toHaveBeenNthCalledWith(1, [20, 10, 20]);
		expect(vibrateMock).toHaveBeenNthCalledWith(2, [40, 20, 40]);
		expect(vibrateMock).toHaveBeenNthCalledWith(3, [20, 10, 20]);
	});

	it('swallows navigator vibration exceptions', () => {
		vi.spyOn(console, 'log').mockImplementation(() => undefined);
		vi.stubGlobal('navigator', {
			vibrate: vi.fn(() => {
				throw new Error('blocked');
			})
		});

		expect(() => tap(20)).not.toThrow();
	});

	it('attaches and updates a haptic click action', () => {
		const vibrateMock = vi.fn();
		vi.stubGlobal('navigator', { vibrate: vibrateMock });
		const node = new (class {
			handlers = new Map<string, EventListener>();
			addEventListener(type: string, handler: EventListener) {
				this.handlers.set(type, handler);
			}
			removeEventListener(type: string, handler: EventListener) {
				this.handlers.delete(type);
			}
			click() {
				this.handlers.get('click')?.(new Event('click'));
			}
		})();
		const action = haptic(node as unknown as HTMLElement, 10);

		action.update(30);
		node.click();
		expect(vibrateMock).toHaveBeenCalledWith(30);

		action.destroy();
		expect(node.handlers.size).toBe(0);
	});

	it('haptic action respects disabled and unsupported states', () => {
		settings.hapticsEnabled = false;
		const vibrateMock = vi.fn();
		vi.stubGlobal('navigator', { vibrate: vibrateMock });
		const node = new (class {
			handlers = new Map<string, EventListener>();
			addEventListener(type: string, handler: EventListener) {
				this.handlers.set(type, handler);
			}
			removeEventListener(type: string, handler: EventListener) {}
		})();
		const action = haptic(node as unknown as HTMLElement);
		node.handlers.get('click')?.(new Event('click'));

		expect(vibrateMock).not.toHaveBeenCalled();
		action.destroy();
	});
});
