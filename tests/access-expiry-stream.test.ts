import { expect, it, vi } from 'vitest';
import { EventEmitter, once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import WebSocket from 'ws';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { buildApp } from '../server/app';
import { removeTempFixture } from './safe-temp';

it('closes an established event stream once its Access token expires', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'hajimink-access-expiry-'));
  const adapter = Object.assign(new EventEmitter(), { status: { connected: false, compatible: false }, close() {} });
  const accessIssuer = 'https://owner.cloudflareaccess.com', accessAudience = 'aud', allowedEmail = 'owner@example.com';
  const origin = 'https://agent.example.com', host = 'agent.example.com';
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = await exportJWK(publicKey); jwk.kid = 'fixture';
  const original = globalThis.setInterval; let tick: (() => void) | undefined;
  const spy = vi.spyOn(globalThis, 'setInterval').mockImplementation(((callback: (...args: any[]) => void, delay?: number, ...args: any[]) => {
    if (delay === 25_000) tick = () => callback(...args);
    return original(callback, delay, ...args);
  }) as typeof setInterval);
  const { app } = await buildApp({ mode: 'access', port: 3000, publicOrigin: origin, accessIssuer, accessAudience, allowedEmail, dataDir: directory }, { adapter: adapter as any, keys: createLocalJWKSet({ keys: [jwk] }), serveStatic: false });
  let socket: WebSocket | undefined;
  try {
    expect(tick).toBeTypeOf('function');
    // Short-lived token: long enough to complete the upgrade, then it lapses
    // while the socket is idle so only the heartbeat can notice the expiry.
    const expiresAt = (Math.floor(Date.now() / 1000) + 3) * 1000;
    const token = await new SignJWT({ email: allowedEmail }).setProtectedHeader({ alg: 'RS256', kid: 'fixture' }).setIssuer(accessIssuer).setAudience(accessAudience).setExpirationTime(Math.floor(expiresAt / 1000)).sign(privateKey);
    const access = { 'cf-access-jwt-assertion': token };
    const bootstrap = await app.inject({ url: '/api/session', headers: { host, ...access } });
    const cookie = bootstrap.cookies.map(value => `${value.name}=${value.value}`).join('; ');
    await app.listen({ host: '127.0.0.1', port: 0 });
    const port = (app.server.address() as AddressInfo).port;
    socket = new WebSocket(`ws://127.0.0.1:${port}/api/events`, { headers: { host, origin, cookie, ...access } });
    const greeting = once(socket, 'message'); await once(socket, 'open');
    expect(JSON.parse((await greeting)[0].toString())).toMatchObject({ type: 'desktop', harness: 'codex' });
    await new Promise(resolve => setTimeout(resolve, Math.max(0, expiresAt - Date.now()) + 100));
    expect(socket.readyState).toBe(WebSocket.OPEN);
    const closed = once(socket, 'close'); tick!();
    const [code, reason] = await closed;
    expect(code).toBe(1008);
    expect(reason.toString()).toContain('过期');
  } finally {
    socket?.terminate(); spy.mockRestore(); await app.close(); removeTempFixture(directory, 'hajimink-access-expiry-');
  }
}, 10_000);
