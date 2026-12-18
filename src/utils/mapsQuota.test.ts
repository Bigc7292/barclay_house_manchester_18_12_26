import test from 'node:test';
import assert from 'node:assert/strict';
import { isGoogleMapsQuotaError } from './mapsQuota';

test('isGoogleMapsQuotaError detects demo key daily quota and standard GMP quota strings', () => {
  assert.equal(
    isGoogleMapsQuotaError(
      'Maps Demo Key limit reached: Your daily quota for Maps JavaScript 3D has been met. To continue without interruption and get higher limits, upgrade your account.'
    ),
    true
  );
  assert.equal(isGoogleMapsQuotaError('Google Maps JavaScript API error: OverQuotaMapError'), true);
  assert.equal(isGoogleMapsQuotaError(new Error('QuotaExceededError: daily limit hit')), true);
  assert.equal(isGoogleMapsQuotaError({ status: 'OVER_QUERY_LIMIT' }), true);
  assert.equal(isGoogleMapsQuotaError({ error: { code: 429, status: 'RESOURCE_EXHAUSTED' } }), true);
  assert.equal(isGoogleMapsQuotaError({ status: 429, message: 'Too Many Requests' }), true);
  assert.equal(
    isGoogleMapsQuotaError(new Error('Routes API failed with HTTP 429 rate limit')),
    true
  );
});

test('isGoogleMapsQuotaError ignores empty results, 404s, network errors, and WebGL errors', () => {
  assert.equal(isGoogleMapsQuotaError(null), false);
  assert.equal(isGoogleMapsQuotaError(undefined), false);
  assert.equal(isGoogleMapsQuotaError(''), false);
  assert.equal(isGoogleMapsQuotaError({ status: 'ZERO_RESULTS' }), false);
  assert.equal(isGoogleMapsQuotaError({ status: 'NOT_FOUND' }), false);
  assert.equal(isGoogleMapsQuotaError({ status: 404, message: 'Not Found' }), false);
  assert.equal(isGoogleMapsQuotaError(new Error('Failed to fetch')), false);
  assert.equal(isGoogleMapsQuotaError('WebGL2 is not available in this browser'), false);
});
