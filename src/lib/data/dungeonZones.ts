export interface DungeonRoomZone {
	id: string;
	label: string;
	xPct: number;
	yPct: number;
	widthPct: number;
	heightPct: number;
	anchorXPct: number;
	anchorYPct: number;
	nextRoomIds: string[];
	isStart?: boolean;
	isFinal?: boolean;
	isWaitingRoom?: boolean;
}

export const OFFICIAL_FOUR_DUNGEONS = [
	'undercity',
	'tomb-of-annihilation',
	'lost-mine-of-phandelver',
	'dungeon-of-the-mad-mage'
] as const;

export type OfficialFourDungeonId = (typeof OFFICIAL_FOUR_DUNGEONS)[number];

export const DUNGEON_ROOM_ZONES: Record<string, DungeonRoomZone[]> = {
	undercity: [
		{
			id: 'waiting-room',
			label: 'Waiting Room (Undercity)',
			xPct: 4.5,
			yPct: 4,
			widthPct: 91,
			heightPct: 8.2,
			anchorXPct: 50,
			anchorYPct: 8.1,
			nextRoomIds: ['secret-entrance'],
			isWaitingRoom: true
		},
		{
			id: 'secret-entrance',
			label: 'Secret Entrance',
			xPct: 6,
			yPct: 18.5,
			widthPct: 88,
			heightPct: 12.3,
			anchorXPct: 50,
			anchorYPct: 24.65,
			nextRoomIds: ['forge', 'lost-well'],
			isStart: true
		},
		{
			id: 'forge',
			label: 'Forge',
			xPct: 6,
			yPct: 30.8,
			widthPct: 44,
			heightPct: 11,
			anchorXPct: 28,
			anchorYPct: 36.3,
			nextRoomIds: ['trap', 'arena']
		},
		{
			id: 'lost-well',
			label: 'Lost Well',
			xPct: 50,
			yPct: 30.8,
			widthPct: 44,
			heightPct: 11,
			anchorXPct: 72,
			anchorYPct: 36.3,
			nextRoomIds: ['arena', 'stash']
		},
		{
			id: 'trap',
			label: 'Trap!',
			xPct: 6,
			yPct: 41.8,
			widthPct: 34.6,
			heightPct: 15.8,
			anchorXPct: 23.3,
			anchorYPct: 49.7,
			nextRoomIds: ['archives']
		},
		{
			id: 'arena',
			label: 'Arena',
			xPct: 40.6,
			yPct: 41.8,
			widthPct: 18.8,
			heightPct: 15.8,
			anchorXPct: 50,
			anchorYPct: 49.7,
			nextRoomIds: ['archives', 'catacombs']
		},
		{
			id: 'stash',
			label: 'Stash',
			xPct: 59.4,
			yPct: 41.8,
			widthPct: 34.6,
			heightPct: 15.8,
			anchorXPct: 76.7,
			anchorYPct: 49.7,
			nextRoomIds: ['catacombs']
		},
		{
			id: 'archives',
			label: 'Archives',
			xPct: 6,
			yPct: 57.6,
			widthPct: 44,
			heightPct: 15,
			anchorXPct: 28,
			anchorYPct: 65.1,
			nextRoomIds: ['throne-of-the-dead-three']
		},
		{
			id: 'catacombs',
			label: 'Catacombs',
			xPct: 50,
			yPct: 57.6,
			widthPct: 44,
			heightPct: 15,
			anchorXPct: 72,
			anchorYPct: 65.1,
			nextRoomIds: ['throne-of-the-dead-three']
		},
		{
			id: 'throne-of-the-dead-three',
			label: 'Throne of the Dead Three',
			xPct: 6,
			yPct: 72.6,
			widthPct: 88,
			heightPct: 19.2,
			anchorXPct: 50,
			anchorYPct: 82.2,
			nextRoomIds: [],
			isFinal: true
		}
	],
	'tomb-of-annihilation': [
		{
			id: 'waiting-room',
			label: 'Waiting Room (Tomb of Annihilation)',
			xPct: 4.5,
			yPct: 4,
			widthPct: 91,
			heightPct: 8.2,
			anchorXPct: 50,
			anchorYPct: 8.1,
			nextRoomIds: ['trapped-entry'],
			isWaitingRoom: true
		},
		{
			id: 'trapped-entry',
			label: 'Trapped Entry',
			xPct: 6.5,
			yPct: 13.5,
			widthPct: 87,
			heightPct: 16,
			anchorXPct: 50,
			anchorYPct: 21.5,
			nextRoomIds: ['veils-of-fear', 'oubliette'],
			isStart: true
		},
		{
			id: 'veils-of-fear',
			label: 'Veils of Fear',
			xPct: 6.5,
			yPct: 29.5,
			widthPct: 43.5,
			heightPct: 18,
			anchorXPct: 28.25,
			anchorYPct: 38.5,
			nextRoomIds: ['sandfall-cell']
		},
		{
			id: 'sandfall-cell',
			label: 'Sandfall Cell',
			xPct: 6.5,
			yPct: 47.5,
			widthPct: 43.5,
			heightPct: 20.5,
			anchorXPct: 28.25,
			anchorYPct: 57.75,
			nextRoomIds: ['cradle-of-the-death-god']
		},
		{
			id: 'oubliette',
			label: 'Oubliette',
			xPct: 50,
			yPct: 29.5,
			widthPct: 43.5,
			heightPct: 38.5,
			anchorXPct: 71.75,
			anchorYPct: 48.75,
			nextRoomIds: ['cradle-of-the-death-god']
		},
		{
			id: 'cradle-of-the-death-god',
			label: 'Cradle of the Death God',
			xPct: 6.5,
			yPct: 68,
			widthPct: 87,
			heightPct: 19.5,
			anchorXPct: 50,
			anchorYPct: 77.75,
			nextRoomIds: [],
			isFinal: true
		}
	],
	'lost-mine-of-phandelver': [
		{
			id: 'waiting-room',
			label: 'Waiting Room (Lost Mine of Phandelver)',
			xPct: 4.5,
			yPct: 4,
			widthPct: 91,
			heightPct: 8.2,
			anchorXPct: 50,
			anchorYPct: 8.1,
			nextRoomIds: ['cave-entrance'],
			isWaitingRoom: true
		},
		{
			id: 'cave-entrance',
			label: 'Cave Entrance',
			xPct: 6.5,
			yPct: 13.5,
			widthPct: 87,
			heightPct: 16.5,
			anchorXPct: 50,
			anchorYPct: 21.75,
			nextRoomIds: ['goblin-lair', 'mine-tunnels'],
			isStart: true
		},
		{
			id: 'goblin-lair',
			label: 'Goblin Lair',
			xPct: 6.5,
			yPct: 30,
			widthPct: 43.5,
			heightPct: 18.5,
			anchorXPct: 28.25,
			anchorYPct: 39.25,
			nextRoomIds: ['storeroom', 'dark-pool']
		},
		{
			id: 'mine-tunnels',
			label: 'Mine Tunnels',
			xPct: 50,
			yPct: 30,
			widthPct: 43.5,
			heightPct: 18.5,
			anchorXPct: 71.75,
			anchorYPct: 39.25,
			nextRoomIds: ['dark-pool', 'fungi-cavern']
		},
		{
			id: 'storeroom',
			label: 'Storeroom',
			xPct: 6.5,
			yPct: 48.5,
			widthPct: 28,
			heightPct: 23.5,
			anchorXPct: 20.5,
			anchorYPct: 60.25,
			nextRoomIds: ['temple-of-dumathoin']
		},
		{
			id: 'dark-pool',
			label: 'Dark Pool',
			xPct: 34.5,
			yPct: 48.5,
			widthPct: 31,
			heightPct: 23.5,
			anchorXPct: 50,
			anchorYPct: 60.25,
			nextRoomIds: ['temple-of-dumathoin']
		},
		{
			id: 'fungi-cavern',
			label: 'Fungi Cavern',
			xPct: 65.5,
			yPct: 48.5,
			widthPct: 28,
			heightPct: 23.5,
			anchorXPct: 79.5,
			anchorYPct: 60.25,
			nextRoomIds: ['temple-of-dumathoin']
		},
		{
			id: 'temple-of-dumathoin',
			label: 'Temple of Dumathoin',
			xPct: 6.5,
			yPct: 72,
			widthPct: 87,
			heightPct: 15.5,
			anchorXPct: 50,
			anchorYPct: 79.75,
			nextRoomIds: [],
			isFinal: true
		}
	],
	'dungeon-of-the-mad-mage': [
		{
			id: 'waiting-room',
			label: 'Waiting Room (Dungeon of the Mad Mage)',
			xPct: 4.5,
			yPct: 4,
			widthPct: 91,
			heightPct: 8.2,
			anchorXPct: 50,
			anchorYPct: 8.1,
			nextRoomIds: ['yawning-portal'],
			isWaitingRoom: true
		},
		{
			id: 'yawning-portal',
			label: 'Yawning Portal',
			xPct: 6.5,
			yPct: 13.5,
			widthPct: 87,
			heightPct: 8.5,
			anchorXPct: 50,
			anchorYPct: 17.75,
			nextRoomIds: ['dungeon-level'],
			isStart: true
		},
		{
			id: 'dungeon-level',
			label: 'Dungeon Level',
			xPct: 6.5,
			yPct: 22,
			widthPct: 87,
			heightPct: 8,
			anchorXPct: 50,
			anchorYPct: 26,
			nextRoomIds: ['goblin-bazaar', 'twisted-caverns']
		},
		{
			id: 'goblin-bazaar',
			label: 'Goblin Bazaar',
			xPct: 6.5,
			yPct: 30,
			widthPct: 43.5,
			heightPct: 15,
			anchorXPct: 28.25,
			anchorYPct: 37.5,
			nextRoomIds: ['lost-level']
		},
		{
			id: 'twisted-caverns',
			label: 'Twisted Caverns',
			xPct: 50,
			yPct: 30,
			widthPct: 43.5,
			heightPct: 15,
			anchorXPct: 71.75,
			anchorYPct: 37.5,
			nextRoomIds: ['lost-level']
		},
		{
			id: 'lost-level',
			label: 'Lost Level',
			xPct: 6.5,
			yPct: 45,
			widthPct: 87,
			heightPct: 7.5,
			anchorXPct: 50,
			anchorYPct: 48.75,
			nextRoomIds: ['runestone-caverns', 'muirals-graveyard']
		},
		{
			id: 'runestone-caverns',
			label: 'Runestone Caverns',
			xPct: 6.5,
			yPct: 52.5,
			widthPct: 43.5,
			heightPct: 15.5,
			anchorXPct: 28.25,
			anchorYPct: 60.25,
			nextRoomIds: ['deep-mines']
		},
		{
			id: 'muirals-graveyard',
			label: "Muiral's Graveyard",
			xPct: 50,
			yPct: 52.5,
			widthPct: 43.5,
			heightPct: 15.5,
			anchorXPct: 71.75,
			anchorYPct: 60.25,
			nextRoomIds: ['deep-mines']
		},
		{
			id: 'deep-mines',
			label: 'Deep Mines',
			xPct: 6.5,
			yPct: 68,
			widthPct: 87,
			heightPct: 7.5,
			anchorXPct: 50,
			anchorYPct: 71.75,
			nextRoomIds: ['mad-wizards-lair']
		},
		{
			id: 'mad-wizards-lair',
			label: "Mad Wizard's Lair",
			xPct: 6.5,
			yPct: 75.5,
			widthPct: 87,
			heightPct: 12,
			anchorXPct: 50,
			anchorYPct: 81.5,
			nextRoomIds: [],
			isFinal: true
		}
	]
};
