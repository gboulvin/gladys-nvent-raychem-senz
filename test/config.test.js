import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the credentials and coerces the interval', () => {
  const config = normalizeConfig({
    client_id: ' abc ',
    refresh_token: 'tok\n',
    poll_frequency: '600',
  });
  assert.equal(config.client_id, 'abc');
  assert.equal(config.refresh_token, 'tok');
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back to the default for an invalid interval', () => {
  assert.equal(normalizeConfig({ poll_frequency: 'x' }).poll_frequency, 300);
});
