import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  SenzError,
  fetchThermostats,
  isConfigured,
  normalizeThermostat,
  resetSession,
} from '../src/senz.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({ client_id: 'id', client_secret: 's', refresh_token: 'r1' });
const RAW = {
  serialNumber: 'T-1',
  name: 'Bathroom',
  currentTemperature: 2150,
  setPointTemperature: 2300,
  mode: 1,
  isOnline: true,
};

beforeEach(async () => {
  process.env.SENZ_DATA_DIR = await mkdtemp(join(tmpdir(), 'senz-'));
  resetSession();
});

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

test('isConfigured needs the three credentials', () => {
  assert.equal(isConfigured(config), true);
  assert.equal(isConfigured(normalizeConfig({ client_id: 'id' })), false);
});

test('normalizeThermostat converts hundredths of a degree', () => {
  assert.deepEqual(normalizeThermostat(RAW), {
    id: 'T-1',
    name: 'Bathroom',
    temperature: 21.5,
    setpoint: 23,
    mode: 1,
    online: true,
  });
  const sparse = normalizeThermostat({ serialNumber: 'T-2', isOnline: false });
  assert.equal(sparse.temperature, null);
  assert.equal(sparse.mode, null);
  assert.equal(sparse.online, false);
  assert.equal(sparse.name, 'SENZ T-2');
});

test('fetchThermostats refreshes the token, reads the account and caches it', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, init });
    return String(url).includes('token')
      ? json({ access_token: 'A', expires_in: 3600, refresh_token: 'r2' })
      : json({ thermostats: [RAW] });
  });
  const first = await fetchThermostats(config);
  assert.equal(first[0].id, 'T-1');
  assert.equal(calls[1].init.headers.authorization, 'Bearer A');
  await fetchThermostats(config);
  assert.equal(calls.length, 2, 'the second read comes from the cache');
  await fetchThermostats(config, { force: true });
  assert.equal(calls.length, 3, 'forced read reuses the access token');
  const saved = JSON.parse(await readFile(join(process.env.SENZ_DATA_DIR, 'senz-token.json')));
  assert.equal(saved.refresh_token, 'r2', 'the rotated refresh token is kept');
  // A silent server must not block the integration: every request has a deadline.
  for (const { init } of calls) assert.ok(init.signal instanceof AbortSignal);
});

test('a 401 renews the token once, then fails', async (t) => {
  let tokens = 0;
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).includes('token')) {
      tokens += 1;
      return json({ access_token: `A${tokens}` });
    }
    return json({}, 401);
  });
  await assert.rejects(fetchThermostats(config), SenzError);
  assert.equal(tokens, 2);
});

test('a refused token refresh is an error without leaking secrets', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => json({}, 400));
  await assert.rejects(fetchThermostats(config), (err) => {
    assert.match(err.message, /HTTP 400/);
    assert.doesNotMatch(err.message, /r1|s\b/);
    return true;
  });
});

test('without credentials nothing is requested', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => assert.fail('no request expected'));
  await assert.rejects(fetchThermostats(normalizeConfig()), /not configured/);
});
