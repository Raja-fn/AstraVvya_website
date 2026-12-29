import { guard } from "./backend";
import { shrinkImage } from "./shrink-image";
import { supabase } from "./supabase/client";

/** Pandits' photos and videos can be this big (the bucket's limit). */
export const MAX_MEDIA_BYTES = 50 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};
export const PHOTO_TYPES = "image/jpeg,image/png,image/webp";
export const VIDEO_TYPES = "video/mp4,video/quicktime,video/webm";

export interface PickedMedia {
  file: Blob;
  isVideo: boolean;
}

/** Why a file can't be used, or null. */
export function mediaProblem(
  file: { type: string; size: number },
  video: boolean,
): "communityVideoError" | "msgGeneric" | "mediaTooBig" | null {
  if (!EXTENSIONS[file.type] || file.type.startsWith("video/") !== video) {
    return video ? "communityVideoError" : "msgGeneric";
  }
  return file.size > MAX_MEDIA_BYTES ? "mediaTooBig" : null;
}

/** Photos are made smaller, as in the app; videos go as they are. */
export async function prepareMedia(file: File, video: boolean): Promise<PickedMedia> {
  return { file: video ? file : await shrinkImage(file), isVideo: video };
}

/**
 * Uploads into the user's own folder and returns the public link. The name is
 * new each time, so a changed photo is never served from a cache.
 */
export function uploadPublic(
  bucket: "community-media" | "pandit-photos",
  userId: string,
  file: Blob,
): Promise<string> {
  const path = `${userId}/${Date.now()}.${EXTENSIONS[file.type]}`;
  return guard(async () => {
    const store = supabase().storage.from(bucket);
    const { error } = await store.upload(path, file, { contentType: file.type });
    if (error) throw error;
    return store.getPublicUrl(path).data.publicUrl;
    // Videos take a while on mobile data.
  }, 5 * 60_000);
}
