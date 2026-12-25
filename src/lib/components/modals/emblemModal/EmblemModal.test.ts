import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const modalSource = readFileSync(
	resolve(process.cwd(), 'src/lib/components/modals/emblemModal/EmblemModal.svelte'),
	'utf-8'
);

describe('Ring emblem overlay', () => {
	it('opens preset Ring and Start Your Engines cards directly from status effects', () => {
		const verticalSource = readFileSync(
			resolve(process.cwd(), 'src/lib/components/player/PlayerVertical.svelte'),
			'utf-8'
		);
		const horizontalSource = readFileSync(
			resolve(process.cwd(), 'src/lib/components/player/PlayerHorizontal.svelte'),
			'utf-8'
		);

		for (const source of [verticalSource, horizontalSource]) {
			expect(source).toContain("openEmblemPreset('tltr', 'H13', id)");
			expect(source).toContain("openEmblemPreset('tdft', '14', id)");
		}
	});

	it('links Ring and Speed overlays to the clicked player when a target is stored', () => {
		expect(modalSource).toContain('emblemTargetPlayerId');
		expect(modalSource).toContain('linkedRingBearerTargetPlayer');
		expect(modalSource).toContain('linkedSpeedTargetPlayer');
		expect(modalSource).toContain('player.id === $emblemTargetPlayerId');
		expect(modalSource).toContain('ringBearerTargetPlayer =');
		expect(modalSource).toContain('speedTargetPlayer =');
	});

	it('only shows on the front face and keeps a continuously running pulse', () => {
		expect(modalSource).toContain('isRingTemptsYouCard && currentFaceIndex === 0');
		expect(modalSource).toContain('level === ringBearerLevel + 1');
		expect(modalSource).toContain('setPlayerStatusNumeric(ringBearerTargetPlayer.id');
		expect(modalSource).toContain('handleRingZoneClick(level)');
		expect(modalSource).toContain('@keyframes ring-tempts-border-pulse');
		expect(modalSource).toContain('animation: ring-tempts-border-pulse 2.4s ease-in-out infinite');
		expect(modalSource).toContain('animation-play-state: running');
		expect(modalSource).toContain('@media (prefers-reduced-motion: reduce)');
	});

	it('pulses from intense red to orange', () => {
		expect(modalSource).toContain('rgba(255, 45, 45, 1)');
		expect(modalSource).toContain('rgba(255, 177, 67, 1)');
		expect(modalSource).toContain('0 0 64px');
	});

	it('falls back to the maximum Ring level when no turn player is available', () => {
		expect(modalSource).toContain('$appState.currentTurn >= 0');
		expect(modalSource).toMatch(/activePlayers\.reduce\(/);
		expect(modalSource).toContain('playerLevel > highestLevel');
	});

	it('supports exact level selection for both level-down and level-up zones', () => {
		expect(modalSource).toContain('if (zoneLevel < ringBearerLevel)');
		expect(modalSource).toContain('setRingLevel(zoneLevel)');
		expect(modalSource).toContain('if (zoneLevel === ringBearerLevel)');
		expect(modalSource).toContain('setRingLevel(ringBearerLevel - 1)');
		expect(modalSource).toContain('if (zoneLevel === ringBearerLevel + 1)');
	});

	it('opens the Start Your Engines face at speed 0-3 and Max Speed at speed 4', () => {
		expect(modalSource).toContain('isStartYourEnginesCard && speedLevel === 4 ? 1 : 0');
		expect(modalSource).toContain('startYourEngineSpeed');
	});

	it('adds clickable circular speed overlays with an alive-player maximum fallback', () => {
		expect(modalSource).toContain('speed-level-circle--level-1');
		expect(modalSource).toContain('speed-level-circle--level-2');
		expect(modalSource).toContain('speed-level-circle--level-3');
		expect(modalSource).toContain('speed-level-circle--level-4');
		expect(modalSource).toContain('@keyframes speed-level-border-pulse');
		expect(modalSource).toContain('rgba(184, 82, 18, 1)');
		expect(modalSource).toContain('rgba(174, 236, 255, 1)');
		expect(modalSource).toContain('0 0 64px');
		expect(modalSource).toContain(
			'aliveActivePlayers = activePlayers.filter((player) => !player.isDead)'
		);
		expect(modalSource).toContain('$appSettings.showNextPlayerButton');
		expect(modalSource).toContain('setPlayerStatusNumeric(speedTargetPlayer.id');
	});

	it('uses the exact normalized level geometry', () => {
		expect(modalSource).toContain('left: 6.5%');
		expect(modalSource).toContain('right: 6.5%');
		expect(modalSource).toContain('top: 47.329%');
		expect(modalSource).toContain('height: 8.868%');
		expect(modalSource).toContain('top: 56.517%');
		expect(modalSource).toContain('height: 9.936%');
		expect(modalSource).toContain('top: 66.774%');
		expect(modalSource).toContain('height: 12.821%');
		expect(modalSource).toContain('top: 79.808%');
		expect(modalSource).toContain(`.ring-tempts-level-zone--level-4 {
		top: 79.808%;
		height: 12.821%;
	}`);
		expect(modalSource).not.toContain('height: 10.684%');
	});
});

describe('Dungeon room hybrid overlay', () => {
	it('renders registry-backed room zones and room-aware pawn stacking', () => {
		expect(modalSource).toContain('DUNGEON_ROOM_ZONES');
		expect(modalSource).toContain('dungeon-room-zone');
		expect(modalSource).toContain('dungeon-room-zone--active');
		expect(modalSource).toContain('dungeon-room-zone--reachable');
		expect(modalSource).toContain('getStackedMeeplePosition');
		expect(modalSource).toContain('computePawnOffsets');
		expect(modalSource).toContain('handleDungeonRoomClick');
		expect(modalSource).toContain('--dungeon-active-color');
		expect(modalSource).toContain('dungeonActiveColor');
	});

	it('snaps drags, exposes hovered targets, and handles drag cancellation', () => {
		expect(modalSource).toContain('hoveredDungeonRoomId');
		expect(modalSource).toContain('findNearestRoom');
		expect(modalSource).toContain('anchorXPct');
		expect(modalSource).toContain('cancelMeepleDrag');
	});

	it('supports reduced motion and safe unsupported dungeon names', () => {
		expect(modalSource).toContain('@media (prefers-reduced-motion: reduce)');
		expect(modalSource).toContain('getDungeonSlugFromEmblem');
	});

	it('clears reset positions and supports mouse pointer dragging', () => {
		expect(modalSource).toContain('clearDungeonMeeplePosition');
		expect(modalSource).toContain('forceDungeonMeeplesRedraw(selectedDungeonId)');
		expect(modalSource).toContain('room.isWaitingRoom');
		expect(modalSource).toContain('(index + 1) / (activePlayers.length + 1)');
		expect(modalSource).toContain('emblemTargetPlayerId.set(playerId)');
		expect(modalSource).toContain('on:pointerdown={(event) => beginMeeplePointerDrag');
		expect(modalSource).toContain('on:pointermove={(event) => updateMeeplePointerDrag');
		expect(modalSource).toContain('on:pointerup={(event) => finishMeeplePointerDrag');
		expect(modalSource).toContain('dungeonMarkerPositions');
		expect(modalSource).toContain('recomputeDungeonMarkerPositions');
		expect(modalSource).toContain('dungeon-room-zone--waiting-room');
		expect(modalSource).toContain('!room.isWaitingRoom');
		expect(modalSource).toContain('pointer-events: none');
		expect(modalSource).toContain('border: 0');
		expect(modalSource).toContain('room?.isWaitingRoom');
		expect(modalSource).toContain('y: waitingRoom.anchorYPct / 100');
		expect(modalSource).toContain('dungeonResetActive = true');
		expect(modalSource).toContain('dungeonResetActive = false');
		expect(modalSource).toContain('dungeonRoomActiveColors');
		expect(modalSource).toContain('occupants.length === 1');
		expect(modalSource).toContain('recomputeDungeonRoomActiveColors');
	});

	it('records dungeon exploration and completion from drag and room-tap moves', () => {
		expect(modalSource).toContain('recordAchievementDungeonRoomVisit');
		expect(modalSource).toContain('nearestRoom?.id');
		expect(modalSource).toContain('recordAchievementDungeonRoomVisit(selectedDungeonSlug, roomId)');
		expect(modalSource).toContain('isRoomMoveAllowed');
		expect(modalSource).toContain('blockedWaitingPosition');
	});
});
