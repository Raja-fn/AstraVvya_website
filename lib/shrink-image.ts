"use client";

import { IMAGE_TYPES } from "./consultations";

const MAX_WIDTH = 1600;

/**
 * Makes a photo at most 1600px wide, as the app does. Drawing it again also
 * drops hidden details such as where it was taken. A picture this browser
 * can't open is sent as it is, if the server takes its type.
 */
export async function shrinkImage(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_WIDTH / bitmap.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const draw = canvas.getContext("2d")!;
    // JPEG has no transparency; without this it would turn black.
    draw.fillStyle = "#fff";
    draw.fillRect(0, 0, canvas.width, canvas.height);
    draw.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, "image/jpeg", 0.8),
    );
    if (blob) return blob;
  } catch {
    // Not a picture this browser can open.
  }
  const type = file.type || (/\.heic$/i.test(file.name) ? "image/heic" : "");
  return IMAGE_TYPES[type] ? file.slice(0, file.size, type) : file;
}
