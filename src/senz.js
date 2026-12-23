// -----------------------------------------------------------------------------
// nVent RAYCHEM SENZ cloud client (OAuth2 refresh-token flow, like the Home
// Assistant `senz` integration built on aiosenz).
//
// The user creates an application on the nVent developer portal, runs the
// OAuth2 authorization once, and pastes the client id, secret and refresh
// token in the configuration. The access token is renewed here; when the
// cloud rotates the refresh token, the new one is kept in /data (the only
// writable volume), tied to the configured token it replaced.
// NEVER log a token or the secret.
// -----------------------------------------------------------------------------

import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const API_URL = 'https://api.senzthermostat.nvent.com/api/v1';
export const TOKEN_URL = 'https://id.senzthermostat.nvent.com/connect/token';

// Several devices poll at once: share one cloud read for a short while.
const CACHE_MS = 30_000;
const EXPIRY_MARGIN_MS = 60_000;
// `fetch` alone waits up to 5 minutes for a silent server.
const REQUEST_TIMEOUT_MS = 15_000;

let session = null; // { accessToken, expiresAt, refreshToken, source }
let cache = null; // { at, thermostats }

export class SenzError extends Error {}

const tokenFile = () => join(process.env.SENZ_DATA_DIR ?? '/data', 'senz-token.json');

/** Forget tokens and cached data (config change, tests). */
export function resetSession() {
  session = null;
  cache = null;
}

export function isConfigured(config) {
  return Boolean(config.client_id && config.client_secret && config.refresh_token);
}

async function storedRefreshToken(config) {
  try {
    const saved = JSON.parse(await readFile(tokenFile(), 'utf8'));
    if (saved.source === config.refresh_token && saved.refresh_token) {
      return saved.refresh_token;
    }
  } catch {
    // No file yet, or unreadable: start from the configured token.
  }
  return config.refresh_token;
}

async function getAccessToken(config) {
  const sameSession = session?.source === config.refresh_token;
  if (sameSession && session.expiresAt - Date.now() > EXPIRY_MARGIN_MS) {
    return session.accessToken;
  }
  const refreshToken = sameSession ? session.refreshToken : await storedRefreshToken(config);
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: config.client_id,
      client_secret: config.client_secret,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new SenzError(`SENZ token refresh refused (HTTP ${response.status})`);
  }
  const body = await response.json();
  if (!body.access_token) {
    throw new SenzError('SENZ token refresh returned no access token');
  }
  const nextRefresh = body.refresh_token || refreshToken;
  session = {
    accessToken: body.access_token,
    expiresAt: Date.now() + Number(body.expires_in ?? 3600) * 1000,
    refreshToken: nextRefresh,
    source: config.refresh_token,
  };
  if (nextRefresh !== refreshToken) {
    await writeFile(
      tokenFile(),
      JSON.stringify({ source: config.refresh_token, refresh_token: nextRefresh }),
      { mode: 0o600 },
    ).catch(() => {});
  }
  return session.accessToken;
}

const toDegrees = (hundredths) => {
  const value = Number(hundredths);
  return Number.isFinite(value) ? value / 100 : null;
};

/** Turn a cloud thermostat into the shape the integration works with. */
export function normalizeThermostat(raw) {
  const id = String(raw.serialNumber ?? raw.id ?? '');
  const mode = Number(raw.mode);
  return {
    id,
    name: raw.name ? String(raw.name) : `SENZ ${id}`,
    // The cloud reports temperatures in hundredths of a degree Celsius.
    temperature: toDegrees(raw.currentTemperature),
    setpoint: toDegrees(raw.setPointTemperature),
    mode: Number.isFinite(mode) ? mode : null,
    online: raw.isOnline !== false,
  };
}

async function request(config, retry = true) {
  const token = await getAccessToken(config);
  const response = await fetch(`${API_URL}/account`, {
    headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (response.status === 401 && retry) {
    session = null;
    return request(config, false);
  }
  if (!response.ok) {
    throw new SenzError(`SENZ API error (HTTP ${response.status})`);
  }
  return response.json();
}

/**
 * Read the thermostats of the account.
 * @param {object} config normalized config
 * @param {{ force?: boolean }} [options] `force` bypasses the short cache
 */
export async function fetchThermostats(config, { force = false } = {}) {
  if (!isConfigured(config)) {
    throw new SenzError('SENZ credentials are not configured');
  }
  if (!force && cache && Date.now() - cache.at < CACHE_MS) {
    return cache.thermostats;
  }
  const body = await request(config);
  const list = Array.isArray(body) ? body : (body.thermostats ?? []);
  const thermostats = list.map(normalizeThermostat).filter((thermostat) => thermostat.id);
  cache = { at: Date.now(), thermostats };
  return thermostats;
}

/** Last thermostats read, without any request (widgets). */
export function cachedThermostats() {
  return cache?.thermostats ?? [];
}
