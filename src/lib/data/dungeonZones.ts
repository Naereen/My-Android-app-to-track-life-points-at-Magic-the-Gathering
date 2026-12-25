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
	'dungeon-of-the-mad-mage',
	// 'baldurs-gate-wilderness'
] as const;

export type OfficialFourDungeonId = (typeof OFFICIAL_FOUR_DUNGEONS)[number];

export const DUNGEON_ROOM_ZONES: Record<string, DungeonRoomZone[]> = {
	// Undercity
	'undercity': [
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
	// Tomb of Annihilation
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
	// Lost Mine of Phandelver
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
	// Dungeon of the Mad Mage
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
	],
	// Baldur's Gate Wilderness
	'baldurs-gate-wilderness': [
		{
			id: 'waiting-room',
			label: "Waiting Room (Baldur's Gate Wilderness)",
			xPct: 4.5,
			yPct: 4,
			widthPct: 91,
			heightPct: 8.2,
			anchorXPct: 50,
			anchorYPct: 8.1,
			nextRoomIds: ['crash-landing'],
			isWaitingRoom: true
		},
		{
			id: 'crash-landing',
			label: 'Crash Landing',
			xPct: 6,
			yPct: 13.5,
			widthPct: 88,
			heightPct: 8.5,
			anchorXPct: 50,
			anchorYPct: 17.75,
			nextRoomIds: ['goblin-camp', 'emerald-grove', 'aunties-teahouse'],
			isStart: true
		},
		{
			id: 'goblin-camp',
			label: 'Goblin Camp',
			xPct: 6,
			yPct: 22,
			widthPct: 28,
			heightPct: 8,
			anchorXPct: 20,
			anchorYPct: 26,
			nextRoomIds: ['defiled-temple']
		},
		{
			id: 'emerald-grove',
			label: 'Emerald Grove',
			xPct: 34,
			yPct: 22,
			widthPct: 32,
			heightPct: 8,
			anchorXPct: 50,
			anchorYPct: 26,
			nextRoomIds: ['defiled-temple', 'mountain-pass']
		},
		{
			id: 'aunties-teahouse',
			label: "Auntie's Teahouse",
			xPct: 66,
			yPct: 22,
			widthPct: 28,
			heightPct: 8,
			anchorXPct: 80,
			anchorYPct: 26,
			nextRoomIds: ['mountain-pass']
		},
		{
			id: 'defiled-temple',
			label: 'Defiled Temple',
			xPct: 6,
			yPct: 30,
			widthPct: 44,
			heightPct: 8.5,
			anchorXPct: 28,
			anchorYPct: 34.25,
			nextRoomIds: ['ebonlake-grotto', 'grymforge']
		},
		{
			id: 'mountain-pass',
			label: 'Mountain Pass',
			xPct: 50,
			yPct: 30,
			widthPct: 44,
			heightPct: 8.5,
			anchorXPct: 72,
			anchorYPct: 34.25,
			nextRoomIds: ['grymforge', 'githyanki-creche']
		},
		{
			id: 'ebonlake-grotto',
			label: 'Ebonlake Grotto',
			xPct: 6,
			yPct: 38.5,
			widthPct: 28,
			heightPct: 12.5,
			anchorXPct: 20,
			anchorYPct: 44.75,
			nextRoomIds: ['last-light-inn']
		},
		{
			id: 'grymforge',
			label: 'Grymforge',
			xPct: 34,
			yPct: 38.5,
			widthPct: 32,
			heightPct: 12.5,
			anchorXPct: 50,
			anchorYPct: 44.75,
			nextRoomIds: ['last-light-inn', 'reithwin-tollhouse']
		},
		{
			id: 'githyanki-creche',
			label: 'Githyanki Crèche',
			xPct: 66,
			yPct: 38.5,
			widthPct: 28,
			heightPct: 12.5,
			anchorXPct: 80,
			anchorYPct: 44.75,
			nextRoomIds: ['reithwin-tollhouse']
		},
		{
			id: 'last-light-inn',
			label: 'Last Light Inn',
			xPct: 6,
			yPct: 51,
			widthPct: 44,
			heightPct: 8,
			anchorXPct: 28,
			anchorYPct: 55,
			nextRoomIds: ['moonrise-towers', 'gauntlet-of-shar']
		},
		{
			id: 'reithwin-tollhouse',
			label: 'Reithwin Tollhouse',
			xPct: 50,
			yPct: 51,
			widthPct: 44,
			heightPct: 8,
			anchorXPct: 72,
			anchorYPct: 55,
			nextRoomIds: ['gauntlet-of-shar', 'balthazars-lab']
		},
		{
			id: 'moonrise-towers',
			label: 'Moonrise Towers',
			xPct: 6,
			yPct: 59,
			widthPct: 28,
			heightPct: 8,
			anchorXPct: 20,
			anchorYPct: 63,
			nextRoomIds: ['circus-of-the-last-days']
		},
		{
			id: 'gauntlet-of-shar',
			label: 'Gauntlet of Shar',
			xPct: 34,
			yPct: 59,
			widthPct: 27,
			heightPct: 8,
			anchorXPct: 50,
			anchorYPct: 63,
			nextRoomIds: ['circus-of-the-last-days', 'undercity-ruins']
		},
		{
			id: 'balthazars-lab',
			label: "Balthazar's Lab",
			xPct: 61,
			yPct: 59,
			widthPct: 33,
			heightPct: 8,
			anchorXPct: 80,
			anchorYPct: 63,
			nextRoomIds: ['undercity-ruins']
		},
		{
			id: 'circus-of-the-last-days',
			label: 'Circus of the Last Days',
			xPct: 6,
			yPct: 67,
			widthPct: 44,
			heightPct: 8.5,
			anchorXPct: 28,
			anchorYPct: 71.25,
			nextRoomIds: ['steel-watch-foundry', 'ansurs-sanctum']
		},
		{
			id: 'undercity-ruins',
			label: 'Undercity Ruins',
			xPct: 50,
			yPct: 67,
			widthPct: 44,
			heightPct: 8.5,
			anchorXPct: 72,
			anchorYPct: 71.25,
			nextRoomIds: ['ansurs-sanctum', 'temple-of-bhaal']
		},
		{
			id: 'steel-watch-foundry',
			label: 'Steel Watch Foundry',
			xPct: 6,
			yPct: 75.5,
			widthPct: 28,
			heightPct: 16.3,
			anchorXPct: 20,
			anchorYPct: 83.65,
			nextRoomIds: [],
			isFinal: true
		},
		{
			id: 'ansurs-sanctum',
			label: "Ansur's Sanctum",
			xPct: 34,
			yPct: 75.5,
			widthPct: 32,
			heightPct: 16.3,
			anchorXPct: 50,
			anchorYPct: 83.65,
			nextRoomIds: [],
			isFinal: true
		},
		{
			id: 'temple-of-bhaal',
			label: 'Temple of Bhaal',
			xPct: 66,
			yPct: 75.5,
			widthPct: 28,
			heightPct: 16.3,
			anchorXPct: 80,
			anchorYPct: 83.65,
			nextRoomIds: [],
			isFinal: true
		}
	]
	// Add more dungeons here as needed
};
