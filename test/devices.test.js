import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  MODE_CHANGED_TRIGGER,
  OFFLINE_TRIGGER,
  ONLINE_TRIGGER,
  buildDiscoveredDevices,
  createPoller,
  resetLastSeen,
  syncThermostats,
} from '../src/devices/index.js';
import { resetSession } from '../src/senz.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({ client_id: 'id', client_secret: 's', refresh_token: 'r' });
const thermostat = (over = {}) => ({
  id: 'T-1',
  name: 'Bathroom',
  temperature: 21.5,
  setpoint: 23,
  mode: 1,
  online: true,
  ...over,
});

beforeEach(() => {
  resetLastSeen();
  resetSession();
});

test('Gladys accepts the discovery payload, with every mandatory column', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, [thermostat(), thermostat({ id: 'T-2' })]);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 2);
  for (const device of devices) {
    for (const feature of device.features) {
      for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[column], undefined, `${feature.external_id}: ${column}`);
      }
    }
  }
});

test('external ids come from the serial number, not the name', () => {
  const gladys = createFakeGladys();
  const [a] = buildDiscoveredDevices(gladys, [thermostat({ name: 'A' })]);
  const [b] = buildDiscoveredDevices(gladys, [thermostat({ name: 'B' })]);
  assert.equal(a.external_id, b.external_id);
});

test('the states are published, an unknown value is skipped', async () => {
  const gladys = createFakeGladys();
  await syncThermostats(gladys, [thermostat({ setpoint: null })]);
  const ids = gladys.externalIds('thermostat', 'T-1');
  assert.equal(gladys.fake.lastState(ids.feature('temperature')), 21.5);
  assert.equal(gladys.fake.lastState(ids.feature('mode')), 1);
  assert.equal(gladys.fake.lastState(ids.feature('setpoint')), undefined);
});

test('events fire on a change only, never on the first read', async () => {
  const gladys = createFakeGladys();
  await syncThermostats(gladys, [thermostat()]);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await syncThermostats(gladys, [thermostat()]);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'no change, no event');

  await syncThermostats(gladys, [thermostat({ mode: 2 })]);
  const [modeEvent] = gladys.fake.sceneEvents;
  assert.equal(modeEvent.key, MODE_CHANGED_TRIGGER);
  assert.equal(modeEvent.data.mode, 'Manual');
  assert.equal(modeEvent.data.previous_mode, 'Auto');
  assert.equal(modeEvent.data.device, gladys.externalIds('thermostat', 'T-1').device);

  await syncThermostats(gladys, [thermostat({ mode: 2, online: false })]);
  assert.equal(gladys.fake.sceneEvents.at(-1).key, OFFLINE_TRIGGER);
  await syncThermostats(gladys, [thermostat({ mode: 2, online: true })]);
  assert.equal(gladys.fake.sceneEvents.at(-1).key, ONLINE_TRIGGER);
});

test('the poller applies the refresh interval and retries a failed read', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  const device = { external_id: gladys.externalIds('thermostat', 'T-1').device };
  let fail = true;
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (fail) throw new Error('network down');
    return String(url).includes('token')
      ? { ok: true, status: 200, json: async () => ({ access_token: 'A' }) }
      : {
          ok: true,
          status: 200,
          json: async () => ({
            thermostats: [{ serialNumber: 'T-1', currentTemperature: 2000, isOnline: true }],
          }),
        };
  });
  const poll = createPoller();
  await assert.rejects(poll(gladys, device, config), /network down/);
  fail = false;
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(gladys.fake.lastState(`${device.external_id}:temperature`), 20);
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await poll(gladys, device, config), false, 'skipped within 5 minutes');
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES * 4);
  assert.equal(await poll(gladys, device, config), true, 'due again at 5 minutes');
});

test('a thermostat missing from the account is not polled', async (t) => {
  const gladys = createFakeGladys();
  t.mock.method(globalThis, 'fetch', async (url) => ({
    ok: true,
    status: 200,
    json: async () => (String(url).includes('token') ? { access_token: 'A' } : { thermostats: [] }),
  }));
  assert.equal(await createPoller()(gladys, { external_id: 'gone' }, config), false);
});
