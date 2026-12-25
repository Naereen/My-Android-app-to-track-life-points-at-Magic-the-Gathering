//
// A simple Node.js server that relays game state updates to connected clients using Server-Sent Events (SSE).
// Clients can connect to the /api/stream endpoint to receive real-time updates, and send POST requests to the same endpoint to update the game state.
// This server is designed to be used as a relay for streaming overlays, allowing a separate application (like a mobile app) to send game state updates that can be consumed by a web-based overlay for streaming platforms.
//

import http from 'node:http';
import https from 'node:https';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const CORS_ALLOW_ORIGIN = process.env.CORS_ALLOW_ORIGIN || '*';
const HTTPS_KEY_PATH = process.env.HTTPS_KEY_PATH;
const HTTPS_CERT_PATH = process.env.HTTPS_CERT_PATH;
const PING_INTERVAL_MS = 15000;
const MAX_BODY_SIZE = 1_000_000;

const formatSocketPeer = (socket) => {
	const address = socket?.remoteAddress || 'unknown-address';
	const port = socket?.remotePort ? `:${socket.remotePort}` : '';
	return `${address}${port}`;
};

const logIncomingRequest = (req, res) => {
	const method = req.method || 'UNKNOWN';
	const url = req.url || '/';
	const peer = formatSocketPeer(req.socket);
	const startedAt = Date.now();

	console.log(`[relay] request ${method} ${url} from ${peer}`);
	res.once('finish', () => {
		const durationMs = Date.now() - startedAt;
		console.log(
			`[relay] response ${method} ${url} status=${res.statusCode} duration=${durationMs}ms from ${peer}`
		);
	});
};

let latestState = {
	playerCount: 0,
	currentTurn: -1,
	names: [],
	lifeTotals: [],
	updatedAt: Date.now(),
	serverReceivedAt: Date.now()
};

const clients = new Map();

/**
 * Applies permissive CORS headers for browser-based controller and overlay clients.
 * @param {unknown} res - Parameter used by setCorsHeaders.
 * @returns {unknown} Result produced by setCorsHeaders.
 * @throws {Error} Propagates runtime errors from dependent browser, network, or store APIs.
 */
const setCorsHeaders = (res) => {
	res.setHeader('Access-Control-Allow-Origin', CORS_ALLOW_ORIGIN);
	res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
	res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
};

/**
 * Serializes and pushes one SSE `data:` frame to a connected response stream.
 * @param {unknown} res - Parameter used by writeSseData.
 * @param {unknown} data - Parameter used by writeSseData.
 * @returns {unknown} Result produced by writeSseData.
 * @throws {Error} Propagates runtime errors from dependent browser, network, or store APIs.
 */
const writeSseData = (res, data) => {
	res.write(`data: ${JSON.stringify(data)}\n\n`);
};

/**
 * Broadcasts latest payload to all active SSE clients and cleans up dead connections.
 * @param {unknown} data - Parameter used by sendToAllClients.
 * @returns {unknown} Result produced by sendToAllClients.
 * @throws {Error} Propagates runtime errors from dependent browser, network, or store APIs.
 */
const sendToAllClients = (data) => {
	for (const [clientId, client] of clients.entries()) {
		try {
			writeSseData(client.res, data);
		} catch {
			clearInterval(client.pingInterval);
			clients.delete(clientId);
			try {
				client.res.end();
			} catch {
				// noop
			}
		}
	}
};

/**
 * Creates HTTP server exposing relay endpoints: health check, SSE subscription, and state updates.
 * @returns {unknown} Result produced by createServer.
 * @throws {Error} Propagates runtime errors from dependent browser, network, or store APIs.
 */
const createServer = () => {
	const requestHandler = (req, res) => {
		const { method, url } = req;
		logIncomingRequest(req, res);

		if (!url) {
			res.writeHead(400, { 'Content-Type': 'application/json' });
			res.end(JSON.stringify({ error: 'Missing URL' }));
			return;
		}

		if (method === 'OPTIONS') {
			setCorsHeaders(res);
			res.writeHead(204);
			res.end();
			return;
		}

		if (method === 'GET' && url === '/health') {
			setCorsHeaders(res);
			res.writeHead(200, { 'Content-Type': 'application/json' });
			res.end(
				JSON.stringify({
					ok: true,
					connectedClients: clients.size,
					updatedAt: latestState.updatedAt
				})
			);
			return;
		}

		if (method === 'GET' && url.startsWith('/api/commander-spellbook/')) {
			const upstreamUrl = new URL(
				url.replace(/^\/api\/commander-spellbook/, ''),
				'https://backend.commanderspellbook.com'
			);
			fetch(upstreamUrl, {
				headers: { Accept: 'application/json' },
				signal: AbortSignal.timeout(10000)
			})
				.then(async (upstreamResponse) => {
					const body = await upstreamResponse.text();
					setCorsHeaders(res);
					res.writeHead(upstreamResponse.status, {
						'Content-Type': upstreamResponse.headers.get('content-type') || 'application/json'
					});
					res.end(body);
				})
				.catch(() => {
					setCorsHeaders(res);
					res.writeHead(502, { 'Content-Type': 'application/json' });
					res.end(JSON.stringify({ error: 'Commander Spellbook upstream unavailable' }));
				});
			return;
		}

		if (method === 'GET' && url.startsWith('/api/stream')) {
			setCorsHeaders(res);
			res.writeHead(200, {
				'Content-Type': 'text/event-stream; charset=utf-8',
				'Cache-Control': 'no-cache, no-transform',
				Connection: 'keep-alive',
				'X-Accel-Buffering': 'no'
			});

			res.write('retry: 3000\n\n');
			writeSseData(res, latestState);

			const clientId = randomUUID();
			const pingInterval = setInterval(() => {
				try {
					res.write(': ping\n\n');
				} catch {
					clearInterval(pingInterval);
					clients.delete(clientId);
				}
			}, PING_INTERVAL_MS);

			clients.set(clientId, { res, pingInterval });

			req.on('close', () => {
				clearInterval(pingInterval);
				clients.delete(clientId);
			});

			return;
		}

		if (method === 'POST' && url === '/api/stream') {
			let rawBody = '';
			let tooLarge = false;

			req.on('data', (chunk) => {
				rawBody += chunk;
				if (rawBody.length > MAX_BODY_SIZE) {
					tooLarge = true;
					req.destroy();
				}
			});

			req.on('end', () => {
				setCorsHeaders(res);

				if (tooLarge) {
					res.writeHead(413, { 'Content-Type': 'application/json' });
					res.end(JSON.stringify({ error: 'Payload too large' }));
					return;
				}

				try {
					const parsed = JSON.parse(rawBody || '{}');
					if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
						res.writeHead(400, { 'Content-Type': 'application/json' });
						res.end(JSON.stringify({ error: 'Invalid stream payload' }));
						return;
					}

					latestState = {
						...parsed,
						serverReceivedAt: Date.now()
					};

					sendToAllClients(latestState);

					res.writeHead(200, { 'Content-Type': 'application/json' });
					res.end(JSON.stringify({ ok: true, connectedClients: clients.size }));
				} catch {
					res.writeHead(400, { 'Content-Type': 'application/json' });
					res.end(JSON.stringify({ error: 'Invalid JSON body' }));
				}
			});

			req.on('error', () => {
				setCorsHeaders(res);
				res.writeHead(500, { 'Content-Type': 'application/json' });
				res.end(JSON.stringify({ error: 'Request stream error' }));
			});

			return;
		}

		setCorsHeaders(res);
		res.writeHead(404, { 'Content-Type': 'application/json' });
		res.end(JSON.stringify({ error: 'Not found' }));
	};

	if (HTTPS_KEY_PATH || HTTPS_CERT_PATH) {
		if (!HTTPS_KEY_PATH || !HTTPS_CERT_PATH) {
			throw new Error('HTTPS_KEY_PATH and HTTPS_CERT_PATH must be provided together');
		}

		const tlsOptions = {
			key: readFileSync(HTTPS_KEY_PATH),
			cert: readFileSync(HTTPS_CERT_PATH)
		};
		return https.createServer(tlsOptions, requestHandler);
	}

	return http.createServer(requestHandler);
};

const server = createServer();
server.on('connection', (socket) => {
	const peer = formatSocketPeer(socket);
	console.log(`[relay] connection open from ${peer}`);

	socket.once('close', () => {
		console.log(`[relay] connection close from ${peer}`);
	});
});

server.listen(PORT, HOST, () => {
	const protocol = HTTPS_KEY_PATH && HTTPS_CERT_PATH ? 'https' : 'http';
	console.log(`[relay] listening on ${protocol}://${HOST}:${PORT}`);
});
