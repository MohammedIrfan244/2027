import {
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_LABEL,
  STORAGE_BUCKET,
} from "./constants";
import { getSupabaseClient, isSupabaseConfigured } from "./supabase";
import { MediaType } from "@/types";

export function inferMediaType(mimeOrName: string): MediaType {
  const lower = mimeOrName.toLowerCase();
  if (
    lower.startsWith("image/") ||
    /\.(png|jpe?g|gif|webp|avif|svg)$/.test(lower)
  ) {
    return "image";
  }
  if (
    lower.startsWith("video/") ||
    /\.(mp4|mov|m4v|webm|ogv)$/.test(lower)
  ) {
    return "video";
  }
  if (
    lower.startsWith("audio/") ||
    /\.(mp3|wav|ogg|m4a|aac|webm)$/.test(lower)
  ) {
    return "audio";
  }
  return "file";
}

export function validateFileSize(file: File | Blob): string | null {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return `File is ${sizeMb} MB, which exceeds the ${MAX_FILE_SIZE_LABEL} free-tier limit.`;
  }
  return null;
}

export async function uploadMediaFile(
  file: File | Blob,
  explicitName?: string,
  explicitMediaType?: MediaType
): Promise<{ url: string; mediaType: MediaType }> {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
    );
  }

  const sizeError = validateFileSize(file);
  if (sizeError) {
    throw new Error(sizeError);
  }

  const rawName =
    explicitName || (file instanceof File ? file.name : "voice-note.webm");
  const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `uploads/${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${safeName}`;

  const supabase = getSupabaseClient();
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || undefined,
    });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  const mediaType =
    explicitMediaType || inferMediaType(file.type || rawName);

  return {
    url: data.publicUrl,
    mediaType,
  };
}
