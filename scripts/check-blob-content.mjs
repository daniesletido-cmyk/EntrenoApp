import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const envContent = fs.readFileSync(".env.local", "utf-8");
let token = "";
for (const line of envContent.split("\n")) {
  if (line.startsWith("BLOB_READ_WRITE_TOKEN=")) {
    token = line.split("=")[1].trim().replace(/^['"]|['"]$/g, "");
  }
}

async function check() {
  console.log("Fetching DB from Vercel Blob...");
  const res = await fetch("https://vdzsyfu0zs7gqj1p.private.blob.vercel-storage.com/entrenoapp/entrenoapp.db", {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
  });
  const buf = Buffer.from(await res.arrayBuffer());
  console.log("Fetched blob size:", buf.length);
  fs.writeFileSync("scratch_blob.db", buf);
  const db = new DatabaseSync("scratch_blob.db");
  const s = db.prepare("SELECT id, date, discipline, planned_code, duration_min, distance_km FROM sessions WHERE date = ?").get("2026-11-28");
  console.log("Session in Vercel Blob:", s);
  fs.unlinkSync("scratch_blob.db");
}

check().catch(console.error);
