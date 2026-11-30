export const MISSING_API_KEY_MESSAGE =
  'Image generation needs a Gemini API key. Copy .env.example to .env.local, set GEMINI_API_KEY, and restart the dev server.';

export const INVALID_API_KEY_MESSAGE =
  'The Gemini API key was rejected. Put a current Google AI Studio key in GEMINI_API_KEY and restart the dev server.';

export const QUOTA_MESSAGE =
  'The Gemini quota is used up for now. Wait a little, then try again.';

const DIRECT_MESSAGES = [
  'Choose a style from the list.',
  'Choose square, portrait, or widescreen.',
  'Prompt is required.',
];

export function toPublicImageError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const withoutFlowPrefix = raw.replace(/^Flow execution failed:\s*/i, '');
  const lower = withoutFlowPrefix.toLowerCase();

  if (withoutFlowPrefix.startsWith(MISSING_API_KEY_MESSAGE)) {
    return withoutFlowPrefix;
  }

  for (const message of DIRECT_MESSAGES) {
    if (withoutFlowPrefix.includes(message)) {
      return message;
    }
  }

  if (
    lower.includes('quota') ||
    lower.includes('resource_exhausted') ||
    lower.includes('resource exhausted') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    /\b429\b/.test(lower)
  ) {
    return QUOTA_MESSAGE;
  }

  if (
    lower.includes('api key not valid') ||
    lower.includes('api_key_invalid') ||
    lower.includes('unauthenticated') ||
    lower.includes('permission_denied') ||
    lower.includes('permission denied') ||
    /\b401\b/.test(lower) ||
    /\b403\b/.test(lower)
  ) {
    return INVALID_API_KEY_MESSAGE;
  }

  if (
    lower.includes('gemini_api_key') ||
    lower.includes('google_api_key') ||
    lower.includes('api key')
  ) {
    return MISSING_API_KEY_MESSAGE;
  }

  if (lower.includes('safety') || lower.includes('blocked') || lower.includes('prohibited')) {
    return 'That prompt was blocked by the model’s safety filters. Describe the scene a different way.';
  }

  if (
    lower.includes('not found') ||
    lower.includes('not available') ||
    lower.includes('shut down') ||
    lower.includes('deprecated')
  ) {
    return 'The image model is not available. Update the model id in src/ai/flows/generate-image.ts.';
  }

  if (lower.includes('no image') || lower.includes('no valid candidates')) {
    return 'The model did not return an image. Try a more specific prompt.';
  }

  return 'Image generation failed. Check the prompt and your API key, then try again.';
}
