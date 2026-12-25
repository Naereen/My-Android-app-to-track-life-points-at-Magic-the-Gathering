import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomizeTone, type Tone } from './gameplaySound';

describe('gameplay sound randomization', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('randomizes frequency, timing, gain, filtering, and detune while preserving tone identity', () => {
		vi.spyOn(Math, 'random').mockReturnValue(0);

		const original: Tone = {
			frequency: 600,
			toFrequency: 900,
			duration: 0.1,
			wave: 'triangle',
			gain: 0.02,
			filterStartHz: 2000,
			filterEndHz: 800,
			detuneCents: 4,
			attack: 0.01,
			release: 0.08
		};

		const randomized = randomizeTone(original);

		expect(randomized.wave).toBe(original.wave);
		expect(randomized.frequency).toBeLessThan(original.frequency);
		expect(randomized.toFrequency).toBeLessThan(original.toFrequency!);
		expect(randomized.duration).toBeLessThan(original.duration);
		expect(randomized.gain).toBeLessThan(original.gain);
		expect(randomized.filterStartHz).toBeLessThan(original.filterStartHz!);
		expect(randomized.filterEndHz).toBeLessThan(original.filterEndHz!);
		expect(randomized.detuneCents).toBeLessThan(original.detuneCents!);
		expect(randomized.attack).toBeLessThan(original.attack!);
		expect(randomized.release).toBeLessThan(original.release!);
		expect(original.frequency).toBe(600);
	});

	it('keeps randomized values inside conservative bounds', () => {
		vi.spyOn(Math, 'random').mockReturnValue(1);

		const original: Tone = {
			frequency: 1000,
			toFrequency: 800,
			duration: 0.2,
			wave: 'square',
			gain: 0.03,
			filterStartHz: 3000,
			filterEndHz: 1500,
			detuneCents: -4,
			attack: 0.02,
			release: 0.1
		};

		const randomized = randomizeTone(original);

		expect(randomized.frequency).toBeGreaterThan(original.frequency);
		expect(randomized.toFrequency).toBeGreaterThan(original.toFrequency!);
		expect(randomized.duration).toBeGreaterThan(original.duration);
		expect(randomized.gain).toBeGreaterThan(original.gain);
		expect(randomized.filterStartHz).toBeGreaterThan(original.filterStartHz!);
		expect(randomized.filterEndHz).toBeGreaterThan(original.filterEndHz!);
		expect(randomized.detuneCents).toBeGreaterThan(original.detuneCents!);
		expect(randomized.attack).toBeGreaterThan(original.attack!);
		expect(randomized.release).toBeGreaterThan(original.release!);
	});
});

describe('engine rev sound', () => {
	it('plays the bundled WAV at 10 percent volume', () => {
		const source = readFileSync(resolve(process.cwd(), 'src/lib/utils/gameplaySound.ts'), 'utf-8');

		expect(source).toContain('engineRevAudio.volume = 0.1');
		expect(source).toContain('/sounds/mario-kart-gameboy-advance-starting-your-engine.mp3');
	});
});

describe('first player selection sound', () => {
	it('plays the bundled Pokémon MP3 at 10 percent volume', () => {
		const source = readFileSync(resolve(process.cwd(), 'src/lib/utils/gameplaySound.ts'), 'utf-8');
		const playerSource = readFileSync(resolve(process.cwd(), 'src/lib/store/player.ts'), 'utf-8');

		expect(source).toContain('firstPlayerSelectionAudio.volume = 0.05');
		expect(source).toContain(
			'/sounds/Pokemon_Red__1998__Game_Freak__Nintendo__Starting-sound-12seconds.mp3'
		);
		expect(source).toContain('firstPlayerSelectionAudio.pause()');
		expect(playerSource).toContain('playFirstPlayerSelectionSound();');
		expect(playerSource).toContain('stopFirstPlayerSelectionSound();');
	});
});

describe('coin gain sounds', () => {
	it('bundles distinct single-coin and many-coins Mario Kart cues', () => {
		const source = readFileSync(resolve(process.cwd(), 'src/lib/utils/gameplaySound.ts'), 'utf-8');

		expect(source).toContain('/sounds/mario-kart-gameboy-advance-gain-a-coin.mp3');
		expect(source).toContain('/sounds/mario-kart-gameboy-advance-gain-many-coins.mp3');
	});

	it('uses the single cue for dice-2 and the matching coin-menu series cue', () => {
		const modalSource = readFileSync(resolve(process.cwd(), 'src/lib/store/modal.ts'), 'utf-8');
		const coinModalSource = readFileSync(
			resolve(process.cwd(), 'src/lib/components/modals/coinFlipModal/CoinFlipModal.svelte'),
			'utf-8'
		);

		expect(modalSource).toContain("if (type === 'd2')");
		expect(modalSource).toContain('playSingleCoinSound()');
		expect(coinModalSource).toContain('if (totalCoins === 1)');
		expect(coinModalSource).toContain('playManyCoinsSound()');
	});
});

describe('achievement unlock sound', () => {
	it('plays the Zelda secret-discovery MP3 for new achievement notifications', () => {
		const source = readFileSync(resolve(process.cwd(), 'src/lib/utils/gameplaySound.ts'), 'utf-8');
		const notificationSource = readFileSync(
			resolve(
				process.cwd(),
				'src/lib/components/shared/achievementNotification/AchievementNotification.svelte'
			),
			'utf-8'
		);

		expect(source).toContain('/sounds/the-legend-of-zelda-discovering-a-secret-achievement.mp3');
		expect(notificationSource).toContain('playAchievementUnlockSound()');
		expect(notificationSource).toContain('lastNotifiedAchievement');
	});
});

describe('day opening sound', () => {
	it('plays the rooster call when the Day/Night cycle opens the Day state', () => {
		const source = readFileSync(resolve(process.cwd(), 'src/lib/utils/gameplaySound.ts'), 'utf-8');
		const appStateSource = readFileSync(
			resolve(process.cwd(), 'src/lib/store/appState.ts'),
			'utf-8'
		);

		expect(source).toContain('/sounds/rooster-morning-call.mp3');
		expect(appStateSource).toContain("if (nextPhase === 'day') playRoosterMorningCall()");
	});
});

describe('night opening sound', () => {
	it('plays the wolf howl when the Day/Night cycle opens the Night state', () => {
		const source = readFileSync(resolve(process.cwd(), 'src/lib/utils/gameplaySound.ts'), 'utf-8');
		const appStateSource = readFileSync(
			resolve(process.cwd(), 'src/lib/store/appState.ts'),
			'utf-8'
		);

		expect(source).toContain('/sounds/wolf-night-howling.mp3');
		expect(appStateSource).toContain("if (nextPhase === 'night') playWolfNightHowling()");
	});
});

describe('roturier culture step sound', () => {
	it('plays journal pages when the Roturier cycle opens Culture', () => {
		const source = readFileSync(resolve(process.cwd(), 'src/lib/utils/gameplaySound.ts'), 'utf-8');
		const appStateSource = readFileSync(
			resolve(process.cwd(), 'src/lib/store/appState.ts'),
			'utf-8'
		);

		expect(source).toContain('/sounds/journal-pages-flipping.mp3');
		expect(appStateSource).toContain("if (nextPhase === 'culture') playJournalPagesFlipping()");
	});
});

describe('roturier recolte step sound', () => {
	it('plays cutting wood when the Roturier cycle opens Récolte', () => {
		const source = readFileSync(resolve(process.cwd(), 'src/lib/utils/gameplaySound.ts'), 'utf-8');
		const appStateSource = readFileSync(
			resolve(process.cwd(), 'src/lib/store/appState.ts'),
			'utf-8'
		);

		expect(source).toContain('/sounds/cutting-wood.mp3');
		expect(appStateSource).toContain("if (nextPhase === 'recolte') playCuttingWood()");
	});
});

describe('tutorial completion sound', () => {
	it('plays the bundled success MP3 at 20 percent volume when the tutorial concludes', () => {
		const source = readFileSync(resolve(process.cwd(), 'src/lib/utils/gameplaySound.ts'), 'utf-8');
		const overlaySource = readFileSync(
			resolve(process.cwd(), 'src/lib/components/TutorialOverlay.svelte'),
			'utf-8'
		);

		expect(source).toContain(
			'Pokemon_Red__1998__Game_Freak__Nintendo__success-big-object-finishing-the-tutorial.mp3'
		);
		expect(source).toContain('tutorialCompletionAudio.volume = 0.2');
		expect(overlaySource).toContain('playTutorialCompletionSound()');
	});
});

describe('commander damage punch sound', () => {
	it('plays the bundled punch MP3 at 10 percent volume after positive damage', () => {
		const source = readFileSync(resolve(process.cwd(), 'src/lib/utils/gameplaySound.ts'), 'utf-8');
		const playerSource = readFileSync(resolve(process.cwd(), 'src/lib/store/player.ts'), 'utf-8');

		expect(source).toContain('/sounds/punch-sound.mp3');
		expect(source).toContain('punchSoundAudio.volume = 0.1');
		expect(playerSource).toContain('if (delta > 0) playPunchSound()');
	});
});

describe('ring and speed level-up sounds', () => {
	it('bundles distinct regular Ring, max Ring, and max Speed cues', () => {
		const source = readFileSync(resolve(process.cwd(), 'src/lib/utils/gameplaySound.ts'), 'utf-8');

		expect(source).toContain('mario-kart-gameboy-advance-levelup-the-ring.mp3');
		expect(source).toContain('mario-kart-gameboy-advance-maxlevel-the-ring.mp3');
		expect(source).toContain('mario-kart-gameboy-advance-max-speed.mp3');
	});

	it('plays level sounds from the central numeric status setter', () => {
		const playerSource = readFileSync(resolve(process.cwd(), 'src/lib/store/player.ts'), 'utf-8');

		expect(playerSource).toContain("key === 'ringBearer'");
		expect(playerSource).toContain('playMaxRingLevelSound()');
		expect(playerSource).toContain('playRingLevelUpSound()');
		expect(playerSource).toContain("key === 'startYourEngineSpeed'");
		expect(playerSource).toContain('playMaxSpeedSound()');
	});
});
