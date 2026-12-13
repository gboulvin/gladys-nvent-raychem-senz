// Dashboard widget: the thermostats of the account at a glance.

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { DEVICE_TYPE, FEATURE, modeLabel } from './devices/thermostat.js';
import { cachedThermostats, isConfigured } from './senz.js';
import { refreshAll } from './devices/index.js';

const logger = createLogger({ name: 'widgets' });

export const THERMOSTATS_WIDGET = 'thermostats';
const REFRESH_ACTION = 'refresh';

const degrees = (value) => (value === null ? '–' : `${value.toFixed(1)} °C`);

export const WIDGETS = {
  [THERMOSTATS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${THERMOSTATS_WIDGET}`);
      if (!isConfigured(config)) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: {
                en: 'Fill in your SENZ credentials in the integration settings.',
                fr: "Renseignez vos identifiants SENZ dans les réglages de l'intégration.",
                de: 'Geben Sie Ihre SENZ-Zugangsdaten in den Einstellungen ein.',
                es: 'Introduzca sus credenciales SENZ en los ajustes de la integración.',
              },
            },
          ],
        };
      }
      const thermostats = cachedThermostats();
      const components = thermostats.flatMap((thermostat) => {
        const ids = gladys.externalIds(DEVICE_TYPE, thermostat.id);
        return [
          // Live tile, follows the published states.
          {
            type: 'value',
            label: thermostat.name,
            icon: 'thermometer',
            device_feature: ids.feature(FEATURE.TEMPERATURE),
          },
          {
            type: 'status',
            items: [
              {
                label: { en: 'Setpoint', fr: 'Consigne', de: 'Solltemperatur', es: 'Consigna' },
                icon: 'target',
                value: degrees(thermostat.setpoint),
                color: WIDGET_COLORS.NEUTRAL,
              },
              {
                label: { en: 'Mode', fr: 'Mode', de: 'Modus', es: 'Modo' },
                icon: 'settings',
                value: modeLabel(thermostat.mode),
                color: WIDGET_COLORS.INFO,
              },
              {
                label: { en: 'Connection', fr: 'Connexion', de: 'Verbindung', es: 'Conexión' },
                icon: 'wifi',
                value: thermostat.online
                  ? { en: 'Online', fr: 'En ligne', de: 'Online', es: 'En línea' }
                  : { en: 'Offline', fr: 'Hors ligne', de: 'Offline', es: 'Sin conexión' },
                color: thermostat.online ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
              },
            ],
          },
        ];
      });
      if (thermostats.length === 0) {
        components.push({
          type: 'text',
          text: {
            en: 'No thermostat read yet.',
            fr: 'Aucun thermostat lu pour le moment.',
            de: 'Noch kein Thermostat gelesen.',
            es: 'Aún no se ha leído ningún termostato.',
          },
        });
      }
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: REFRESH_ACTION },
      });
      return { ttl_seconds: 120, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${THERMOSTATS_WIDGET}.${actionKey}`);
      if (actionKey === REFRESH_ACTION) {
        const thermostats = await refreshAll(gladys, config);
        return {
          en: `${thermostats.length} thermostat(s) refreshed.`,
          fr: `${thermostats.length} thermostat(s) actualisé(s).`,
          de: `${thermostats.length} Thermostat(e) aktualisiert.`,
          es: `${thermostats.length} termostato(s) actualizado(s).`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
