"use client";

export type ProcessedImage = {
  tiny: Blob;
  thumb: Blob;
  full: Blob;
  width: number;
  height: number;
  blur: string;
  dominant: string;
};

export function webpSupported(): boolean {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    return canvas.toDataURL("image/webp").startsWith("data:image/webp");
  } catch {
    return false;
  }
}

async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number }> {
  if ("createImageBitmap" in window) {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height };
    } catch {
      /* fall through to <img> */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Hindi mabasa ang larawan."));
      element.src = url;
    });
    return { source: image, width: image.naturalWidth, height: image.naturalHeight };
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}

function scaleTo(width: number, height: number, max: number) {
  if (width <= max && height <= max) {
    return { width: Math.max(1, width), height: Math.max(1, height) };
  }
  const ratio = Math.min(max / width, max / height);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

function draw(
  source: CanvasImageSource,
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Walang canvas support.");
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, width, height);
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Hindi ma-compress."))),
      "image/webp",
      quality,
    );
  });
}

function dominantColor(canvas: HTMLCanvasElement): string {
  const context = canvas.getContext("2d");
  if (!context) return "#1a1a1a";
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;
  for (let i = 0; i < data.length; i += 4) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
    count += 1;
  }
  if (!count) return "#1a1a1a";
  const hex = (value: number) =>
    Math.round(value / count)
      .toString(16)
      .padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/**
 * Builds the three WebP sizes in the browser before upload:
 * tiny (blur placeholder ~24px), thumb (~400px), full (~1600px).
 */
export async function processImage(file: File): Promise<ProcessedImage> {
  const { source, width, height } = await decode(file);

  const fullSize = scaleTo(width, height, 1600);
  const thumbSize = scaleTo(width, height, 400);
  const tinySize = scaleTo(width, height, 24);

  const tinyCanvas = draw(source, tinySize.width, tinySize.height);
  const blur = tinyCanvas.toDataURL("image/webp", 0.45);
  const dominant = dominantColor(tinyCanvas);

  const [thumb, full] = await Promise.all([
    toBlob(draw(source, thumbSize.width, thumbSize.height), 0.72),
    toBlob(draw(source, fullSize.width, fullSize.height), 0.8),
  ]);

  const tiny = await toBlob(tinyCanvas, 0.4);

  return {
    tiny,
    thumb,
    full,
    width: fullSize.width,
    height: fullSize.height,
    blur,
    dominant,
  };
}
