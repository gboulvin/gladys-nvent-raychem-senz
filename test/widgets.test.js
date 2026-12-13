import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { THERMOSTATS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { resetLastSeen } from '../src/devices/index.js';
import { fetchThermostats, resetSession } from '../src/senz.js';
import { normalizeConfig } from '../src/config.js';

const gladys = createFakeGladys();
const config = normalizeConfig({ client_id: 'id', client_secret: 's', refresh_token: 'r' });
const widget = WIDGETS[THERMOSTATS_WIDGET];
const get = (cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

beforeEach(() => {
  resetLastSeen();
  resetSession();
});

const mockCloud = (t, thermostats) =>
  t.mock.method(globalThis, 'fetch', async (url) => ({
    ok: true,
    status: 200,
    json: async () => (String(url).includes('token') ? { access_token: 'A' } : { thermostats }),
  }));

test('the widget content is valid without credentials and without data', async () => {
  assert.deepEqual(validateWidgetContent(await get(normalizeConfig())), []);
  assert.deepEqual(validateWidgetContent(await get()), []);
});

test('the widget shows each thermostat with a live tile and a refresh button', async (t) => {
  mockCloud(t, [
    {
      serialNumber: 'T-1',
      name: 'Bathroom',
      currentTemperature: 2100,
      setPointTemperature: 2300,
      mode: 2,
      isOnline: false,
    },
  ]);
  await fetchThermostats(config, { force: true });
  const content = await get();
  assert.deepEqual(validateWidgetContent(content), []);
  const tile = content.components.find((c) => c.device_feature);
  assert.equal(tile.device_feature, gladys.externalIds('thermostat', 'T-1').feature('temperature'));
  const status = content.components.find((c) => c.type === 'status');
  assert.ok(
    status.items.some((item) => item.color === 'danger'),
    'offline is flagged',
  );
  assert.ok(content.components.some((c) => c.type === 'button'));
});

test('the refresh button reads the cloud and answers a short toast', async (t) => {
  mockCloud(t, [{ serialNumber: 'T-1', currentTemperature: 2100, isOnline: true }]);
  const message = await widget.action(gladys, {
    actionKey: 'refresh',
    params: {},
    settings: {},
    config,
  });
  assert.ok(message.en && message.en.length <= 200);
});

test('an unknown widget action fails', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
