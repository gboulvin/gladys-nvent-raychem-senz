// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults must stay consistent with the manifest.

export const DEFAULT_CONFIG = {
  client_id: '',
  client_secret: '',
  refresh_token: '',
  // Seconds between two reads of the cloud. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const trimmed = (value) => String(value ?? '').trim();
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    client_id: trimmed(raw.client_id),
    client_secret: trimmed(raw.client_secret),
    refresh_token: trimmed(raw.refresh_token),
    poll_frequency: Number.isFinite(poll) ? poll : DEFAULT_CONFIG.poll_frequency,
  };
}
