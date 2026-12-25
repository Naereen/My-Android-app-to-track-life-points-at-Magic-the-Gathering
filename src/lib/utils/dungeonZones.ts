import { DUNGEON_ROOM_ZONES, type DungeonRoomZone } from '$lib/data/dungeonZones';

export type PawnOffset = { xPct: number; yPct: number };
export type PawnPosition = { x: number; y: number; roomId?: string };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const getRoomById = (
	dungeonId: string | null | undefined,
	roomId: string | null | undefined
): DungeonRoomZone | undefined => {
	if (!dungeonId || !roomId) return undefined;
	return DUNGEON_ROOM_ZONES[dungeonId]?.find((room) => room.id === roomId);
};

export const findNearestRoom = (
	dungeonId: string | null | undefined,
	xPct: number,
	yPct: number
): DungeonRoomZone | undefined => {
	if (!dungeonId || !Number.isFinite(xPct) || !Number.isFinite(yPct)) return undefined;
	const rooms = DUNGEON_ROOM_ZONES[dungeonId];
	if (!rooms?.length) return undefined;
	const x = clamp(xPct, 0, 100);
	const y = clamp(yPct, 0, 100);

	let nearest = rooms[0];
	let nearestDistance = Number.POSITIVE_INFINITY;
	for (const room of rooms) {
		const dx = x - room.anchorXPct;
		const dy = y - room.anchorYPct;
		const distance = dx * dx + dy * dy;
		if (distance < nearestDistance) {
			nearest = room;
			nearestDistance = distance;
		}
	}
	return nearest;
};

export const getReachableNextRooms = (
	dungeonId: string | null | undefined,
	currentRoomId: string | null | undefined
): string[] => {
	const room = getRoomById(dungeonId, currentRoomId);
	if (!room) return [];
	const roomIds = new Set((DUNGEON_ROOM_ZONES[dungeonId ?? ''] ?? []).map((item) => item.id));
	return room.nextRoomIds.filter((roomId) => roomIds.has(roomId));
};

export const isRoomMoveAllowed = (
	dungeonId: string | null | undefined,
	currentRoomId: string | null | undefined,
	targetRoomId: string | null | undefined
): boolean => {
	if (!targetRoomId) return false;
	const target = getRoomById(dungeonId, targetRoomId);
	if (!target) return false;
	if (!currentRoomId) return true;
	const current = getRoomById(dungeonId, currentRoomId);
	if (!current) return true;
	if (targetRoomId === currentRoomId) return true;
	if (!current.isWaitingRoom) return true;
	return getReachableNextRooms(dungeonId, currentRoomId).includes(targetRoomId);
};

export const computePawnOffsets = (count: number, index: number): PawnOffset => {
	const safeCount = Math.max(1, Math.floor(Number.isFinite(count) ? count : 1));
	const safeIndex = Math.max(0, Math.floor(Number.isFinite(index) ? index : 0));
	if (safeCount <= 1) return { xPct: 0, yPct: 0 };

	if (safeCount === 2) {
		return safeIndex % 2 === 0 ? { xPct: -2.5, yPct: 0 } : { xPct: 2.5, yPct: 0 };
	}
	if (safeCount === 3) {
		const offsets: PawnOffset[] = [
			{ xPct: -2.5, yPct: 2.2 },
			{ xPct: 2.5, yPct: 2.2 },
			{ xPct: 0, yPct: -2.8 }
		];
		return offsets[safeIndex % offsets.length];
	}

	const xPositions = [-3, 3];
	const yPositions = [-2.5, 2.5];
	return {
		xPct: xPositions[safeIndex % 2],
		yPct: yPositions[Math.floor(safeIndex / 2) % 2]
	};
};

export const getDungeonSlugFromEmblem = (
	selectedName: string | null | undefined
): string | null => {
	const name = (selectedName ?? '').trim().toLowerCase();
	if (!name) return null;
	if (name.includes('undercity')) return 'undercity';
	if (name.includes('tomb of annihilation')) return 'tomb-of-annihilation';
	if (name.includes('lost mine of phandelver')) return 'lost-mine-of-phandelver';
	if (name.includes('dungeon of the mad mage')) return 'dungeon-of-the-mad-mage';
	if (name.includes('baldur') && name.includes('wilderness')) return 'baldurs-gate-wilderness';
	return null;
};

export const migrateLegacyDungeonPosition = (
	dungeonId: string | null | undefined,
	position: PawnPosition | null | undefined
): PawnPosition | null => {
	if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) return null;
	if (position.roomId) {
		const room = getRoomById(dungeonId, position.roomId);
		if (room) {
			return {
				x: position.x,
				y: position.y,
				roomId: room.id
			};
		}
	}
	const room = findNearestRoom(dungeonId, position.x * 100, position.y * 100);
	if (!room) return null;
	return { x: room.anchorXPct / 100, y: room.anchorYPct / 100, roomId: room.id };
};
