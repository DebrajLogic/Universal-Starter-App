// SA-RESOURCE-HUB-UNIVERSAL-FILE-UPLOAD
// Save images, audio, and files as private captures with one safe upload path.
import { NextRequest, NextResponse } from "next/server";
import { auth, db, storage, MAX_STORAGE_FILE_BYTES } from "@/MainApp/server";

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { ok: false, error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function getCaptureType(mimeType: string): "image" | "audio" | "file" {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("audio/")) return "audio";
  return "file";
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return errorResponse("Request origin is not allowed.", 403);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_STORAGE_FILE_BYTES + 128 * 1024) {
    return errorResponse("This file is larger than the storage limit.", 413);
  }

  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) {
    return errorResponse("Sign in before uploading a file.", 401);
  }

  let savedFile: Awaited<ReturnType<typeof storage.put>> | null = null;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return errorResponse("Choose a file first.", 400);
    if (!file.size) return errorResponse("This file is empty.", 400);
    if (file.size > MAX_STORAGE_FILE_BYTES) {
      return errorResponse("This file is larger than the storage limit.", 413);
    }

    const title = String(formData.get("title") || file.name).trim().slice(0, 160);
    const description = String(formData.get("description") || "").trim().slice(0, 1000);
    const content = String(formData.get("content") || "").slice(0, 100000);
    const tagsValue = String(formData.get("tags") || "[]");
    const requestedIds = String(formData.get("collectionIds") || "");
    const legacyId = String(formData.get("collectionId") || "none");
    let collectionIds: string[] = [];

    try {
      if (requestedIds) {
        const parsed: unknown = JSON.parse(requestedIds);
        if (!Array.isArray(parsed)) return errorResponse("Collections could not be read.", 400);
        collectionIds = [...new Set(parsed.filter(
          (item): item is string => typeof item === "string" && item.length > 0,
        ))].slice(0, 50);
      } else if (legacyId !== "none") {
        collectionIds = [legacyId];
      }
    } catch {
      return errorResponse("Collections could not be read.", 400);
    }

    let tags: string[] = [];
    try {
      const parsed: unknown = JSON.parse(tagsValue);
      if (Array.isArray(parsed)) {
        tags = parsed.filter((item): item is string => typeof item === "string")
          .map((item) => item.trim().slice(0, 32)).filter(Boolean).slice(0, 20);
      }
    } catch {
      return errorResponse("The tags could not be read.", 400);
    }

    if (!title) return errorResponse("Add a title for this capture.", 400);

    const collections = await Promise.all(collectionIds.map((id) =>
      db.getById<{ id: string; userId: string }>("resource_hub_collections", id)
    ));
    if (collections.some((item) => !item || item.userId !== user.id)) {
      return errorResponse("One of those collections is not available.", 400);
    }

    const mimeType = file.type || "application/octet-stream";
    savedFile = await storage.put({
      scope: "resource_hub",
      ownerId: user.id,
      fileName: file.name,
      mimeType,
      bytes: new Uint8Array(await file.arrayBuffer()),
    });

    const resource = await db.insert("resource_hub_resources", {
      userId: user.id,
      title,
      description,
      type: getCaptureType(mimeType),
      ...(content ? { content, originalContent: content } : {}),
      fileId: savedFile.id,
      fileName: savedFile.fileName,
      mimeType: savedFile.mimeType,
      sizeBytes: savedFile.sizeBytes,
      tags,
      collectionId: collectionIds[0] ?? null,
      collectionIds,
      isFavorite: false,
      status: "inbox",
      updated_at: new Date().toISOString(),
    });

    return NextResponse.json(
      { ok: true, resource },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (savedFile) {
      await storage.delete("resource_hub", user.id, savedFile.id).catch(() => undefined);
    }
    const message = error instanceof Error
      ? error.message
      : "The file could not be saved.";
    return errorResponse(message, 400);
  }
}
