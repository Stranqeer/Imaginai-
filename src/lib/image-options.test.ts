import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

import {
  STYLES,
  applyStyle,
  buildGenerateImageRequest,
  downloadFilename,
  generateImageInputSchema,
  promptSlug,
} from './image-options';

const require = createRequire(import.meta.url);

describe('style and aspect ratio request', () => {
  it('leaves a free prompt unchanged and still sends the square ratio', () => {
    const request = buildGenerateImageRequest({
      prompt: 'a red barn',
      style: 'none',
      aspectRatio: '1:1',
    });

    assert.equal(request.prompt, 'a red barn');
    assert.equal(request.model, 'googleai/gemini-nano-banana-2.1');
    assert.deepEqual(request.config, {
      responseModalities: ['TEXT', 'IMAGE'],
      imageConfig: { aspectRatio: '1:1' },
    });
  });

  it('appends the chosen style on the server and sends the selected ratio', () => {
    for (const style of STYLES) {
      const request = buildGenerateImageRequest({
        prompt: '  a lake at dawn  ',
        style: style.id,
        aspectRatio: '16:9',
      });

      if (style.instruction) {
        assert.equal(request.prompt, `a lake at dawn\n\nStyle: ${style.instruction}`);
      } else {
        assert.equal(request.prompt, 'a lake at dawn');
      }
      assert.deepEqual(request.config.imageConfig, { aspectRatio: '16:9' });
    }
  });

  it('accepts portrait and defaults when style or ratio are omitted', () => {
    const parsed = generateImageInputSchema.parse({
      prompt: 'a cat',
      aspectRatio: '9:16',
    });
    assert.equal(parsed.style, 'none');
    assert.equal(parsed.aspectRatio, '9:16');
    assert.equal(applyStyle(parsed.prompt, parsed.style), 'a cat');
  });

  it('rejects style and ratio values outside the list', () => {
    const badStyle = generateImageInputSchema.safeParse({
      prompt: 'a cat',
      style: 'cartoon',
      aspectRatio: '16:9',
    });
    assert.equal(badStyle.success, false);
    if (!badStyle.success) {
      assert.equal(badStyle.error.issues[0]?.message, 'Choose a style from the list.');
    }

    const badRatio = generateImageInputSchema.safeParse({
      prompt: 'a cat',
      style: 'photo',
      aspectRatio: '2:1',
    });
    assert.equal(badRatio.success, false);
    if (!badRatio.success) {
      assert.equal(badRatio.error.issues[0]?.message, 'Choose square, portrait, or widescreen.');
    }

    const empty = generateImageInputSchema.safeParse({
      prompt: '   ',
      style: 'none',
      aspectRatio: '1:1',
    });
    assert.equal(empty.success, false);
  });
});

describe('download filename', () => {
  it('uses a short prompt slug, a timestamp, and the real image type', () => {
    assert.equal(
      downloadFilename('A majestic lion wearing a crown', 'data:image/png;base64,aaaa', 1732982400000),
      'imaginai-a-majestic-lion-wearing-a-crown-1732982400000.png'
    );
    assert.equal(
      downloadFilename('evening street', 'data:image/jpeg;base64,aaaa', 10),
      'imaginai-evening-street-10.jpg'
    );
    assert.equal(promptSlug('Zürich café!!!'), 'zuerich-cafe');
    assert.equal(promptSlug('???'), 'image');
  });
});

describe('Genkit Google AI config', () => {
  it('keeps imageConfig.aspectRatio in the plugin schema used for generateContent', () => {
    const { GeminiConfigSchema } = require(
      resolve('node_modules/@genkit-ai/googleai/lib/gemini.js')
    ) as {
      GeminiConfigSchema: {
        parse: (value: unknown) => { imageConfig?: { aspectRatio?: string } };
      };
    };

    const parsed = GeminiConfigSchema.parse({
      responseModalities: ['TEXT', 'IMAGE'],
      imageConfig: { aspectRatio: '9:16' },
      apiKey: 'test-key',
    });

    assert.deepEqual(parsed.imageConfig, { aspectRatio: '9:16' });
  });
});
