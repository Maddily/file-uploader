import { StorageClient } from "@supabase/storage-js";

const STORAGE_URL = "https://wauddzzrsjyhdrefzavh.supabase.co/storage/v1";
const SERVICE_KEY = process.env.STORAGE_SECRET;

if (!SERVICE_KEY) {
  throw new Error("STORAGE_SECRET must be set");
}

const storageClient = new StorageClient(STORAGE_URL, {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
});

export default storageClient;
