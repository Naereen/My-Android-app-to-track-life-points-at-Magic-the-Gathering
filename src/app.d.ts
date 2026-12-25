// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
declare global {
	namespace App {
		namespace AppState {
			type Menu =
				| 'settings'
				| 'resources'
				| 'randomizer'
				| 'emblem'
				| 'vanguard'
				| 'treachery'
				| 'bounty'
				| 'planechase'
				| 'archenemy'
				| 'history'
				| '';
		}

		namespace Settings {
			type PlayerCount = 2 | 3 | 4 | 5 | 6 | 7 | 8;
			type ThreePlayerLayout = 'classic' | 'inverted';
			type FourPlayerLayout = 'matrix' | 'stacked';
			type SixPlayerLayout = 'one' | 'two';
			type EightPlayerLayout = 'classic' | 'sides';

			type Data = {
				playerCount: PlayerCount;
				threePlayerLayout: ThreePlayerLayout;
				fourPlayerLayout: FourPlayerLayout;
				sixPlayerLayout: SixPlayerLayout;
				eightPlayerLayout: EightPlayerLayout;

				startingLife: number;
				allowNegativeLife: boolean;
				showTempLife: boolean;
				showLifeChangeAnimations: boolean;

				showPoison: boolean;
				showCommanderDamage: boolean;
				showStatusEffects: boolean;

				orientation: Player.Orientation;
				keepScreenOn: boolean;
				enableVibration: boolean;
				theme: 'system' | 'light' | 'dark';
				language: string;

				showResourcesPanel: boolean;
				resourceOrder: App.Resources.Resource[];
				resourceCounts: Record<App.Resources.Resource, number>;

				defaultBackground?: string | null;
				enableBackgroundAttribution: boolean;

				autoRotateLayout: boolean;
				layoutZoom: number;

				// misc
				confirmOnReset: boolean;
				confirmOnPlayerRemove: boolean;
			};
		}
		namespace Player {
			type LifeMoveType = 'subtract' | 'add';
			type Orientation = 'up' | 'down' | 'left' | 'right';

			type Data = {
				id: number;
				lifeTotal: number;
				playerName: string;
				color: string;
				vanguard?: import('$lib/utils/scryfall').ScryfallEmblemCard | null;
				vanguardChoices?: import('$lib/utils/scryfall').ScryfallEmblemCard[];
				treacheryRole?: import('$lib/utils/treachery').TreacheryRole | null;
				treacheryCard?: import('$lib/utils/treachery').TreacheryCard | null;
				treacherySeen?: boolean;
				backgroundImage?: string | string[] | null;
				tempLifeDiff: number;
				breakingGlassDamage?: number;
				breakingGlassRoots?: {
					id: string;
					xPct: number;
					yPct: number;
					stage: number;
					createdAt: number;
				}[];
				backgroundArtist?: string | null;
				backgroundSet?: string | null;
				poison?: number;
				statusEffects?: {
					monarch?: boolean;
					initiative?: boolean;
					ascend?: boolean;
					storied?: boolean;
					dayNight?: boolean;
					roturier?: boolean;
					ko?: boolean;
					energy?: number;
					experience?: number;
					rad?: number;
					acorn?: number;
					ticket?: number;
					commandTax?: number;
					commandTaxBySource?: number[];
					commanderDamage?: number[];
					commanderDamageBySource?: number[][];
					partnerMode?: boolean;
					ringBearer?: number;
					startYourEngineSpeed?: number;
					// allow indexing for custom/unknown status keys
					[key: string]: boolean | number | number[] | number[][] | undefined;
				};
				usualTokens?: Partial<
					Record<
						| 'treasure'
						| 'food'
						| 'gold'
						| 'shard'
						| 'clue'
						| 'blood'
						| 'powerstone'
						| 'incubator'
						| 'map'
						| 'junk'
						| 'lander'
						| 'mutagen'
						| 'vibranium'
						| 'heartwood'
						| 'feather'
						| 'etherium_cell'
						| 'icy_manalith'
						| 'land_mine'
						| 'lotus'
						| 'meteorite'
						| 'munitions'
						| 'rock',
						number
					>
				>;
				allowNegativeLife?: boolean;
				highlighted: boolean;
				isFirst: boolean;
				isDead: boolean;
			};
		}

		namespace Resources {
			type Resource = 'white' | 'blue' | 'black' | 'red' | 'green' | 'waste' | 'storm';
		}
	}
}

export { App };
