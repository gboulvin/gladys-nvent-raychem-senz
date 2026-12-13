// -----------------------------------------------------------------------------
// Device layer: the thermostats come from the cloud account, so the device
// list is dynamic. This module turns a cloud read into Gladys devices, states
// and scene events, and routes the polls of Gladys.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES, createLogger } from '@gladysassistant/integration-sdk';
import { cachedThermostats, fetchThermostats } from '../senz.js';
import { DEVICE_TYPE, buildDevice, modeLabel, publishThermostat } from './thermostat.js';

const logger = createLogger({ name: DEVICE_TYPE });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const MODE_CHANGED_TRIGGER = 'mode_changed';
export const OFFLINE_TRIGGER = 'thermostat_offline';
export const ONLINE_TRIGGER = 'thermostat_online';
export const SCENE_TRIGGER_KEYS = [MODE_CHANGED_TRIGGER, OFFLINE_TRIGGER, ONLINE_TRIGGER];

// What the last read said, to fire an event only on a real change.
const lastSeen = new Map();

export function resetLastSeen() {
  lastSeen.clear();
}

export function buildDiscoveredDevices(gladys, thermostats) {
  return thermostats.map((thermostat) => buildDevice(gladys, thermostat));
}

async function fireEvents(gladys, thermostat) {
  const device = gladys.externalIds(DEVICE_TYPE, thermostat.id).device;
  const before = lastSeen.get(thermostat.id);
  lastSeen.set(thermostat.id, { mode: thermostat.mode, online: thermostat.online });
  if (!before) {
    return; // first read: nothing changed, only a baseline
  }
  const base = { device, name: thermostat.name };
  if (before.online && !thermostat.online) {
    await gladys.publishSceneEvent(OFFLINE_TRIGGER, base);
  } else if (!before.online && thermostat.online) {
    await gladys.publishSceneEvent(ONLINE_TRIGGER, base);
  }
  if (before.mode !== thermostat.mode && thermostat.mode !== null && before.mode !== null) {
    await gladys.publishSceneEvent(MODE_CHANGED_TRIGGER, {
      ...base,
      mode: modeLabel(thermostat.mode).en,
      previous_mode: modeLabel(before.mode).en,
      temperature: thermostat.temperature,
      setpoint: thermostat.setpoint,
    });
  }
}

/** Publish the states of the given thermostats and fire the changes. */
export async function syncThermostats(gladys, thermostats) {
  for (const thermostat of thermostats) {
    await publishThermostat(gladys, thermostat);
    await fireEvents(gladys, thermostat);
  }
}

/** Read the cloud now and publish everything (scene action, widget, action). */
export async function refreshAll(gladys, config) {
  const thermostats = await fetchThermostats(config, { force: true });
  await syncThermostats(gladys, thermostats);
  return thermostats;
}

/** Handler of onPoll for one device. Resolves false when it is unknown. */
export async function pollThermostat(gladys, device, config) {
  const thermostats = await fetchThermostats(config);
  const known = thermostats.find(
    (thermostat) => gladys.externalIds(DEVICE_TYPE, thermostat.id).device === device.external_id,
  );
  if (!known) {
    logger.warn(`Thermostat ${device.external_id} is no longer in the account`);
    return false;
  }
  await syncThermostats(gladys, [known]);
  return true;
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher applying the user's refresh interval
 * (`poll_frequency`, seconds) on top of Gladys' one-minute poll. Resolves
 * true when the device was read, false when skipped. A failed read is retried
 * at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function poll(gladys, device, config) {
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    const read = await pollThermostat(gladys, device, config);
    if (read) {
      lastReads.set(device.external_id, now);
    }
    return read;
  };
}

export { cachedThermostats };
