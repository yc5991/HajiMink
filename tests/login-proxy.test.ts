import { expect, it } from 'vitest';
import { loginRateLimitAddress } from '../server/security.js';

it('uses the direct peer unless its address and one forwarded IP are both valid', () => {
  const peer = '127.0.0.1';
  expect(loginRateLimitAddress(peer, '192.0.2.5')).toBe(peer);
  expect(loginRateLimitAddress(peer, '192.0.2.5', ['::1'])).toBe(peer);
  expect(loginRateLimitAddress(peer, ['192.0.2.5'], [peer])).toBe(peer);
  expect(loginRateLimitAddress(peer, '2001:0db8::5', [peer])).toBe('2001:db8::5');
});
