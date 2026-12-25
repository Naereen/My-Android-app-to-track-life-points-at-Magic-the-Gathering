import { describe, expect, it } from 'vitest';
import { DUNGEON_ROOM_ZONES } from '$lib/data/dungeonZones';
import {
	computePawnOffsets,
	findNearestRoom,
	getReachableNextRooms,
	getRoomById,
	getDungeonSlugFromEmblem,
	isRoomMoveAllowed,
	migrateLegacyDungeonPosition
} from './dungeonZones';

const dungeonIds = [
	'undercity',
	'tomb-of-annihilation',
	'lost-mine-of-phandelver',
	'dungeon-of-the-mad-mage',
	'baldurs-gate-wilderness'
];

describe('dungeon room registry', () => {
	it('contains all official dungeons, including Wilderness, with valid start and final rooms', () => {
		for (const dungeonId of dungeonIds) {
			const rooms = DUNGEON_ROOM_ZONES[dungeonId];
			expect(rooms, dungeonId).toBeDefined();
			const waitingRooms = rooms.filter((room) => room.isWaitingRoom);
			expect(waitingRooms, dungeonId).toHaveLength(1);
			expect(waitingRooms[0]).toMatchObject({
				id: 'waiting-room',
				xPct: 4.5,
				yPct: 4,
				widthPct: 91,
				heightPct: 8.2,
				anchorXPct: 50,
				anchorYPct: 8.1
			});
			expect(waitingRooms[0].nextRoomIds).toHaveLength(1);
			expect(rooms.map((room) => room.id)).toContain(waitingRooms[0].nextRoomIds[0]);
			expect(rooms.filter((room) => room.isStart)).toHaveLength(1);
			expect(rooms.filter((room) => room.isFinal).length).toBeGreaterThanOrEqual(1);
		}
	});

	it('has valid geometry and next-room references', () => {
		for (const dungeonId of dungeonIds) {
			const rooms = DUNGEON_ROOM_ZONES[dungeonId];
			const ids = new Set(rooms.map((room) => room.id));
			for (const room of rooms) {
				expect(room.xPct).toBeGreaterThanOrEqual(0);
				expect(room.yPct).toBeGreaterThanOrEqual(0);
				expect(room.xPct).toBeLessThanOrEqual(100);
				expect(room.yPct).toBeLessThanOrEqual(100);
				expect(room.widthPct).toBeGreaterThanOrEqual(0);
				expect(room.heightPct).toBeGreaterThanOrEqual(0);
				expect(room.xPct + room.widthPct).toBeLessThanOrEqual(100);
				expect(room.yPct + room.heightPct).toBeLessThanOrEqual(100);
				for (const nextRoomId of room.nextRoomIds) {
					expect(ids.has(nextRoomId), `${dungeonId}:${room.id}->${nextRoomId}`).toBe(true);
				}
			}
		}
	});
});

describe('dungeon room lookups and snapping', () => {
	it('maps official dungeon names including the fifth Wilderness dungeon', () => {
		expect(getDungeonSlugFromEmblem("Baldur's Gate Wilderness")).toBe('baldurs-gate-wilderness');
		expect(getDungeonSlugFromEmblem('Baldur’s Gate: The Wilderness')).toBe(
			'baldurs-gate-wilderness'
		);
		expect(getDungeonSlugFromEmblem('Unknown Dungeon')).toBeNull();
	});

	it('allows Waiting Room Meeples to move only to the first room', () => {
		expect(isRoomMoveAllowed('undercity', 'waiting-room', 'secret-entrance')).toBe(true);
		expect(isRoomMoveAllowed('undercity', 'waiting-room', 'forge')).toBe(false);
		expect(isRoomMoveAllowed('undercity', 'waiting-room', 'waiting-room')).toBe(true);
		expect(isRoomMoveAllowed('tomb-of-annihilation', 'waiting-room', 'trapped-entry')).toBe(true);
		expect(
			isRoomMoveAllowed('lost-mine-of-phandelver', 'waiting-room', 'temple-of-dumathoin')
		).toBe(false);
		expect(isRoomMoveAllowed('dungeon-of-the-mad-mage', 'waiting-room', 'yawning-portal')).toBe(
			true
		);
		expect(isRoomMoveAllowed('baldurs-gate-wilderness', 'waiting-room', 'crash-landing')).toBe(
			true
		);
		expect(isRoomMoveAllowed('baldurs-gate-wilderness', 'waiting-room', 'goblin-camp')).toBe(false);
		expect(isRoomMoveAllowed('unknown', 'waiting-room', 'secret-entrance')).toBe(false);
	});

	it('finds rooms and safely handles unknown or malformed inputs', () => {
		expect(findNearestRoom('undercity', 50, 24.65)?.id).toBe('secret-entrance');
		expect(findNearestRoom('undercity', 0, 0)?.id).toBe('forge');
		expect(findNearestRoom('undercity', 100, 100)?.id).toBe('catacombs');
		expect(findNearestRoom('undercity', 50, 82.2)?.id).toBe('throne-of-the-dead-three');
		expect(findNearestRoom('baldurs-gate-wilderness', 50, 17.75)?.id).toBe('crash-landing');
		expect(findNearestRoom('baldurs-gate-wilderness', 50, 50)).toBeDefined();
		expect(findNearestRoom('undercity', Number.NaN, 50)).toBeUndefined();
		expect(getRoomById('undercity', 'forge')?.label).toBe('Forge');
		expect(getRoomById('unknown', 'forge')).toBeUndefined();
		expect(getRoomById('undercity', 'unknown')).toBeUndefined();
	});

	it('returns only valid reachable next rooms', () => {
		expect(getReachableNextRooms('undercity', 'secret-entrance')).toEqual(['forge', 'lost-well']);
		expect(getReachableNextRooms('undercity', 'waiting-room')).toEqual(['secret-entrance']);
		expect(getReachableNextRooms('tomb-of-annihilation', 'waiting-room')).toEqual([
			'trapped-entry'
		]);
		expect(getReachableNextRooms('lost-mine-of-phandelver', 'waiting-room')).toEqual([
			'cave-entrance'
		]);
		expect(getReachableNextRooms('dungeon-of-the-mad-mage', 'waiting-room')).toEqual([
			'yawning-portal'
		]);
		expect(getReachableNextRooms('baldurs-gate-wilderness', 'waiting-room')).toEqual([
			'crash-landing'
		]);
		expect(getReachableNextRooms('undercity', 'throne-of-the-dead-three')).toEqual([]);
		expect(getReachableNextRooms('unknown', 'secret-entrance')).toEqual([]);
		expect(getReachableNextRooms('undercity', 'unknown')).toEqual([]);
	});

	it('migrates legacy free coordinates and room IDs without throwing', () => {
		expect(migrateLegacyDungeonPosition('undercity', { x: 0.5, y: 0.2465 })).toEqual({
			x: 0.5,
			y: 0.2465,
			roomId: 'secret-entrance'
		});
		expect(
			migrateLegacyDungeonPosition('undercity', { x: 0.72, y: 0.363, roomId: 'lost-well' })
		).toEqual({ x: 0.72, y: 0.363, roomId: 'lost-well' });
		expect(migrateLegacyDungeonPosition('unknown', { x: 0.5, y: 0.5 })).toBeNull();
		expect(migrateLegacyDungeonPosition('undercity', null)).toBeNull();
		expect(migrateLegacyDungeonPosition('undercity', { x: Number.NaN, y: 0.5 })).toBeNull();
	});
});

describe('multi-pawn offsets', () => {
	it('uses no offset for one pawn and deterministic non-identical offsets for stacks', () => {
		expect(computePawnOffsets(1, 0)).toEqual({ xPct: 0, yPct: 0 });
		for (const count of [2, 3, 4, 5]) {
			const offsets = Array.from({ length: count }, (_, index) => computePawnOffsets(count, index));
			expect(
				new Set(offsets.map((offset) => `${offset.xPct}:${offset.yPct}`)).size
			).toBeGreaterThan(1);
			expect(computePawnOffsets(count, 0)).toEqual(computePawnOffsets(count, 0));
		}
	});
});
