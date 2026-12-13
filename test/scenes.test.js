import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { resetLastSeen } from '../src/devices/index.js';
import { resetSession } from '../src/senz.js';
import { normalizeConfig } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ client_id: 'id', client_secret: 's', refresh_token: 'r' });

beforeEach(() => {
  resetLastSeen();
  resetSession();
});

test('refresh_thermostats reads the cloud, publishes, and returns declared outputs', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => ({
    ok: true,
    status: 200,
    json: async () =>
      String(url).includes('token')
        ? { access_token: 'A' }
        : {
            thermostats: [
              { serialNumber: 'T-1', currentTemperature: 2100, isOnline: true },
              { serialNumber: 'T-2', currentTemperature: 1900, isOnline: false },
            ],
          },
  }));
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_thermostats(gladys, { fields: {}, config });
  assert.deepEqual(outputs, { count: 2, offline: 1 });
  const declared = manifest.scene_actions
    .find((a) => a.key === 'refresh_thermostats')
    .outputs.map((o) => o.key);
  for (const key of Object.keys(outputs)) assert.ok(declared.includes(key));
  assert.equal(
    gladys.fake.lastState(`${gladys.externalIds('thermostat', 'T-1').feature('temperature')}`),
    21,
  );
});

test('refresh_thermostats fails when the credentials are missing', async () => {
  await assert.rejects(
    SCENE_ACTIONS.refresh_thermostats(createFakeGladys(), {
      fields: {},
      config: normalizeConfig(),
    }),
    /not configured/,
  );
});
