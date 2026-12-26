import type { SyncAction } from '$lib/types/sync';
import { lifeTotalJsonReplacer, lifeTotalJsonReviver } from './lifeTotal';

type MessageHandler = (action: SyncAction) => void;
type StatusHandler = (status: 'connected' | 'disconnected' | 'error', error?: string) => void;

const ICE_SERVERS: RTCIceServer[] = [
	// Use only local candidates — no STUN/TURN needed on same LAN/hotspot
];

const SYNC_ACTION_TYPES = new Set([
	'CHANGE_LIFE',
	'CHANGE_POISON',
	'CHANGE_COMMANDER_DAMAGE',
	'SET_MONARCH',
	'SET_INITIATIVE',
	'RESET_GAME',
	'GAME_STATE',
	'TIMER_STATE',
	'FULL_STATE_SYNC'
]);

const isSyncAction = (value: unknown): value is SyncAction => {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
	const action = value as Record<string, unknown>;
	return (
		typeof action.type === 'string' &&
		SYNC_ACTION_TYPES.has(action.type) &&
		action.payload !== null &&
		typeof action.payload === 'object' &&
		!Array.isArray(action.payload)
	);
};

export class WebRTCManager {
	private peerConnection: RTCPeerConnection | null = null;
	private dataChannel: RTCDataChannel | null = null;
	private onMessage: MessageHandler;
	private onStatusChange: StatusHandler;

	constructor(onMessage: MessageHandler, onStatusChange: StatusHandler) {
		this.onMessage = onMessage;
		this.onStatusChange = onStatusChange;
	}

	/** Creates a new RTCPeerConnection with ICE server config. */
	private createPeer(): RTCPeerConnection {
		if (typeof RTCPeerConnection === 'undefined') {
			throw new Error('WebRTC is unavailable in this browser or WebView');
		}
		const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

		// "connected" is reported by the data channel only: ICE can be up while the
		// SCTP channel is still opening (or never opens).
		pc.oniceconnectionstatechange = () => {
			console.info('[sync] ICE state', pc.iceConnectionState);
			if (
				pc.iceConnectionState === 'disconnected' ||
				pc.iceConnectionState === 'closed' ||
				pc.iceConnectionState === 'failed'
			) {
				this.onStatusChange('disconnected');
			}
		};

		return pc;
	}

	/** Sets up data channel event handlers. */
	private setupDataChannel(channel: RTCDataChannel) {
		this.dataChannel = channel;

		channel.onopen = () => {
			console.info('[sync] data channel open');
			this.onStatusChange('connected');
		};

		channel.onclose = () => {
			console.info('[sync] data channel closed');
			this.onStatusChange('disconnected');
		};

		channel.onerror = (e) => {
			console.error('[sync] data channel error', e);
			this.onStatusChange('error', String(e));
		};

		channel.onmessage = (event: MessageEvent<string>) => {
			try {
				const action = JSON.parse(event.data, lifeTotalJsonReviver) as unknown;
				if (isSyncAction(action)) this.onMessage(action);
			} catch {
				// ignore malformed messages
			}
		};
	}

	/**
	 * Host: Creates an offer SDP and waits for all ICE candidates.
	 * Returns the serialized offer (compressed SDP) ready for QR display.
	 */
	async createOffer(): Promise<string> {
		const { serializeSdp } = await import('./syncCompression');
		this.peerConnection = this.createPeer();
		const dc = this.peerConnection.createDataChannel('mtg-sync', { ordered: true });
		this.setupDataChannel(dc);

		const offer = await this.peerConnection.createOffer();
		await this.peerConnection.setLocalDescription(offer);

		// Wait for ICE gathering to complete
		await this.waitForIceComplete(this.peerConnection);

		const localDesc = this.peerConnection.localDescription;
		if (!localDesc) throw new Error('No local description after ICE gathering');
		return serializeSdp(localDesc);
	}

	/**
	 * Guest: Accepts an offer SDP from QR scan, creates answer, waits for ICE.
	 * Returns the serialized answer ready for QR display.
	 */
	async createAnswer(offerPayload: string): Promise<string> {
		const { serializeSdp, deserializeSdp } = await import('./syncCompression');

		const offerDesc = deserializeSdp(offerPayload);
		if (!offerDesc) throw new Error('Invalid offer payload');

		this.peerConnection = this.createPeer();

		this.peerConnection.ondatachannel = (event) => {
			this.setupDataChannel(event.channel);
		};

		await this.peerConnection.setRemoteDescription(offerDesc);
		const answer = await this.peerConnection.createAnswer();
		await this.peerConnection.setLocalDescription(answer);

		// Wait for ICE gathering to complete
		await this.waitForIceComplete(this.peerConnection);

		const localDesc = this.peerConnection.localDescription;
		if (!localDesc) throw new Error('No local description after ICE gathering');
		return serializeSdp(localDesc);
	}

	/**
	 * Host: Finalizes connection by accepting guest's answer SDP from QR scan.
	 */
	async acceptAnswer(answerPayload: string): Promise<void> {
		const { deserializeSdp } = await import('./syncCompression');

		const answerDesc = deserializeSdp(answerPayload);
		if (!answerDesc) throw new Error('Invalid answer payload');
		if (!this.peerConnection) throw new Error('No peer connection');
		await this.peerConnection.setRemoteDescription(answerDesc);
	}

	/**
	 * Sends a sync action to the remote peer via DataChannel.
	 */
	sendAction(action: SyncAction): void {
		if (!this.dataChannel || this.dataChannel.readyState !== 'open') return;
		try {
			this.dataChannel.send(JSON.stringify(action, lifeTotalJsonReplacer));
		} catch (e) {
			// A full game state can exceed the SCTP max message size on some browsers.
			console.error('[sync] failed to send action', action.type, e);
		}
	}

	/**
	 * Closes the peer connection and data channel.
	 */
	close(): void {
		this.dataChannel?.close();
		this.peerConnection?.close();
		this.dataChannel = null;
		this.peerConnection = null;
	}

	/** Returns true if the data channel is open. */
	get isConnected(): boolean {
		return this.dataChannel?.readyState === 'open';
	}

	/** Waits for ICE candidate gathering to complete (max 5 seconds). */
	private waitForIceComplete(pc: RTCPeerConnection): Promise<void> {
		return new Promise((resolve) => {
			if (pc.iceGatheringState === 'complete') {
				resolve();
				return;
			}
			const timeout = setTimeout(() => resolve(), 5000);
			pc.onicegatheringstatechange = () => {
				if (pc.iceGatheringState === 'complete') {
					clearTimeout(timeout);
					resolve();
				}
			};
		});
	}
}
