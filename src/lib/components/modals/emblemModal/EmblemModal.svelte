<script lang="ts">
	import touchDragMeeple from '$lib/actions/touchDragMeeple';
	import { appSettings } from '$lib/store/appSettings';
	import { appState } from '$lib/store/appState';
	import { players, setPlayerStatusNumeric } from '$lib/store/player';
	import {
		emblemModalOpen,
		emblemState,
		emblemTargetPlayerId,
		closeSelectedEmblem,
		setDungeonMeeplePosition,
		getDungeonMeeplePosition,
		type DungeonMeeplePosition,
		forceDungeonMeeplesRedraw,
		clearDungeonMeeplePosition
	} from '$lib/store/emblem';
	import { LIFE_HISTORY_CHART_COLORS } from '$lib/store/lifeHistory';
	import { playGameplaySound } from '$lib/utils/gameplaySound';
	import { vibrate } from '$lib/utils/haptics';
	import { _ } from 'svelte-i18n';
	import {
		recordAchievementDungeonMeepleMove,
		recordAchievementDungeonRoomVisit
	} from '$lib/store/achievements';
	import { DUNGEON_ROOM_ZONES } from '$lib/data/dungeonZones';
	import {
		computePawnOffsets,
		findNearestRoom,
		getReachableNextRooms,
		isRoomMoveAllowed,
		getDungeonSlugFromEmblem,
		migrateLegacyDungeonPosition
	} from '$lib/utils/dungeonZones';

	let currentFaceIndex = 0;
	let wasOpen = false;
	let dungeonBoardEl: HTMLDivElement | null = null;
	let dungeonImageEl: HTMLImageElement | null = null;
	let activeDungeonDragPlayerId: number | null = null;
	let activeDungeonDragPosition: DungeonMeeplePosition | null = null;
	let activeDungeonDragStartPosition: DungeonMeeplePosition | null = null;
	let activeDungeonDragOffsetPx: { x: number; y: number } | null = null;
	let hoveredDungeonRoomId: string | null = null;
	let selectedDungeonMeeples: Record<number, DungeonMeeplePosition> = {};
	let dungeonMarkerPositions: Record<number, DungeonMeeplePosition> = {};
	let dungeonResetActive = false;
	let dungeonRoomActiveColors: Record<string, string> = {};

	const markerStroke = '#e5e7eb';

	$: selected = $emblemState.selected;
	$: faces = selected?.faces ?? [];
	$: currentFace = faces[currentFaceIndex] ?? null;
	$: activePlayers = ($players ?? []).slice(0, $appSettings.playerCount);
	$: activePlayer = $appState.currentTurn >= 0 ? ($players[$appState.currentTurn] ?? null) : null;
	$: linkedRingBearerTargetPlayer =
		$emblemTargetPlayerId === null
			? null
			: (activePlayers.find((player) => player.id === $emblemTargetPlayerId) ?? null);
	$: ringBearerTargetPlayer =
		linkedRingBearerTargetPlayer ??
		activePlayer ??
		activePlayers.reduce(
			(highest, player) => {
				const highestLevel = Number(highest?.statusEffects?.ringBearer ?? 0);
				const playerLevel = Number(player.statusEffects?.ringBearer ?? 0);
				return playerLevel > highestLevel ? player : highest;
			},
			null as App.Player.Data | null
		);
	$: rawRingBearerLevel = ringBearerTargetPlayer?.statusEffects?.ringBearer ?? 0;
	$: ringBearerLevel = Math.min(
		4,
		Math.max(0, Number.isFinite(rawRingBearerLevel) ? Math.floor(rawRingBearerLevel) : 0)
	);
	$: isRingTemptsYouCard = Boolean(
		selected &&
			/The Ring/i.test(`${selected.name} ${faces.map((face) => face.name).join(' ')}`) &&
			/Tempts You/i.test(
				`${selected.name} ${faces.map((face) => `${face.name} ${face.oracleText ?? ''}`).join(' ')}`
			)
	);
	$: isStartYourEnginesCard = Boolean(
		selected &&
			/(Start Your Engines|Max Speed)/i.test(
				`${selected.name} ${faces.map((face) => `${face.name} ${face.oracleText ?? ''}`).join(' ')}`
			)
	);
	$: aliveActivePlayers = activePlayers.filter((player) => !player.isDead);
	$: linkedSpeedTargetPlayer =
		$emblemTargetPlayerId === null
			? null
			: (activePlayers.find((player) => player.id === $emblemTargetPlayerId) ?? null);
	$: speedTargetPlayer =
		linkedSpeedTargetPlayer ??
		($appSettings.showNextPlayerButton && activePlayer && !activePlayer.isDead
			? activePlayer
			: aliveActivePlayers.reduce(
					(highest, player) => {
						const highestLevel = Number(highest?.statusEffects?.startYourEngineSpeed ?? 0);
						const playerLevel = Number(player.statusEffects?.startYourEngineSpeed ?? 0);
						return playerLevel > highestLevel ? player : highest;
					},
					null as App.Player.Data | null
				));
	$: rawSpeedLevel = speedTargetPlayer?.statusEffects?.startYourEngineSpeed ?? 0;
	$: speedLevel = Math.min(
		4,
		Math.max(0, Number.isFinite(rawSpeedLevel) ? Math.floor(rawSpeedLevel) : 0)
	);
	$: isDungeonCard = Boolean(selected?.faces?.some((face) => /dungeon/i.test(face.typeLine ?? '')));
	$: selectedDungeonId = isDungeonCard ? (selected?.id ?? null) : null;
	$: selectedDungeonMeeples = selectedDungeonId
		? ($emblemState.dungeonMeeples?.[selectedDungeonId] ?? {})
		: {};
	$: selectedDungeonSlug = getDungeonSlugFromEmblem(selected?.name);
	$: dungeonRoomZones = selectedDungeonSlug ? (DUNGEON_ROOM_ZONES[selectedDungeonSlug] ?? []) : [];
	$: dungeonSelectedPlayer =
		$emblemTargetPlayerId !== null
			? (activePlayers.find((player) => player.id === $emblemTargetPlayerId) ?? activePlayer)
			: activePlayer;
	$: dungeonActiveRoomId =
		!dungeonResetActive && dungeonSelectedPlayer && selectedDungeonSlug && selectedDungeonMeeples
			? (() => {
					const candidateRoomId = getMeepleRoomId(
						dungeonSelectedPlayer.id,
						activePlayers.findIndex((player) => player.id === dungeonSelectedPlayer.id)
					);
					if (!candidateRoomId) return null;
					const candidateRoom = DUNGEON_ROOM_ZONES[selectedDungeonSlug]?.find(
						(room) => room.id === candidateRoomId
					);
					if (!candidateRoom) return null;
					return candidateRoomId;
				})()
			: null;
	$: dungeonReachableRoomIds =
		selectedDungeonSlug && dungeonActiveRoomId
			? getReachableNextRooms(selectedDungeonSlug, dungeonActiveRoomId)
			: [];
	$: dungeonActivePlayerIndex = dungeonSelectedPlayer
		? activePlayers.findIndex((player) => player.id === dungeonSelectedPlayer.id)
		: -1;
	$: dungeonActiveColor =
		dungeonSelectedPlayer && dungeonActivePlayerIndex >= 0
			? getMarkerColor(dungeonSelectedPlayer.color, dungeonActivePlayerIndex)
			: '#fbbf24';

	$: if ($emblemModalOpen && !wasOpen) {
		currentFaceIndex = isStartYourEnginesCard && speedLevel === 4 ? 1 : 0;
		wasOpen = true;
	}

	$: if (!selectedDungeonId) {
		activeDungeonDragPlayerId = null;
		activeDungeonDragPosition = null;
		activeDungeonDragStartPosition = null;
		activeDungeonDragOffsetPx = null;
	}

	$: if (!$emblemModalOpen && wasOpen) {
		wasOpen = false;
	}

	/**
	 * Returns SVG polygon points for non-circle/non-square meeple markers.
	 * @param {number} kind Marker kind index.
	 * @param {number} size Base polygon size.
	 * @returns {string} SVG polygon points string.
	 */
	const markerPolygonPoints = (kind: number, size: number) => {
		switch (kind % 8) {
			case 2:
				return `0,-${size} ${size},0 0,${size} -${size},0`;
			case 3:
				return `0,-${size} ${size},${size} -${size},${size}`;
			case 4:
				return `${-size},-${size / 2} ${size},-${size / 2} ${size},${size / 2} ${-size},${size / 2}`;
			case 5:
				return `0,-${size} ${size},-${size / 4} ${size / 2},${size} -${size / 2},${size} -${size},-${size / 4}`;
			case 6:
				return `0,-${size} ${size},-${size / 3} ${size},${size / 3} 0,${size} -${size},${size / 3} -${size},-${size / 3}`;
			case 7:
				return `0,-${size} ${size},0 ${size / 2},${size} -${size / 2},${size} -${size},0`;
			default:
				return '';
		}
	};

	/**
	 * Computes a stable default meeple location when a player has not moved yet.
	 * @param {number} index Player index inside the active player list.
	 * @param {number} total Total number of visible players.
	 * @returns {DungeonMeeplePosition} Normalized fallback position.
	 */
	const getDefaultMeeplePosition = (index: number, total: number): DungeonMeeplePosition => {
		if (total <= 0) {
			return { x: 0.5, y: 1 / 6.5 };
		}

		// First-time positions: one horizontal row at 1/7 from top, evenly spaced.
		const x = (index + 1) / (total + 1);
		const y = 1 / 6.5;

		return { x, y };
	};

	/**
	 * Resolves the current normalized position for one player marker.
	 * @param {number} playerId Player identifier.
	 * @param {number} index Position within the active player array.
	 * @returns {DungeonMeeplePosition} Current preview or stored position.
	 */
	$: getMeeplePosition = (playerId: number, index: number): DungeonMeeplePosition => {
		const stored =
			selectedDungeonMeeples[playerId] ??
			getDungeonMeeplePosition($emblemState, selectedDungeonId, playerId);
		if (!stored) return getDefaultMeeplePosition(index, activePlayers.length);
		return (
			migrateLegacyDungeonPosition(selectedDungeonSlug, stored) ??
			getDefaultMeeplePosition(index, activePlayers.length)
		);
	};

	const getMeepleRoomId = (playerId: number, index: number): string | null => {
		const position =
			selectedDungeonMeeples[playerId] ??
			getDungeonMeeplePosition($emblemState, selectedDungeonId, playerId) ??
			getDefaultMeeplePosition(index, activePlayers.length);
		if (position.roomId) return position.roomId;
		return findNearestRoom(selectedDungeonSlug, position.x * 100, position.y * 100)?.id ?? null;
	};

	const getStackedMeeplePosition = (playerId: number, index: number): DungeonMeeplePosition => {
		const position = getMeeplePosition(playerId, index);
		const roomId = getMeepleRoomId(playerId, index);
		if (!roomId) return position;
		const room = selectedDungeonSlug
			? DUNGEON_ROOM_ZONES[selectedDungeonSlug]?.find((item) => item.id === roomId)
			: undefined;
		if (room?.isWaitingRoom) return position;
		const occupants = activePlayers
			.map((player, playerIndex) => ({
				player,
				playerIndex,
				roomId: getMeepleRoomId(player.id, playerIndex)
			}))
			.filter((item) => item.roomId === roomId);
		const occupantIndex = occupants.findIndex((item) => item.player.id === playerId);
		const offset = computePawnOffsets(occupants.length, occupantIndex);
		return {
			x: position.x + offset.xPct / 100,
			y: position.y + offset.yPct / 100,
			roomId
		};
	};

	const recomputeDungeonMarkerPositions = () => {
		dungeonMarkerPositions = activePlayers.reduce(
			(positions, player, index) => {
				positions[player.id] = getStackedMeeplePosition(player.id, index);
				return positions;
			},
			{} as Record<number, DungeonMeeplePosition>
		);
	};

	$: if (selectedDungeonId && selectedDungeonMeeples && $emblemState) {
		recomputeDungeonMarkerPositions();
	}

	const hasStoredMeeplePosition = (playerId: number) => {
		return playerId in selectedDungeonMeeples;
	};

	/**
	 * Converts a client-space coordinate to a normalized position inside the dungeon board.
	 * @param {number} clientX Horizontal pointer coordinate.
	 * @param {number} clientY Vertical pointer coordinate.
	 * @returns {DungeonMeeplePosition | null} Clamped normalized position or `null`.
	 */
	const getNormalizedBoardPosition = (clientX: number, clientY: number) => {
		const rect = dungeonImageEl?.getBoundingClientRect() ?? dungeonBoardEl?.getBoundingClientRect();
		if (!rect) return null;
		if (rect.width <= 0 || rect.height <= 0) return null;

		return {
			x: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)),
			y: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height))
		};
	};

	/**
	 * Starts tracking a meeple drag at a given client position.
	 * @param {number} playerId Player identifier.
	 * @returns {void}
	 */
	const beginMeepleDrag = (playerId: number, clientX: number, clientY: number) => {
		const playerIndex = activePlayers.findIndex((player) => player.id === playerId);
		if (playerIndex < 0) return;
		dungeonResetActive = false;
		recomputeDungeonRoomActiveColors();
		emblemTargetPlayerId.set(playerId);

		const startPosition = getMeeplePosition(playerId, playerIndex);
		activeDungeonDragPlayerId = playerId;
		activeDungeonDragPosition = startPosition;
		activeDungeonDragStartPosition = startPosition;

		if (dungeonBoardEl) {
			const rect =
				dungeonImageEl?.getBoundingClientRect() ?? dungeonBoardEl.getBoundingClientRect();
			activeDungeonDragOffsetPx = {
				x: startPosition.x * rect.width - (clientX - rect.left),
				y: startPosition.y * rect.height - (clientY - rect.top)
			};
		} else {
			activeDungeonDragOffsetPx = null;
		}
	};

	/**
	 * Resets all visible players' meeples to their default positions for this dungeon.
	 * @returns {void}
	 */
	const resetMeeplesToDefault = () => {
		if (!selectedDungeonId) return;
		dungeonResetActive = true;
		const waitingRoom =
			selectedDungeonSlug &&
			DUNGEON_ROOM_ZONES[selectedDungeonSlug]?.find((room) => room.isWaitingRoom);
		activePlayers.forEach((player, index) => {
			if (!waitingRoom) {
				clearDungeonMeeplePosition(selectedDungeonId, player.id);
				return;
			}
			const waitingPosition: DungeonMeeplePosition = {
				x: (index + 1) / (activePlayers.length + 1),
				y: waitingRoom.anchorYPct / 100,
				roomId: waitingRoom.id
			};
			setDungeonMeeplePosition(selectedDungeonId, player.id, waitingPosition);
			selectedDungeonMeeples = {
				...selectedDungeonMeeples,
				[player.id]: waitingPosition
			};
		});
		if (!waitingRoom) selectedDungeonMeeples = {};
		recomputeDungeonRoomActiveColors();
		recomputeDungeonMarkerPositions();
		forceDungeonMeeplesRedraw(selectedDungeonId);
		activeDungeonDragPlayerId = null;
		activeDungeonDragPosition = null;
		activeDungeonDragStartPosition = null;
		activeDungeonDragOffsetPx = null;
		hoveredDungeonRoomId = null;
		emblemTargetPlayerId.set(null);
		vibrate(20);
	};

	/**
	 * Applies the captured pointer-to-marker offset to keep movement faithful.
	 * @param {number} clientX Pointer X coordinate.
	 * @param {number} clientY Pointer Y coordinate.
	 * @returns {{ x: number; y: number }} Adjusted client-space point.
	 */
	const applyDragOffset = (clientX: number, clientY: number) => {
		if (!dungeonBoardEl || !activeDungeonDragOffsetPx) {
			return { x: clientX, y: clientY };
		}

		return {
			x: clientX + activeDungeonDragOffsetPx.x,
			y: clientY + activeDungeonDragOffsetPx.y
		};
	};

	/**
	 * Updates the in-flight meeple preview while dragging.
	 * @param {number} playerId Player identifier.
	 * @param {number} clientX Pointer X coordinate.
	 * @param {number} clientY Pointer Y coordinate.
	 * @returns {void}
	 */
	const updateMeepleDrag = (playerId: number, clientX: number, clientY: number) => {
		if (activeDungeonDragPlayerId !== playerId) return;
		const adjusted = applyDragOffset(clientX, clientY);
		const normalized = getNormalizedBoardPosition(adjusted.x, adjusted.y);
		if (!normalized) return;
		activeDungeonDragPosition = normalized;
		const nearestRoom = findNearestRoom(
			selectedDungeonSlug,
			normalized.x * 100,
			normalized.y * 100
		);
		const playerIndex = activePlayers.findIndex(
			(player) => player.id === activeDungeonDragPlayerId
		);
		const currentRoomId =
			activeDungeonDragPlayerId !== null && playerIndex >= 0
				? getMeepleRoomId(activeDungeonDragPlayerId, playerIndex)
				: null;
		hoveredDungeonRoomId =
			nearestRoom && isRoomMoveAllowed(selectedDungeonSlug, currentRoomId, nearestRoom.id)
				? nearestRoom.id
				: null;
	};

	/**
	 * Finalizes a meeple drag, persists the new position and plays feedback.
	 * @param {number} playerId Player identifier.
	 * @param {number} clientX Pointer X coordinate.
	 * @param {number} clientY Pointer Y coordinate.
	 * @returns {void}
	 */
	const finishMeepleDrag = (playerId: number, clientX: number, clientY: number) => {
		if (activeDungeonDragPlayerId !== playerId || !selectedDungeonId) return;

		const adjusted = applyDragOffset(clientX, clientY);
		const normalized = getNormalizedBoardPosition(adjusted.x, adjusted.y);
		if (!normalized) {
			activeDungeonDragPlayerId = null;
			activeDungeonDragPosition = null;
			activeDungeonDragStartPosition = null;
			activeDungeonDragOffsetPx = null;
			return;
		}

		const previous = activeDungeonDragStartPosition;
		const nearestRoom = findNearestRoom(
			selectedDungeonSlug,
			normalized.x * 100,
			normalized.y * 100
		);
		const playerIndex = activePlayers.findIndex((player) => player.id === playerId);
		const currentRoomId = playerIndex >= 0 ? getMeepleRoomId(playerId, playerIndex) : null;
		const moveAllowed =
			!!nearestRoom && isRoomMoveAllowed(selectedDungeonSlug, currentRoomId, nearestRoom.id);
		const waitingRoom =
			selectedDungeonSlug &&
			DUNGEON_ROOM_ZONES[selectedDungeonSlug]?.find((room) => room.isWaitingRoom);
		const blockedWaitingPosition =
			waitingRoom && currentRoomId === 'waiting-room'
				? {
						x: activeDungeonDragStartPosition?.x ?? waitingRoom.anchorXPct / 100,
						y: waitingRoom.anchorYPct / 100,
						roomId: waitingRoom.id
					}
				: normalized;
		const snappedPosition: DungeonMeeplePosition =
			nearestRoom && moveAllowed
				? {
						x: Math.min(
							(nearestRoom.xPct + nearestRoom.widthPct) / 100,
							Math.max(nearestRoom.xPct / 100, normalized.x)
						),
						y: Math.min(
							(nearestRoom.yPct + nearestRoom.heightPct) / 100,
							Math.max(nearestRoom.yPct / 100, normalized.y)
						),
						roomId: nearestRoom.id
					}
				: blockedWaitingPosition;
		const positionChanged =
			!previous ||
			Math.abs(previous.x - snappedPosition.x) > 0.002 ||
			Math.abs(previous.y - snappedPosition.y) > 0.002 ||
			previous.roomId !== snappedPosition.roomId;

		setDungeonMeeplePosition(selectedDungeonId, playerId, snappedPosition);
		selectedDungeonMeeples = {
			...selectedDungeonMeeples,
			[playerId]: snappedPosition
		};
		dungeonResetActive = false;
		recomputeDungeonRoomActiveColors();
		recomputeDungeonMarkerPositions();
		forceDungeonMeeplesRedraw(selectedDungeonId);

		activeDungeonDragPlayerId = null;
		activeDungeonDragPosition = null;
		activeDungeonDragStartPosition = null;
		activeDungeonDragOffsetPx = null;
		hoveredDungeonRoomId = null;

		if (positionChanged) {
			recordAchievementDungeonMeepleMove(true);
			recordAchievementDungeonRoomVisit(selectedDungeonSlug, nearestRoom?.id ?? null);
			vibrate(20);
			playGameplaySound('dungeonMove');
		}
	};

	const handleMeepleTouchStart = (
		playerId: number,
		event: CustomEvent<{ x: number; y: number }>
	) => {
		if (!event.detail || typeof event.detail.x !== 'number' || typeof event.detail.y !== 'number')
			return;
		beginMeepleDrag(playerId, event.detail.x, event.detail.y);
	};

	const handleMeepleTouchMove = (
		playerId: number,
		event: CustomEvent<{ x: number; y: number }>
	) => {
		if (!event.detail || typeof event.detail.x !== 'number' || typeof event.detail.y !== 'number')
			return;
		updateMeepleDrag(playerId, event.detail.x, event.detail.y);
	};

	const handleMeepleTouchEnd = (playerId: number, event: CustomEvent<{ x: number; y: number }>) => {
		if (!event.detail || typeof event.detail.x !== 'number' || typeof event.detail.y !== 'number')
			return;
		finishMeepleDrag(playerId, event.detail.x, event.detail.y);
	};

	const cancelMeepleDrag = () => {
		activeDungeonDragPlayerId = null;
		activeDungeonDragPosition = null;
		activeDungeonDragStartPosition = null;
		activeDungeonDragOffsetPx = null;
		hoveredDungeonRoomId = null;
	};

	const beginMeeplePointerDrag = (
		playerId: number,
		event: PointerEvent & { currentTarget: HTMLElement }
	) => {
		if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
		beginMeepleDrag(playerId, event.clientX, event.clientY);
		event.currentTarget.setPointerCapture?.(event.pointerId);
	};

	const updateMeeplePointerDrag = (playerId: number, event: PointerEvent) => {
		if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
		if (activeDungeonDragPlayerId !== playerId) return;
		event.preventDefault();
		updateMeepleDrag(playerId, event.clientX, event.clientY);
	};

	const finishMeeplePointerDrag = (playerId: number, event: PointerEvent) => {
		if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
		finishMeepleDrag(playerId, event.clientX, event.clientY);
	};

	const handleDungeonRoomClick = (roomId: string) => {
		if (!selectedDungeonId || !selectedDungeonSlug || !dungeonSelectedPlayer) return;
		dungeonResetActive = false;
		const room = DUNGEON_ROOM_ZONES[selectedDungeonSlug]?.find((item) => item.id === roomId);
		if (!room) return;
		const playerIndex = activePlayers.findIndex((player) => player.id === dungeonSelectedPlayer.id);
		const currentRoomId =
			playerIndex >= 0 ? getMeepleRoomId(dungeonSelectedPlayer.id, playerIndex) : null;
		if (!isRoomMoveAllowed(selectedDungeonSlug, currentRoomId, roomId)) return;
		const previousPosition =
			getDungeonMeeplePosition($emblemState, selectedDungeonId, dungeonSelectedPlayer.id) ??
			getDefaultMeeplePosition(0, 1);
		const positionChanged =
			previousPosition.roomId !== roomId ||
			Math.abs(previousPosition.x - room.anchorXPct / 100) > 0.002 ||
			Math.abs(previousPosition.y - room.anchorYPct / 100) > 0.002;
		setDungeonMeeplePosition(selectedDungeonId, dungeonSelectedPlayer.id, {
			x: room.anchorXPct / 100,
			y: room.anchorYPct / 100,
			roomId
		});
		selectedDungeonMeeples = {
			...selectedDungeonMeeples,
			[dungeonSelectedPlayer.id]: {
				x: room.anchorXPct / 100,
				y: room.anchorYPct / 100,
				roomId
			}
		};
		dungeonResetActive = false;
		recomputeDungeonRoomActiveColors();
		recomputeDungeonMarkerPositions();
		forceDungeonMeeplesRedraw(selectedDungeonId);
		if (positionChanged) {
			recordAchievementDungeonMeepleMove(true);
			recordAchievementDungeonRoomVisit(selectedDungeonSlug, roomId);
			vibrate(20);
			playGameplaySound('dungeonMove');
		}
	};

	const buildMeepleTouchStartHandler = (playerId: number) => (event: Event) => {
		handleMeepleTouchStart(playerId, event as CustomEvent<{ x: number; y: number }>);
	};

	const buildMeepleTouchMoveHandler = (playerId: number) => (event: Event) => {
		handleMeepleTouchMove(playerId, event as CustomEvent<{ x: number; y: number }>);
	};

	const buildMeepleTouchEndHandler = (playerId: number) => (event: Event) => {
		handleMeepleTouchEnd(playerId, event as CustomEvent<{ x: number; y: number }>);
	};

	const getMarkerColor = (playerColor: string, index: number) => {
		const paletteColor = LIFE_HISTORY_CHART_COLORS[index % LIFE_HISTORY_CHART_COLORS.length];
		const clean = (playerColor || '').trim();
		if (!clean || clean.includes(',')) return paletteColor;
		return paletteColor;
	};

	const recomputeDungeonRoomActiveColors = () => {
		if (dungeonResetActive || !selectedDungeonSlug) {
			dungeonRoomActiveColors = {};
			return;
		}
		dungeonRoomActiveColors = activePlayers.reduce(
			(colors, player, playerIndex) => {
				const roomId = getMeepleRoomId(player.id, playerIndex);
				if (!roomId) return colors;
				const room = DUNGEON_ROOM_ZONES[selectedDungeonSlug]?.find(
					(candidate) => candidate.id === roomId
				);
				if (!room || room.isWaitingRoom) return colors;
				const occupants = activePlayers.filter(
					(candidate, candidateIndex) => getMeepleRoomId(candidate.id, candidateIndex) === roomId
				);
				if (occupants.length === 1) {
					colors[roomId] = getMarkerColor(player.color, playerIndex);
				} else {
					delete colors[roomId];
				}
				return colors;
			},
			{} as Record<string, string>
		);
	};

	$: if (selectedDungeonSlug && selectedDungeonMeeples && $emblemState) {
		recomputeDungeonRoomActiveColors();
	}

	const swallowClick = () => undefined;

	/**
	 * Advances to next emblem face when available, otherwise closes the modal.
	 * @returns {unknown} Result produced by handleAdvanceOrClose.
	 * @throws {Error} Propagates runtime errors from dependent browser, network, or store APIs.
	 */
	const handleAdvanceFace = () => {
		if (!selected || faces.length <= 1) return;
		currentFaceIndex = (currentFaceIndex + 1) % faces.length;
	};

	const setRingLevel = (targetLevel: number) => {
		if (!ringBearerTargetPlayer) return;
		const nextLevel = Math.min(4, Math.max(0, Math.floor(targetLevel)));
		setPlayerStatusNumeric(ringBearerTargetPlayer.id, 'ringBearer', nextLevel);
		vibrate(20);
	};

	const handleRingZoneClick = (zoneLevel: number) => {
		if (zoneLevel < ringBearerLevel) {
			setRingLevel(zoneLevel);
			return;
		}
		if (zoneLevel === ringBearerLevel) {
			setRingLevel(ringBearerLevel - 1);
			return;
		}
		if (zoneLevel === ringBearerLevel + 1) {
			setRingLevel(zoneLevel);
		}
	};

	const setSpeedLevel = (targetLevel: number) => {
		if (!speedTargetPlayer) return;
		const nextLevel = Math.min(4, Math.max(0, Math.floor(targetLevel)));
		setPlayerStatusNumeric(speedTargetPlayer.id, 'startYourEngineSpeed', nextLevel);
		if (nextLevel < 4) {
			currentFaceIndex = 0;
		} else {
			currentFaceIndex = 1;
		}
		vibrate(20);
	};
</script>

<div class="bg-black/80 absolute w-full h-full top-0 left-0 flex justify-center items-center z-50">
	<div
		class="relative bg-[#2d2f30] rounded-[1.75rem] w-[94vw] max-h-[94vh] min-h-[84vh] p-4 sm:p-5 flex flex-col items-center"
		role="dialog"
	>
		{#if !!selectedDungeonId}
			<button
				type="button"
				class="absolute left-3 top-3 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-slate-600/95 text-2xl text-white shadow-lg transition-transform hover:scale-105 hover:bg-slate-500 sm:left-4 sm:top-4 sm:h-14 sm:w-14"
				on:click={resetMeeplesToDefault}
				aria-label={$_('emblem_dungeon_reset')}
				title={$_('emblem_dungeon_reset')}
			>
				🔝
			</button>
		{/if}

		<button
			type="button"
			class="absolute right-3 top-3 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-red-600/95 text-3xl font-black text-white shadow-xl transition-transform hover:scale-105 hover:bg-red-500 sm:right-4 sm:top-4 sm:h-14 sm:w-14 sm:text-4xl"
			on:click={closeSelectedEmblem}
			aria-label={$_('emblem_tap_close')}
			title={$_('emblem_tap_close')}
		>
			❌
		</button>

		{#if selected && currentFace}
			<div class="w-full px-1 pt-2 pb-2 text-center text-white">
				<div class="text-2xl md:text-3xl font-bold truncate">{selected.name}</div>
				{#if selected.set_name}
					<div class="text-xs text-gray-300">
						{selected.set_name}
						{#if faces.length > 1}
							<span class="text-gray-400">
								{$_('emblem_face_of')}
								{currentFaceIndex + 1}/{faces.length}
							</span>
						{/if}
					</div>
				{/if}
			</div>

			{#if currentFace.image}
				<div class="w-full flex flex-col items-stretch gap-2">
					<div
						bind:this={dungeonBoardEl}
						class="relative w-full flex justify-center items-center overflow-hidden flex-1"
						on:click={handleAdvanceFace}
						role="button"
						tabindex="0"
						aria-label="Advance emblem face"
						on:keydown={(event) => {
							if (event.key === 'Enter' || event.key === ' ') {
								event.preventDefault();
								handleAdvanceFace();
							}
						}}
					>
						<div class="relative inline-block max-h-[60vh]">
							<img
								bind:this={dungeonImageEl}
								src={currentFace.image}
								alt={currentFace.name}
								class="max-h-[60vh] w-auto max-w-full object-contain rounded-xl"
								draggable="false"
								on:contextmenu|preventDefault
							/>

							{#if isRingTemptsYouCard && currentFaceIndex === 0}
								<div class="ring-tempts-level-overlay pointer-events-none absolute inset-0">
									{#each [1, 2, 3, 4] as level}
										{#if ringBearerLevel >= level || level === ringBearerLevel + 1}
											<button
												type="button"
												class="ring-tempts-level-zone"
												class:ring-tempts-level-zone--inactive={level > ringBearerLevel}
												class:ring-tempts-level-zone--level-1={level === 1}
												class:ring-tempts-level-zone--level-2={level === 2}
												class:ring-tempts-level-zone--level-3={level === 3}
												class:ring-tempts-level-zone--level-4={level === 4}
												on:click|stopPropagation={() => handleRingZoneClick(level)}
												aria-label={`${$_('ring_bearer')}: ${ringBearerLevel}/${level}`}
											></button>
										{/if}
									{/each}
								</div>
							{/if}

							{#if isStartYourEnginesCard && currentFaceIndex === 0}
								<div class="speed-level-overlay pointer-events-none absolute inset-0">
									{#each [1, 2, 3] as level}
										<button
											type="button"
											class="speed-level-circle"
											class:speed-level-circle--inactive={speedLevel < level}
											class:speed-level-circle--level-1={level === 1}
											class:speed-level-circle--level-2={level === 2}
											class:speed-level-circle--level-3={level === 3}
											on:click|stopPropagation={() => setSpeedLevel(level)}
											aria-label={`${$_('start_your_engine_speed')}: ${level}`}
										></button>
									{/each}
								</div>
							{/if}

							{#if isStartYourEnginesCard && currentFaceIndex === 1}
								<div class="speed-level-overlay pointer-events-none absolute inset-0">
									<button
										type="button"
										class="speed-level-circle"
										class:speed-level-circle--level-4={speedLevel === 4}
										on:click|stopPropagation={() => setSpeedLevel(4)}
										aria-label={`${$_('start_your_engine_speed')}: 4`}
									></button>
								</div>
							{/if}

							{#if selectedDungeonSlug && dungeonRoomZones.length > 0}
								<div class="dungeon-room-overlay pointer-events-none absolute inset-0 rounded-xl">
									{#each dungeonRoomZones as room (room.id)}
										<button
											type="button"
											class="dungeon-room-zone"
											class:dungeon-room-zone--waiting-room={room.isWaitingRoom}
											class:dungeon-room-zone--active={!room.isWaitingRoom &&
												Boolean(dungeonRoomActiveColors[room.id])}
											class:dungeon-room-zone--reachable={dungeonReachableRoomIds.includes(
												room.id
											) && !room.isWaitingRoom}
											class:dungeon-room-zone--hovered={hoveredDungeonRoomId === room.id &&
												!room.isWaitingRoom}
											style={`left: ${room.xPct}%; top: ${room.yPct}%; width: ${room.widthPct}%; height: ${room.heightPct}%; --dungeon-active-color: ${dungeonRoomActiveColors[room.id] ?? '#60a5fa'};`}
											on:click|stopPropagation={() => handleDungeonRoomClick(room.id)}
											aria-label={`${$_('emblem_dungeon_legend')}: ${room.label}`}
											title={room.label}
										></button>
									{/each}
								</div>
							{/if}

							{#if selectedDungeonId && activePlayers.length > 0}
								<div class="pointer-events-none absolute inset-0 z-20 rounded-xl">
									{#each activePlayers as player, index (player.id)}
										{@const markerPosition =
											dungeonMarkerPositions[player.id] ??
											getStackedMeeplePosition(player.id, index)}
										<div
											class="pointer-events-auto absolute"
											style={`left: ${markerPosition.x * 100}%; top: ${markerPosition.y * 100}%; transform: translate(-50%, -50%);`}
										>
											<button
												type="button"
												draggable="false"
												class="meeple-marker"
												use:touchDragMeeple={{
													handle: '.meeple-handle',
													longPressMs: 180,
													ghost: true,
													ghostOpacity: 0.9,
													ghostScale: 1.06
												}}
												on:click|stopPropagation={swallowClick}
												on:dragstart={buildMeepleTouchStartHandler(player.id)}
												on:dragover={buildMeepleTouchMoveHandler(player.id)}
												on:dragend={buildMeepleTouchEndHandler(player.id)}
												on:touchcancel={cancelMeepleDrag}
												on:pointerdown={(event) => beginMeeplePointerDrag(player.id, event)}
												on:pointermove={(event) => updateMeeplePointerDrag(player.id, event)}
												on:pointerup={(event) => finishMeeplePointerDrag(player.id, event)}
												on:pointercancel={cancelMeepleDrag}
												aria-label={player.playerName}
												title={player.playerName}
											>
												<svg
													viewBox="0 0 80 80"
													class="meeple-handle h-14 w-14 overflow-visible sm:h-16 sm:w-16"
													aria-hidden="true"
												>
													<g transform="translate(40 40)">
														{#if index % 8 === 0}
															<circle
																r="28"
																fill={getMarkerColor(player.color, index)}
																stroke={markerStroke}
																stroke-width="3.2"
															/>
														{:else if index % 8 === 1}
															<rect
																x="-28"
																y="-28"
																width="56"
																height="56"
																fill={getMarkerColor(player.color, index)}
																stroke={markerStroke}
																stroke-width="3.2"
																rx="8"
															/>
														{:else}
															<polygon
																points={markerPolygonPoints(index, 28)}
																fill={getMarkerColor(player.color, index)}
																stroke={markerStroke}
																stroke-width="3.2"
															/>
														{/if}
														<text x="0" y="11" text-anchor="middle" class="meeple-number"
															>{index + 1}</text
														>
													</g>
												</svg>
											</button>
										</div>
									{/each}
								</div>
							{/if}
						</div>
					</div>

					{#if selectedDungeonId && activePlayers.length > 0}
						<div
							class="mt-1 w-full rounded-xl border border-white/10 bg-black/35 px-3 py-2 text-center text-[11px] leading-snug text-gray-200"
						>
							<details>
								<summary>
									{$_('emblem_dungeon_drag_hint_summary')}
								</summary>
								{$_('emblem_dungeon_drag_hint')}
							</details>
						</div>

						<div
							class="mt-1 w-full rounded-xl border border-white/10 bg-black/35 px-3 py-2 text-[11px] text-gray-200"
						>
							<!-- <div
								class="mb-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-gray-400"
							>
								{$_('emblem_dungeon_legend')}
							</div> -->
							<div class="flex flex-wrap justify-center gap-x-4 gap-y-1.5">
								{#each activePlayers as player, index (player.id)}
									<div class="flex items-center gap-1.5">
										<svg
											viewBox="0 0 28 28"
											class="h-5 w-5 flex-shrink-0 overflow-visible"
											aria-hidden="true"
										>
											<g transform="translate(14 14)">
												{#if index % 8 === 0}
													<circle
														r="11"
														fill={getMarkerColor(player.color, index)}
														stroke={markerStroke}
														stroke-width="1.6"
													/>
												{:else if index % 8 === 1}
													<rect
														x="-11"
														y="-11"
														width="22"
														height="22"
														fill={getMarkerColor(player.color, index)}
														stroke={markerStroke}
														stroke-width="1.6"
														rx="3"
													/>
												{:else}
													<polygon
														points={markerPolygonPoints(index, 11)}
														fill={getMarkerColor(player.color, index)}
														stroke={markerStroke}
														stroke-width="1.6"
													/>
												{/if}
												<text x="0" y="4" text-anchor="middle" class="legend-marker-number"
													>{index + 1}</text
												>
											</g>
										</svg>
										<span class="truncate max-w-[6rem] text-gray-100">{player.playerName}</span>
									</div>
								{/each}
							</div>
						</div>
					{/if}
				</div>
			{:else}
				<div class="text-gray-300 text-sm py-12">{$_('emblem_no_image')}</div>
			{/if}

			<button
				type="button"
				class="mt-3 w-full text-gray-300 text-sm py-2 text-center rounded-xl transition-colors hover:bg-white/5"
				on:click={closeSelectedEmblem}
			>
				{$_('emblem_tap_close')}
			</button>
		{/if}
	</div>
</div>

<style>
	img {
		-webkit-touch-callout: none;
		-webkit-user-drag: none;
		user-select: none;
	}

	.dungeon-room-overlay {
		z-index: 10;
		border-radius: 0.75rem;
	}

	.dungeon-room-zone {
		position: absolute;
		padding: 0;
		pointer-events: auto;
		border: 1px solid transparent;
		border-radius: 3px;
		background: transparent;
		transition:
			border-color 120ms ease,
			background 120ms ease,
			box-shadow 120ms ease;
	}

	.dungeon-room-zone:hover,
	.dungeon-room-zone:focus-visible,
	.dungeon-room-zone--hovered {
		border-color: rgba(174, 236, 255, 0.72);
		background: rgba(174, 236, 255, 0.12);
		box-shadow: inset 0 0 10px rgba(174, 236, 255, 0.32);
		outline: none;
	}

	.dungeon-room-zone--reachable {
		border-color: rgba(250, 204, 21, 0.42);
		background: rgba(250, 204, 21, 0.07);
	}

	.dungeon-room-zone--active {
		border: 2px solid var(--dungeon-active-color, #60a5fa);
		background: color-mix(in srgb, var(--dungeon-active-color, #60a5fa) 16%, transparent);
		box-shadow:
			inset 0 0 12px var(--dungeon-active-color, #60a5fa),
			0 0 12px var(--dungeon-active-color, #60a5fa),
			0 0 24px var(--dungeon-active-color, #60a5fa);
	}

	.dungeon-room-zone--waiting-room,
	.dungeon-room-zone--waiting-room:hover,
	.dungeon-room-zone--waiting-room:focus-visible,
	.dungeon-room-zone--waiting-room.dungeon-room-zone--active,
	.dungeon-room-zone--waiting-room.dungeon-room-zone--reachable,
	.dungeon-room-zone--waiting-room.dungeon-room-zone--hovered {
		pointer-events: none;
		border: 0;
		background: transparent;
		box-shadow: none;
		outline: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.dungeon-room-zone,
		.meeple-marker {
			transition: none;
		}
	}

	.ring-tempts-level-overlay {
		z-index: 10;
		border-radius: 0.75rem;
		overflow: hidden;
	}

	.ring-tempts-level-zone {
		position: absolute;
		left: 6.5%;
		right: 6.5%;
		width: auto;
		padding: 0;
		pointer-events: auto;
		border: 2px solid rgba(255, 214, 92, 0.95);
		background: rgba(255, 188, 56, 0.16);
		animation: ring-tempts-border-pulse 2.4s ease-in-out infinite;
		animation-play-state: running;
		backface-visibility: hidden;
		transform: translateZ(0);
		will-change: border-color, box-shadow, filter;
		box-shadow:
			inset 0 0 12px rgba(255, 231, 122, 0.8),
			0 0 14px rgba(255, 196, 64, 0.95),
			0 0 34px rgba(255, 153, 24, 0.75),
			0 0 54px rgba(255, 120, 20, 0.45);
		border-radius: 3px;
		isolation: isolate;
	}

	.ring-tempts-level-zone--inactive {
		border-color: transparent;
		background: transparent;
		animation: none;
		box-shadow: none;
		filter: none;
	}

	@keyframes ring-tempts-border-pulse {
		0%,
		100% {
			border-color: rgba(255, 45, 45, 1);
			filter: brightness(1.12) saturate(1.35);
			box-shadow:
				inset 0 0 12px rgba(255, 90, 45, 0.9),
				0 0 16px rgba(255, 55, 45, 1),
				0 0 38px rgba(220, 20, 20, 0.88),
				0 0 58px rgba(180, 12, 12, 0.52);
		}
		50% {
			border-color: rgba(255, 177, 67, 1);
			filter: brightness(1.08) saturate(1.15);
			box-shadow:
				inset 0 0 12px rgba(255, 218, 112, 0.82),
				0 0 18px rgba(255, 177, 67, 0.95),
				0 0 42px rgba(255, 145, 32, 0.84),
				0 0 64px rgba(255, 112, 24, 0.48);
		}
	}

	.ring-tempts-level-zone--level-1 {
		top: 47.329%;
		height: 8.868%;
	}

	.ring-tempts-level-zone--level-2 {
		top: 56.517%;
		height: 9.936%;
	}

	.ring-tempts-level-zone--level-3 {
		top: 66.774%;
		height: 12.821%;
	}

	.ring-tempts-level-zone--level-4 {
		top: 79.808%;
		height: 12.821%;
	}

	.speed-level-overlay {
		z-index: 10;
		border-radius: 0.75rem;
		overflow: hidden;
	}

	.speed-level-circle {
		position: absolute;
		width: 21%;
		aspect-ratio: 1;
		padding: 0;
		pointer-events: auto;
		border: 2px solid rgba(184, 82, 18, 1);
		border-radius: 50%;
		background: rgba(184, 82, 18, 0.12);
		animation: speed-level-border-pulse 2.4s ease-in-out infinite;
		animation-play-state: running;
		backface-visibility: hidden;
		transform: translateZ(0);
		will-change: border-color, box-shadow, filter;
		box-shadow:
			inset 0 0 10px rgba(184, 82, 18, 0.75),
			0 0 14px rgba(184, 82, 18, 0.9),
			0 0 34px rgba(32, 229, 255, 0.78),
			0 0 54px rgba(32, 180, 255, 0.42);
	}

	@keyframes speed-level-border-pulse {
		0%,
		100% {
			border-color: rgba(184, 82, 18, 1);
			filter: brightness(0.9) saturate(1.25);
			box-shadow:
				inset 0 0 12px rgba(184, 82, 18, 0.9),
				0 0 16px rgba(184, 82, 18, 1),
				0 0 38px rgba(120, 54, 16, 0.88),
				0 0 58px rgba(96, 42, 12, 0.48);
		}
		50% {
			border-color: rgba(174, 236, 255, 1);
			filter: brightness(1.12) saturate(1.15);
			box-shadow:
				inset 0 0 12px rgba(174, 236, 255, 0.95),
				0 0 18px rgba(105, 232, 255, 1),
				0 0 42px rgba(32, 229, 255, 0.9),
				0 0 64px rgba(32, 180, 255, 0.52);
		}
	}

	.speed-level-circle--inactive {
		border-color: transparent;
		background: transparent;
		animation: none;
		box-shadow: none;
		filter: none;
	}

	.speed-level-circle--level-1 {
		left: 39.5%;
		top: 4.9%;
	}

	.speed-level-circle--level-2 {
		left: 39.5%;
		top: 20.5%;
	}

	.speed-level-circle--level-3 {
		left: 39.5%;
		top: 36.2%;
	}

	.speed-level-circle--level-4 {
		left: 69.3%;
		top: 73.1%;
		width: 21%;
	}

	.meeple-marker {
		cursor: grab;
		touch-action: none;
		user-select: none;
		opacity: 0.55;
		filter: drop-shadow(0 3px 10px rgba(0, 0, 0, 0.95));
		transition:
			transform 140ms ease,
			opacity 120ms ease,
			filter 140ms ease;
	}

	.meeple-marker:active {
		cursor: grabbing;
		transform: scale(1.08);
	}

	.meeple-marker:hover {
		filter: drop-shadow(0 4px 14px rgba(0, 0, 0, 0.6));
	}

	.meeple-number {
		fill: white;
		font-size: 20px;
		font-weight: 800;
		paint-order: stroke fill;
		stroke: rgba(0, 0, 0, 0.55);
		stroke-width: 1.2px;
		letter-spacing: 0.02em;
	}

	.legend-marker-number {
		fill: white;
		font-size: 10px;
		font-weight: 800;
		paint-order: stroke fill;
		stroke: rgba(0, 0, 0, 0.55);
		stroke-width: 0.6px;
	}
</style>
