import "server-only";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

// Neon's `neon env pull` writes AWS_* names locally. On Vercel those names are reserved by
// the platform runtime, so production uses NEON_STORAGE_* instead. Bucket is declared in neon.ts.
// Created lazily: the adapter validates config on construction, and `next build` imports this
// module while collecting route data, so a missing env var must not break the build.
let client: Files | undefined;

export function storage(): Files {
  if (client) return client;
  const env = process.env;
  client = new Files({
    adapter: neon({
      bucket: "uploads",
      endpoint: env.NEON_STORAGE_ENDPOINT ?? env.AWS_ENDPOINT_URL_S3,
      region: env.NEON_STORAGE_REGION ?? env.AWS_REGION,
      accessKeyId: env.NEON_STORAGE_ACCESS_KEY_ID ?? env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.NEON_STORAGE_SECRET_ACCESS_KEY ?? env.AWS_SECRET_ACCESS_KEY,
    }),
  });
  return client;
}
