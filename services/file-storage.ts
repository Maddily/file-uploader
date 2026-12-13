import { randomUUID } from "node:crypto";
import storageClient from "../config/supabase.ts";
import { readFile } from "node:fs/promises";

const extensionByMimeType = new Map<string, string>([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
  ["application/pdf", "pdf"],
  ["text/plain", "txt"],
  ["text/csv", "csv"],
  ["application/json", "json"],
]);

function getExtensionFromMimeType(contentType: string): string {
  const extension = extensionByMimeType.get(contentType);
  if (!extension) {
    throw new Error(`Unsupported content type: ${contentType}`);
  }
  return extension;
}

export async function storeFile(
  localPath: string,
  contentType: string,
  userId: number,
) {
  const extension = getExtensionFromMimeType(contentType);
  const file = await readFile(localPath);

  const { data, error } = await storageClient
    .from("user-uploads")
    .upload(`${userId}/${randomUUID()}.${extension}`, file, { contentType });

  if (error) {
    throw error;
  }

  return data;
}

export async function deleteFile(objectKey: string) {
  const { data, error } = await storageClient
    .from("user-uploads")
    .remove([objectKey]);

  if (error) {
    throw error;
  }

  return data;
}
