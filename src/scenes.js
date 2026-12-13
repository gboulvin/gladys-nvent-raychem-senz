// Scene actions, declared in the manifest `scene_actions` and keyed the same.
// Throwing fails THIS action only. Never fire a scene event from here as a
// consequence of the action itself, except the change detection of a refresh,
// which reflects the real device and not the action.

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshAll } from './devices/index.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async refresh_thermostats(gladys, { config }) {
    logger.info('Scene action refresh_thermostats');
    const thermostats = await refreshAll(gladys, config);
    return {
      count: thermostats.length,
      offline: thermostats.filter((thermostat) => !thermostat.online).length,
    };
  },
};
