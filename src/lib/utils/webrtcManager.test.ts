import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WebRTCManager } from './webrtcManager';
import { serializeSdp } from './syncCompression';
import type { SyncAction } from '$lib/types/sync';

class FakeDataChannel {
	readyState: 'open' | 'closed' | 'connecting' = 'open';
	onopen: (() => void) | null = null;
	onclose: (() => void) | null = null;
	onerror: ((event: unknown) => void) | null = null;
	onmessage: ((event: MessageEvent<string>) => void) | null = null;
	send = vi.fn();
	close = vi.fn(() => {
		this.readyState = 'closed';
	});
}

class FakeRTCPeerConnection {
	static instances: FakeRTCPeerConnection[] = [];
	iceConnectionState = 'new';
	iceGatheringState = 'complete';
	localDescription: RTCSessionDescriptionInit | null = {
		type: 'offer',
		sdp: 'offer-sdp'
	};
	oniceconnectionstatechange: (() => void) | null = null;
	onicegatheringstatechange: (() => void) | null = null;
	ondatachannel: ((event: { channel: FakeDataChannel }) => void) | null = null;
	dataChannel = new FakeDataChannel();
	createDataChannel = vi.fn(() => this.dataChannel);
	createOffer = vi.fn(
		async () => ({ type: 'offer', sdp: 'offer-sdp' }) as RTCSessionDescriptionInit
	);
	createAnswer = vi.fn(
		async () => ({ type: 'answer', sdp: 'answer-sdp' }) as RTCSessionDescriptionInit
	);
	setLocalDescription = vi.fn(async (description: RTCSessionDescriptionInit) => {
		this.localDescription = description;
	});
	setRemoteDescription = vi.fn(async () => undefined);
	close = vi.fn();

	constructor(_options?: RTCConfiguration) {
		FakeRTCPeerConnection.instances.push(this);
	}
}

beforeEach(() => {
	FakeRTCPeerConnection.instances = [];
	vi.stubGlobal('RTCPeerConnection', FakeRTCPeerConnection);
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

const action = (overrides: Partial<SyncAction> = {}): SyncAction => ({
	id: 'action-1',
	timestamp: 123,
	sourcePlayerId: 'peer-1',
	targetPlayerId: 'all',
	type: 'CHANGE_LIFE',
	payload: { playerId: 1, lifeTotal: 37 },
	...overrides
});

describe('WebRTCManager', () => {
	it('does not report connected for an ICE state change alone', async () => {
		const status = vi.fn();
		const manager = new WebRTCManager(vi.fn(), status);

		await manager.createOffer();
		const peer = FakeRTCPeerConnection.instances[0];
		peer.iceConnectionState = 'connected';
		peer.oniceconnectionstatechange?.();

		expect(status).not.toHaveBeenCalledWith('connected');
	});

	it('reports disconnected for disconnected ICE states', async () => {
		const status = vi.fn();
		const manager = new WebRTCManager(vi.fn(), status);

		await manager.createOffer();
		const peer = FakeRTCPeerConnection.instances[0];
		for (const state of ['disconnected', 'closed', 'failed']) {
			peer.iceConnectionState = state;
			peer.oniceconnectionstatechange?.();
		}

		expect(status).toHaveBeenCalledTimes(3);
		expect(status).toHaveBeenLastCalledWith('disconnected');
	});

	it('reports connected and disconnected through data-channel events', async () => {
		const status = vi.fn();
		const message = vi.fn();
		const manager = new WebRTCManager(message, status);

		await manager.createOffer();
		const channel = FakeRTCPeerConnection.instances[0].dataChannel;
		channel.onopen?.();
		channel.onclose?.();

		expect(status).toHaveBeenNthCalledWith(1, 'connected');
		expect(status).toHaveBeenNthCalledWith(2, 'disconnected');
	});

	it('reports data-channel errors', async () => {
		const status = vi.fn();
		const manager = new WebRTCManager(vi.fn(), status);

		await manager.createOffer();
		const channel = FakeRTCPeerConnection.instances[0].dataChannel;
		channel.onerror?.('channel failed');

		expect(status).toHaveBeenCalledWith('error', 'channel failed');
	});

	it('ignores malformed incoming JSON', async () => {
		const message = vi.fn();
		const manager = new WebRTCManager(message, vi.fn());

		await manager.createOffer();
		const channel = FakeRTCPeerConnection.instances[0].dataChannel;
		channel.onmessage?.({ data: '{broken' } as MessageEvent<string>);

		expect(message).not.toHaveBeenCalled();
	});

	it('revives valid incoming JSON actions', async () => {
		const message = vi.fn();
		const manager = new WebRTCManager(message, vi.fn());

		await manager.createOffer();
		const channel = FakeRTCPeerConnection.instances[0].dataChannel;
		channel.onmessage?.({ data: JSON.stringify(action()) } as MessageEvent<string>);

		expect(message).toHaveBeenCalledWith(expect.objectContaining({ type: 'CHANGE_LIFE' }));
	});

	it('ignores malformed incoming sync payloads', async () => {
		const message = vi.fn();
		const manager = new WebRTCManager(message, vi.fn());

		await manager.createOffer();
		const channel = FakeRTCPeerConnection.instances[0].dataChannel;
		for (const payload of [
			'null',
			'[]',
			'{}',
			'{"type":"UNKNOWN","payload":{}}',
			'{"type":"CHANGE_LIFE","payload":null}'
		]) {
			channel.onmessage?.({ data: payload } as MessageEvent<string>);
		}

		expect(message).not.toHaveBeenCalled();
	});

	it('serializes and sends actions only on an open channel', async () => {
		const manager = new WebRTCManager(vi.fn(), vi.fn());
		await manager.createOffer();
		const channel = FakeRTCPeerConnection.instances[0].dataChannel;
		channel.readyState = 'open';

		manager.sendAction(action());
		expect(channel.send).toHaveBeenCalledOnce();
		expect(JSON.parse(channel.send.mock.calls[0][0])).toMatchObject({
			type: 'CHANGE_LIFE',
			payload: { playerId: 1, lifeTotal: 37 }
		});

		channel.readyState = 'closed';
		manager.sendAction(action());
		expect(channel.send).toHaveBeenCalledOnce();
	});

	it('handles send failures without throwing', async () => {
		const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const manager = new WebRTCManager(vi.fn(), vi.fn());
		await manager.createOffer();
		const channel = FakeRTCPeerConnection.instances[0].dataChannel;
		channel.send.mockImplementation(() => {
			throw new Error('SCTP limit');
		});

		expect(() => manager.sendAction(action())).not.toThrow();
		expect(consoleSpy).toHaveBeenCalled();
	});

	it('creates an offer and waits for ICE completion', async () => {
		const manager = new WebRTCManager(vi.fn(), vi.fn());
		const payload = await manager.createOffer();

		expect(payload).toBeTruthy();
		expect(FakeRTCPeerConnection.instances).toHaveLength(1);
		expect(FakeRTCPeerConnection.instances[0].createOffer).toHaveBeenCalled();
	});

	it('rejects an invalid offer payload when creating an answer', async () => {
		const manager = new WebRTCManager(vi.fn(), vi.fn());
		await expect(manager.createAnswer('not-valid-sdp')).rejects.toThrow();
	});

	it('requires a peer connection before accepting an answer', async () => {
		const manager = new WebRTCManager(vi.fn(), vi.fn());
		const validAnswer = serializeSdp({
			type: 'answer',
			sdp: 'v=0\r\no=- 1 1 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\n'
		});
		await expect(manager.acceptAnswer(validAnswer)).rejects.toThrow('No peer connection');
	});

	it('closes the data channel and peer connection', async () => {
		const manager = new WebRTCManager(vi.fn(), vi.fn());
		await manager.createOffer();
		const peer = FakeRTCPeerConnection.instances[0];

		manager.close();
		expect(peer.dataChannel.close).toHaveBeenCalledOnce();
		expect(peer.close).toHaveBeenCalledOnce();
		expect(manager.isConnected).toBe(false);
	});
});
