// -----------------------------------------------------------------------------
// Entry point of the nVent RAYCHEM SENZ integration. SDK wiring only: handlers
// are registered BEFORE connect(); the logic lives in src/.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import {
  buildDiscoveredDevices,
  createPoller,
  refreshAll,
  syncThermostats,
} from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { fetchThermostats, isConfigured, resetSession } from './src/senz.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

const NOT_CONFIGURED = {
  en: 'Enter the SENZ client id, client secret and refresh token.',
  fr: 'Renseignez le client id, le client secret et le refresh token SENZ.',
  de: 'Geben Sie Client-ID, Client-Secret und Refresh-Token von SENZ ein.',
  es: 'Introduzca el client id, el client secret y el refresh token de SENZ.',
};

async function publishDevices() {
  const thermostats = await fetchThermostats(config, { force: true });
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, thermostats));
  await syncThermostats(gladys, thermostats);
  return thermostats;
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the SENZ account');
  if (!isConfigured(config)) {
    await gladys.publishDiscoveredDevices([]);
    return;
  }
  await publishDevices();
});

// The thermostats are read-only: any command is refused.
gladys.onSetValue(async (device, feature) => {
  throw new Error(`${feature.external_id} is read-only`);
});

// --- Polling: Gladys asks to refresh a device --------------------------------
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  if (!isConfigured(config)) {
    return;
  }
  if (!(await pollDevice(gladys, device, config))) {
    logger.debug(`onPoll skipped for ${device.external_id}`);
  }
});

// --- Manifest action: "Test the connection" button ---------------------------
gladys.onAction('test_connection', async () => {
  if (!isConfigured(config)) {
    return NOT_CONFIGURED;
  }
  const thermostats = await refreshAll(gladys, config);
  return {
    en: `Connected to SENZ: ${thermostats.length} thermostat(s) found.`,
    fr: `Connecté à SENZ : ${thermostats.length} thermostat(s) trouvé(s).`,
    de: `Mit SENZ verbunden: ${thermostats.length} Thermostat(e) gefunden.`,
    es: `Conectado a SENZ: ${thermostats.length} termostato(s) encontrado(s).`,
  };
});

// --- Scene actions -----------------------------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config }),
    );
  }
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  resetSession();
  await connectToCloud();
});

// Read the account, publish the devices and report the application status.
async function connectToCloud() {
  if (!isConfigured(config)) {
    await gladys.setConnectionStatus(false, NOT_CONFIGURED);
    return;
  }
  try {
    await publishDevices();
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('SENZ connection failed', err.message);
    await gladys
      .setConnectionStatus(false, {
        en: 'Cannot reach SENZ: check the credentials and the logs.',
        fr: 'SENZ est injoignable : vérifiez les identifiants et les logs.',
        de: 'SENZ nicht erreichbar: Zugangsdaten und Logs prüfen.',
        es: 'No se puede acceder a SENZ: revise las credenciales y los registros.',
      })
      .catch(() => {});
  }
}

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await connectToCloud();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the nVent RAYCHEM SENZ integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
