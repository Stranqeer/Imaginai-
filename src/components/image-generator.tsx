"use client";

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Download, Image as ImageIcon, Loader2, RefreshCw, Share2 } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { generateImageAction } from '@/app/actions';
import { cn } from '@/lib/utils';
import {
  ASPECT_RATIOS,
  ASPECT_RATIO_IDS,
  STYLE_IDS,
  STYLES,
  aspectFrameClass,
  downloadFilename,
  type AspectRatioId,
} from '@/lib/image-options';

const formSchema = z.object({
  prompt: z.string().min(1, { message: 'Prompt cannot be empty.' }),
  style: z.enum(STYLE_IDS),
  aspectRatio: z.enum(ASPECT_RATIO_IDS),
});

type FormValues = z.infer<typeof formSchema>;

function RatioMark({ ratio }: { ratio: AspectRatioId }) {
  const shape =
    ratio === '1:1' ? 'h-3.5 w-3.5' : ratio === '9:16' ? 'h-4 w-2.5' : 'h-2.5 w-4';
  return <span aria-hidden className={cn('inline-block shrink-0 rounded-[2px] border-2 border-current', shape)} />;
}

function isAbortError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';
}

export default function ImageGenerator() {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [savedPrompt, setSavedPrompt] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      prompt: '',
      style: 'none',
      aspectRatio: '1:1',
    },
  });

  const selectedRatio = form.watch('aspectRatio');

  useEffect(() => {
    setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  const handleGenerate = async (values: FormValues) => {
    setIsLoading(true);
    setImageUrl(null);
    setErrorMessage(null);
    try {
      const result = await generateImageAction({
        prompt: values.prompt.trim(),
        style: values.style,
        aspectRatio: values.aspectRatio,
      });
      if (result.error) {
        setErrorMessage(result.error);
        throw new Error(result.error);
      }
      setSavedPrompt(values.prompt.trim());
      setImageUrl(result.imageUrl || null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unknown error occurred.';
      toast({
        variant: 'destructive',
        title: 'Error generating image',
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    form.reset({ prompt: '', style: 'none', aspectRatio: '1:1' });
    setImageUrl(null);
    setSavedPrompt('');
    setErrorMessage(null);
  };

  const handleDownload = async () => {
    if (!imageUrl) return;
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const filename = downloadFilename(savedPrompt, imageUrl, Date.now());
      const objectUrl = URL.createObjectURL(blob);
      try {
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch {
      toast({
        variant: 'destructive',
        title: 'Error downloading image',
        description: 'Could not download the image. Please try again.',
      });
    }
  };

  const handleShare = async () => {
    if (!imageUrl || !navigator.share) return;
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const filename = downloadFilename(savedPrompt, imageUrl, Date.now());
      const file = new File([blob], filename, { type: blob.type || 'image/png' });
      const text = savedPrompt.slice(0, 200);
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'ImaginAI', text });
        return;
      }
      await navigator.share({ title: 'ImaginAI', text });
    } catch (error) {
      if (isAbortError(error)) return;
      toast({
        variant: 'destructive',
        title: 'Could not share the image',
        description: 'Try the download button instead.',
      });
    }
  };

  return (
    <div className="container mx-auto grid max-w-7xl grid-cols-1 gap-8 lg:grid-cols-2">
      <Card className="border-border/60 shadow-lg">
        <CardHeader>
          <CardTitle className="text-3xl font-bold tracking-tight text-primary">ImaginAI</CardTitle>
          <CardDescription className="text-base">
            Turn your ideas into stunning visuals. Describe what you want to see, and let our AI bring it to life.
          </CardDescription>
        </CardHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleGenerate)}>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="prompt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-lg">Your Prompt</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., A majestic lion wearing a crown, studio lighting, detailed"
                        className="min-h-[120px] resize-none text-base"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="style"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-lg">Style</FormLabel>
                    <FormControl>
                      <div role="group" aria-label="Style" className="flex flex-wrap gap-2">
                        {STYLES.map((style) => {
                          const selected = field.value === style.id;
                          return (
                            <Button
                              key={style.id}
                              type="button"
                              variant={selected ? 'default' : 'outline'}
                              size="sm"
                              aria-pressed={selected}
                              disabled={isLoading}
                              className="h-10 rounded-full px-3"
                              onClick={() => field.onChange(style.id)}
                            >
                              {style.label}
                            </Button>
                          );
                        })}
                      </div>
                    </FormControl>
                    <p className="text-sm text-muted-foreground">
                      {field.value === 'none'
                        ? 'Free leaves the look up to the model.'
                        : 'This look is added when the image is created.'}
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="aspectRatio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-lg">Aspect ratio</FormLabel>
                    <FormControl>
                      <div role="group" aria-label="Aspect ratio" className="flex flex-wrap gap-2">
                        {ASPECT_RATIOS.map((ratio) => {
                          const selected = field.value === ratio.id;
                          return (
                            <Button
                              key={ratio.id}
                              type="button"
                              variant={selected ? 'default' : 'outline'}
                              size="sm"
                              aria-pressed={selected}
                              disabled={isLoading}
                              className="h-auto min-h-11 rounded-full px-3 py-1.5"
                              onClick={() => field.onChange(ratio.id)}
                            >
                              <RatioMark ratio={ratio.id} />
                              <span className="flex flex-col items-start leading-tight">
                                <span>{ratio.label}</span>
                                <span className="text-[10px] font-normal opacity-80">{ratio.hint}</span>
                              </span>
                            </Button>
                          );
                        })}
                      </div>
                    </FormControl>
                    <p className="text-sm text-muted-foreground">
                      Square, portrait, or widescreen. The picture keeps that shape.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="flex flex-wrap justify-between gap-2">
              <Button type="button" variant="outline" onClick={handleClear} disabled={isLoading}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Clear
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Generate Image
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>

      <Card className="flex min-h-[320px] items-center justify-center border-border/60 p-4 shadow-lg sm:min-h-[480px]">
        <div className="flex h-full w-full items-center justify-center" aria-busy={isLoading}>
          {isLoading ? (
            <Skeleton className={cn('max-h-[70vh] rounded-lg', aspectFrameClass(selectedRatio))} />
          ) : imageUrl ? (
            <div className="relative inline-block max-w-full">
              {/* The data URI is the full image. A native img keeps its real pixel ratio. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={savedPrompt || 'Generated image'}
                className="mx-auto block h-auto max-h-[70vh] w-auto max-w-full rounded-lg"
              />
              <div className="absolute right-3 top-3 flex gap-2">
                {canShare ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="h-11 w-11 rounded-full bg-background/90 shadow-md backdrop-blur-sm"
                    onClick={handleShare}
                    aria-label="Share image"
                  >
                    <Share2 className="h-5 w-5" />
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="h-11 w-11 rounded-full bg-background/90 shadow-md backdrop-blur-sm"
                  onClick={handleDownload}
                  aria-label="Download image"
                >
                  <Download className="h-5 w-5" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex h-full w-full max-w-md flex-col items-center justify-center gap-4 px-2 text-center text-muted-foreground">
              <ImageIcon size={64} className="stroke-1" />
              {errorMessage ? (
                <Alert variant="destructive" className="w-full text-left">
                  <AlertTitle>Could not generate an image</AlertTitle>
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              ) : (
                <div>
                  <p className="text-lg font-medium">Your image will appear here</p>
                  <p className="text-sm">Start by entering a prompt and clicking &quot;Generate&quot;.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
