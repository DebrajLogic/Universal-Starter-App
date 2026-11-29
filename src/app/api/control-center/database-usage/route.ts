import { NextResponse } from "next/server";
import { stat } from "node:fs/promises";
import path from "node:path";
import { localJsonAuth } from "@/MainApp/data/local-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await localJsonAuth.getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "super_admin")) {
    return NextResponse.json({ ok: false, error: "Admin access required." }, { status: 403 });
  }

  const usage: Record<string, { bytes: number | null; note: string }> = {
    "local-json": { bytes: null, note: "Could not read the database file size." },
    appwrite: { bytes: null, note: "Appwrite TablesDB does not report storage size through this adapter." },
    mongodb: { bytes: null, note: "Could not read MongoDB storage statistics." },
  };

  try {
    const filePath = path.join(process.cwd(), "src", "MainApp", "data", "local-db.json");
    const file = await stat(filePath);
    usage["local-json"] = { bytes: file.size, note: "Live local database file size." };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      usage["local-json"] = { bytes: 0, note: "The database file has not been created yet." };
    }
  }

  try {
    const { MongoClient } = await import("mongodb");
    const uri = process.env.MONGODB_URI;
    const dbName = process.env.MONGODB_DB_NAME;
    if (uri && dbName) {
      const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
      try {
        await client.connect();
        const stats = await client.db(dbName).stats();
        usage.mongodb = {
          bytes: typeof stats.storageSize === "number" ? stats.storageSize : null,
          note: "MongoDB reported storage size.",
        };
      } finally {
        await client.close();
      }
    } else {
      usage.mongodb.note = "MongoDB is not configured.";
    }
  } catch {
    usage.mongodb.note = "MongoDB storage statistics are unavailable.";
  }

  return NextResponse.json({ ok: true, usage }, { headers: { "Cache-Control": "no-store" } });
}
