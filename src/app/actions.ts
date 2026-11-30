"use server";

import { generateImage } from "@/ai/flows/generate-image";
import type { GenerateImageOutput } from "@/ai/flows/generate-image";
import { generateImageInputSchema } from "@/lib/image-options";
import { toPublicImageError } from "@/lib/image-errors";

type GenerateImageActionInput = {
    prompt: string;
    style?: string;
    aspectRatio?: string;
};

interface ActionResult {
    imageUrl?: string;
    error?: string;
}

export async function generateImageAction(input: GenerateImageActionInput): Promise<ActionResult> {
    const parsed = generateImageInputSchema.safeParse(input);
    if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? 'Check the prompt and try again.' };
    }

    try {
        const output: GenerateImageOutput = await generateImage(parsed.data);

        if (!output.imageUrl) {
            return { error: 'The model did not return an image. Try a more specific prompt.' };
        }

        return { imageUrl: output.imageUrl };

    } catch (error) {
        const raw = error instanceof Error ? error.message : String(error);
        console.error('Error in generateImageAction:', raw.replace(/AIza[0-9A-Za-z_-]+/g, '[redacted]'));
        return { error: toPublicImageError(error) };
    }
}
