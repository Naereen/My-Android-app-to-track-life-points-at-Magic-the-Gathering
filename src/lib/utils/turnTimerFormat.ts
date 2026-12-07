export const formatTurnTimerElapsed = (totalSeconds: number): string => {
	const elapsed = Math.max(0, Math.floor(totalSeconds));
	const minutes = Math.floor(elapsed / 60);
	const seconds = elapsed % 60;

	if (minutes > 99) return `${minutes}min`;
	if (minutes < 1) return `${seconds}s`;
	return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};
