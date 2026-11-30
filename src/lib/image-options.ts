import { z } from 'zod';

/**
 * Style is not a model parameter. The server appends the matching instruction
 * to the prompt. "none" leaves the prompt unchanged.
 */
export const STYLES = [
  {
    id: 'none',
    label: 'Free',
    instruction: null,
  },
  {
    id: 'photo',
    label: 'Photo',
    instruction:
      'Render this as a photorealistic photograph with natural light, true-to-life color, and sharp detail.',
  },
  {
    id: 'watercolor',
    label: 'Watercolor',
    instruction:
      'Render this as a watercolor painting with soft washes, translucent layers, and visible paper texture.',
  },
  {
    id: 'anime',
    label: 'Anime',
    instruction:
      'Render this as an anime illustration with clean linework, expressive features, and vibrant cel shading.',
  },
  {
    id: '3d',
    label: '3D render',
    instruction:
      'Render this as a polished 3D render with modeled depth, studio lighting, and realistic materials.',
  },
  {
    id: 'oil',
    label: 'Oil paint',
    instruction:
      'Render this as an oil painting with visible brushstrokes, rich pigment, and a fine-art composition.',
  },
  {
    id: 'pixel',
    label: 'Pixel art',
    instruction:
      'Render this as pixel art with crisp pixels, a limited palette, and a retro game look.',
  },
] as const;

export const STYLE_IDS = STYLES.map((style) => style.id) as [
  (typeof STYLES)[number]['id'],
  ...(typeof STYLES)[number]['id'][],
];

export type StyleId = (typeof STYLES)[number]['id'];

/**
 * Ratios supported by gemini-nano-banana-2.1 via
 * generationConfig.imageConfig.aspectRatio.
 * https://ai.google.dev/api/generate-content#ImageConfig
 */
export const ASPECT_RATIOS = [
  { id: '1:1', label: 'Square', hint: '1:1' },
  { id: '9:16', label: 'Portrait', hint: '9:16' },
  { id: '16:9', label: 'Widescreen', hint: '16:9' },
] as const;

export const ASPECT_RATIO_IDS = ASPECT_RATIOS.map((ratio) => ratio.id) as [
  (typeof ASPECT_RATIOS)[number]['id'],
  ...(typeof ASPECT_RATIOS)[number]['id'][],
];

export type AspectRatioId = (typeof ASPECT_RATIOS)[number]['id'];

export const IMAGE_MODEL_ID = 'gemini-nano-banana-2.1';

const styleEnum = z.enum(STYLE_IDS, {
  errorMap: () => ({ message: 'Choose a style from the list.' }),
});

const aspectRatioEnum = z.enum(ASPECT_RATIO_IDS, {
  errorMap: () => ({ message: 'Choose square, portrait, or widescreen.' }),
});

export const generateImageInputSchema = z.object({
  prompt: z.string().trim().min(1, 'Prompt is required.'),
  style: styleEnum.optional().default('none'),
  aspectRatio: aspectRatioEnum.optional().default('1:1'),
});

export type GenerateImageInput = z.output<typeof generateImageInputSchema>;

export type ImageGenerationRequest = {
  model: `googleai/${typeof IMAGE_MODEL_ID}`;
  prompt: string;
  config: {
    responseModalities: ['TEXT', 'IMAGE'];
    imageConfig: {
      aspectRatio: AspectRatioId;
    };
  };
};

export function styleInstruction(style: StyleId): string | null {
  return STYLES.find((entry) => entry.id === style)?.instruction ?? null;
}

export function applyStyle(prompt: string, style: StyleId): string {
  const trimmed = prompt.trim();
  const instruction = styleInstruction(style);
  if (!instruction) {
    return trimmed;
  }
  return `${trimmed}\n\nStyle: ${instruction}`;
}

export function buildGenerateImageRequest(input: GenerateImageInput): ImageGenerationRequest {
  return {
    model: `googleai/${IMAGE_MODEL_ID}`,
    prompt: applyStyle(input.prompt, input.style),
    config: {
      responseModalities: ['TEXT', 'IMAGE'],
      imageConfig: {
        aspectRatio: input.aspectRatio,
      },
    },
  };
}

const MIME_EXTENSION: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export function mimeTypeFromDataUrl(dataUrl: string): string {
  const match = /^data:([^;,]+)/i.exec(dataUrl.trim());
  const mime = match?.[1]?.toLowerCase();
  if (mime && mime.startsWith('image/')) {
    return mime;
  }
  return 'image/png';
}

export function extensionForMime(mime: string): string {
  return MIME_EXTENSION[mime.toLowerCase()] ?? 'png';
}

export function promptSlug(prompt: string, maxLength = 40): string {
  const slug = prompt
    .trim()
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');

  return slug || 'image';
}

export function downloadFilename(prompt: string, dataUrl: string, timestamp: number): string {
  const extension = extensionForMime(mimeTypeFromDataUrl(dataUrl));
  return `imaginai-${promptSlug(prompt)}-${timestamp}.${extension}`;
}

export function aspectFrameClass(ratio: AspectRatioId): string {
  switch (ratio) {
    case '1:1':
      return 'aspect-square w-full';
    case '9:16':
      return 'aspect-[9/16] h-[min(70vh,640px)] w-auto max-w-full';
    case '16:9':
      return 'aspect-video w-full';
  }
}
