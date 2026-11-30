import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  INVALID_API_KEY_MESSAGE,
  MISSING_API_KEY_MESSAGE,
  QUOTA_MESSAGE,
  toPublicImageError,
} from './image-errors';

describe('toPublicImageError', () => {
  it('keeps the missing-key message, including the flow prefix', () => {
    const error = new Error(`Flow execution failed: ${MISSING_API_KEY_MESSAGE}`);
    assert.equal(toPublicImageError(error), MISSING_API_KEY_MESSAGE);
  });

  it('reports an invalid key without echoing the provider payload', () => {
    assert.equal(
      toPublicImageError(new Error('API key not valid. Please pass a valid API key.')),
      INVALID_API_KEY_MESSAGE
    );
    assert.equal(toPublicImageError(new Error('401 Unauthorized')), INVALID_API_KEY_MESSAGE);
  });

  it('reports quota separately from a missing or rejected key', () => {
    assert.equal(
      toPublicImageError(new Error('Quota exceeded for this API key')),
      QUOTA_MESSAGE
    );
    assert.equal(
      toPublicImageError(new Error('429 RESOURCE_EXHAUSTED')),
      QUOTA_MESSAGE
    );
  });

  it('passes through style and ratio validation messages', () => {
    assert.equal(
      toPublicImageError(new Error('Flow execution failed: Choose a style from the list.')),
      'Choose a style from the list.'
    );
    assert.equal(
      toPublicImageError(new Error('Choose square, portrait, or widescreen.')),
      'Choose square, portrait, or widescreen.'
    );
  });
});
