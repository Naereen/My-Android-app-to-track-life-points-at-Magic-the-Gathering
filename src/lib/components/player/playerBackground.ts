export type PlayerBackgroundImage = string | string[] | null | undefined;

export const backgroundRotationForOrientation = (orientation: App.Player.Orientation): number => {
	if (orientation === 'right') return 90;
	if (orientation === 'down') return 180;
	if (orientation === 'left') return -90;
	if (orientation === 'up') return 0;
	return 0;
};

export const normalizeBackgroundRotation = (rotation: number): number => {
	const normalized = ((rotation % 360) + 360) % 360;
	return normalized === 270 ? -90 : normalized;
};

export const getRelativeBackgroundRotation = (
	targetOrientation: App.Player.Orientation,
	parentRotation: number
): number =>
	normalizeBackgroundRotation(backgroundRotationForOrientation(targetOrientation) - parentRotation);

export const getMinimapParentRotation = (
	viewerOrientation: App.Player.Orientation,
	fromPlayerDataModal: boolean
): number => {
	if (fromPlayerDataModal || viewerOrientation === 'up' || viewerOrientation === 'down') {
		return backgroundRotationForOrientation(viewerOrientation);
	}
	if (viewerOrientation === 'left') {
		return 90;
	}
	if (viewerOrientation === 'right') {
		return -90;
	}
	return 0;
};

export const getBackgroundCanvasSize = (
	containerWidth: number,
	containerHeight: number,
	rotation: number
): { width: number; height: number } => {
	const isQuarterTurn = Math.abs(normalizeBackgroundRotation(rotation)) === 90;
	return isQuarterTurn
		? { width: containerHeight, height: containerWidth }
		: { width: containerWidth, height: containerHeight };
};

export const getBackgroundImages = (
		background: PlayerBackgroundImage,
		playerOrientation: 'up' | 'right' | 'down' | 'left' = 'up',
		minimapOrientation: 'up' | 'right' | 'down' | 'left' = 'up',
		fromPlayerHorizontal: boolean = false,
		fromMinimap: boolean = false,
		fromPlayerDataModal: boolean = false
	): string[] => {
	const images = Array.isArray(background) ? background : background ? [background] : [];
	var returnedImages = images
		.filter((image): image is string => typeof image === 'string' && image.length > 0)
		.slice(0, 2);

	// now, inverse the order of this array, if needed, to preserve the order of the images in the minimap, depending on the orientation of the player and the minimap
	if (fromMinimap && !fromPlayerDataModal) {
		if (fromPlayerHorizontal && (playerOrientation === 'left' || playerOrientation === 'right')) {
			returnedImages = returnedImages.reverse();
		}
		else if (minimapOrientation === 'right') {
			returnedImages = returnedImages.reverse();
		}
	}

	return returnedImages;
};

// FIXME: should I remove this useless function (which is now a simple constant)
export const getMinimapVerticalObjectPosition = (
	rowStart: number,
	rowCount: number
): 'top' | 'center' | 'bottom' => {
	void rowStart;
	void rowCount;
	return 'center';
};

// FIXME: should I remove this useless function (which is now a simple constant)
export const getMinimapHorizontalObjectPosition = (
	rowStart: number,
	rowCount: number
): 'left' | 'center' | 'right' => {
	void rowStart;
	void rowCount;
	return 'center';
};

export const getCommanderMinimapHeightRem = (
	orientation: App.Player.Orientation,
	scale: number
): number => {
	if (orientation === 'up' || orientation === 'down') return 30;
	return Math.max(14, 5.5 * scale + 2);
};

export const getSplitSideFromPointer = (
	deltaX: number,
	deltaY: number,
	visualRotation: number
): 'left' | 'right' => {
	const radians = (normalizeBackgroundRotation(visualRotation) * Math.PI) / 180;
	const logicalX = deltaX * Math.cos(radians) + deltaY * Math.sin(radians);
	return logicalX < 0 ? 'left' : 'right';
};
