import {
  buildGenerateImageRequest,
  generateImageInputSchema,
  type ImageGenerationRequest,
} from '../lib/image-options';
import { MISSING_API_KEY_MESSAGE } from '../lib/image-errors';

export type ImageGenerateCall = ImageGenerationRequest & {
  config: ImageGenerationRequest['config'] & {
    apiKey: string;
  };
};

export type ImageGenerator = (request: ImageGenerateCall) => Promise<{
  media?: { url?: string } | null;
}>;

export async function runGenerateImage(
  input: unknown,
  options: {
    apiKey: string | undefined;
    generate: ImageGenerator;
  }
): Promise<{ imageUrl: string }> {
  const parsed = generateImageInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Check the prompt and try again.');
  }

  if (!options.apiKey) {
    throw new Error(MISSING_API_KEY_MESSAGE);
  }

  const request = buildGenerateImageRequest(parsed.data);
  const { media } = await options.generate({
    ...request,
    config: {
      ...request.config,
      apiKey: options.apiKey,
    },
  });

  if (!media?.url) {
    throw new Error('No image was generated.');
  }

  return { imageUrl: media.url };
}
