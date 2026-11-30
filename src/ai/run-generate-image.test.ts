import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { STYLES } from '../lib/image-options';
import { MISSING_API_KEY_MESSAGE } from '../lib/image-errors';
import { runGenerateImage, type ImageGenerateCall } from './run-generate-image';

describe('runGenerateImage', () => {
  it('sends the styled prompt and aspect ratio to the generate call', async () => {
    const calls: ImageGenerateCall[] = [];
    const watercolor = STYLES.find((style) => style.id === 'watercolor');
    assert.ok(watercolor?.instruction);

    const result = await runGenerateImage(
      { prompt: 'a mountain hut', style: 'watercolor', aspectRatio: '16:9' },
      {
        apiKey: 'test-key',
        generate: async (request) => {
          calls.push(request);
          return { media: { url: 'data:image/png;base64,aaaa' } };
        },
      }
    );

    assert.equal(result.imageUrl, 'data:image/png;base64,aaaa');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].model, 'googleai/gemini-nano-banana-2.1');
    assert.equal(calls[0].prompt, `a mountain hut\n\nStyle: ${watercolor.instruction}`);
    assert.deepEqual(calls[0].config.imageConfig, { aspectRatio: '16:9' });
    assert.deepEqual(calls[0].config.responseModalities, ['TEXT', 'IMAGE']);
    assert.equal(calls[0].config.apiKey, 'test-key');
  });

  it('does not call generate when the style or ratio is not allowed', async () => {
    let called = false;
    await assert.rejects(
      () =>
        runGenerateImage(
          { prompt: 'a cat', style: 'cartoon', aspectRatio: '16:9' },
          {
            apiKey: 'test-key',
            generate: async () => {
              called = true;
              return { media: { url: 'data:image/png;base64,aaaa' } };
            },
          }
        ),
      /Choose a style from the list/
    );
    assert.equal(called, false);
  });

  it('does not call generate when the API key is missing', async () => {
    let called = false;
    await assert.rejects(
      () =>
        runGenerateImage(
          { prompt: 'a cat', style: 'none', aspectRatio: '9:16' },
          {
            apiKey: undefined,
            generate: async () => {
              called = true;
              return { media: { url: 'data:image/png;base64,aaaa' } };
            },
          }
        ),
      new RegExp(MISSING_API_KEY_MESSAGE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    );
    assert.equal(called, false);
  });
});
