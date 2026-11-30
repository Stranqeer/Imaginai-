// This file holds the Genkit flow for generating images from a prompt.
// It exports the generateImage function, the GenerateImageInput type, and the GenerateImageOutput type.

'use server';

import { ai } from '@/ai/genkit';
import { runGenerateImage } from '@/ai/run-generate-image';
import { generateImageInputSchema, type GenerateImageInput } from '@/lib/image-options';
import { z } from 'genkit';

export type { GenerateImageInput } from '@/lib/image-options';

const GenerateImageOutputSchema = z.object({
  imageUrl: z.string().describe('The generated image as a data URI.'),
});
export type GenerateImageOutput = z.infer<typeof GenerateImageOutputSchema>;

export async function generateImage(input: GenerateImageInput): Promise<GenerateImageOutput> {
  return generateImageFlow(input);
}

/**
 * Model id confirmed on https://ai.google.dev/gemini-api/docs/image-generation
 *
 * Aspect ratio is generationConfig.imageConfig.aspectRatio, documented at
 * https://ai.google.dev/api/generate-content#ImageConfig
 * Supported values include "1:1", "9:16", and "16:9".
 *
 * @genkit-ai/googleai copies config keys other than apiKey into the
 * generateContent generationConfig, and @google/generative-ai sends that
 * object as JSON. The image guide's Interactions API uses
 * response_format.aspect_ratio; this plugin calls generateContent, so
 * imageConfig.aspectRatio is the supported config here.
 */
function readGeminiApiKey(): string | undefined {
  const value =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY;
  const trimmed = value?.trim();
  if (!trimmed || trimmed === 'your_gemini_api_key') {
    return undefined;
  }
  return trimmed;
}

const generateImageFlow = ai.defineFlow(
  {
    name: 'generateImageFlow',
    inputSchema: generateImageInputSchema,
    outputSchema: GenerateImageOutputSchema,
  },
  async (input) => {
    return runGenerateImage(input, {
      apiKey: readGeminiApiKey(),
      generate: (request) =>
        ai.generate({
          model: request.model,
          prompt: request.prompt,
          config: {
            responseModalities: request.config.responseModalities,
            imageConfig: request.config.imageConfig,
            apiKey: request.config.apiKey,
          },
        }),
    });
  }
);
