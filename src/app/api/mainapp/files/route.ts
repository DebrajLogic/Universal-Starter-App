import { NextRequest, NextResponse } from "next/server";
import { auth, storage, MAX_STORAGE_FILE_BYTES } from "@/MainApp/server";

// ============================================================================
// MAINAPP FILE UPLOAD ENDPOINT
// Keeps binary uploads out of mini-app code while MainApp owns storage rules.
// ============================================================================

const MAX_REQUEST_BYTES = MAX_STORAGE_FILE_BYTES + 128 * 1024;

function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return !origin || origin === request.nextUrl.origin;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

// Save one uploaded file under the signed-in user's account.
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return errorResponse("Request origin is not allowed.", 403);

  const user = await auth.getCurrentUser();
  if (!user) return errorResponse("Sign in before uploading a file.", 401);

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return errorResponse("Files must be 20 MB or smaller.", 413);
  }

  try {
    const formData = await request.formData();
    const scope = formData.get("scope");
    const file = formData.get("file");

    if (typeof scope !== "string" || !(file instanceof File)) {
      return errorResponse("Choose a file before uploading.", 400);
    }

    if (file.size > MAX_STORAGE_FILE_BYTES) {
      return errorResponse("Files must be 20 MB or smaller.", 413);
    }

    const saved = await storage.put({
      scope,
      ownerId: user.id,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      bytes: new Uint8Array(await file.arrayBuffer()),
    });

    return NextResponse.json({ ok: true, file: saved }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The file could not be saved.";
    return errorResponse(message, 400);
  }
}
