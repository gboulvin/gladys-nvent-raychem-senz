// -----------------------------------------------------------------------------
// Device type: SENZ THERMOSTAT (one Gladys device per thermostat of the
// account). Read-only: current temperature, setpoint and mode. The external id
// is built from the serial number the cloud gives, never from the name.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'thermostat';

export const FEATURE = { TEMPERATURE: 'temperature', SETPOINT: 'setpoint', MODE: 'mode' };

// Mode codes of the SENZ cloud; others are published as-is and named "other".
export const MODE_LABELS = {
  1: { en: 'Auto', fr: 'Auto', de: 'Auto', es: 'Auto' },
  2: { en: 'Manual', fr: 'Manuel', de: 'Manuell', es: 'Manual' },
};
export const OTHER_MODE = { en: 'Other', fr: 'Autre', de: 'Andere', es: 'Otro' };

export const modeLabel = (mode) => MODE_LABELS[mode] ?? OTHER_MODE;

export function buildDevice(gladys, thermostat) {
  const ids = gladys.externalIds(DEVICE_TYPE, thermostat.id);
  return {
    name: thermostat.name,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Temperature',
        external_id: ids.feature(FEATURE.TEMPERATURE),
        category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.CELSIUS,
        min: -40,
        max: 100,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Setpoint',
        external_id: ids.feature(FEATURE.SETPOINT),
        category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
        type: DEVICE_FEATURE_TYPES.THERMOSTAT.TARGET_TEMPERATURE,
        unit: DEVICE_FEATURE_UNITS.CELSIUS,
        min: 0,
        max: 50,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Mode',
        external_id: ids.feature(FEATURE.MODE),
        category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
        type: DEVICE_FEATURE_TYPES.THERMOSTAT.MODE,
        min: 0,
        max: 10,
        read_only: true,
        has_feedback: false,
        keep_history: false,
      },
    ],
  };
}

/** Publish the known values of a thermostat (an unknown value is skipped). */
export async function publishThermostat(gladys, thermostat) {
  const ids = gladys.externalIds(DEVICE_TYPE, thermostat.id);
  const values = [
    [FEATURE.TEMPERATURE, thermostat.temperature],
    [FEATURE.SETPOINT, thermostat.setpoint],
    [FEATURE.MODE, thermostat.mode],
  ];
  const states = values
    .filter(([, state]) => state !== null)
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
  if (states.length > 0) {
    await gladys.publishStates(states);
  }
}
