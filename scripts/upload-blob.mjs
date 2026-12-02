import fs from "node:fs";
import path from "node:path";
import { put } from "@vercel/blob";

// Load environment variables from .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const [key, ...vals] = trimmed.split("=");
    if (key && vals.length > 0) {
      process.env[key.trim()] = vals.join("=").trim().replace(/^["']|["']$/g, "");
    }
  }
}

async function uploadToBlob() {
  const dbPath = path.resolve(process.cwd(), "seed", "entrenoapp.db");
  console.log("Uploading", dbPath, "to Vercel Blob...");
  const buf = fs.readFileSync(dbPath);
  console.log("Buffer size:", buf.length, "bytes");

  const res = await put("entrenoapp/entrenoapp.db", buf, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
  });

  console.log("Upload successful:", res);
}

uploadToBlob().catch((err) => {
  console.error("Upload failed:", err);
  process.exit(1);
});
