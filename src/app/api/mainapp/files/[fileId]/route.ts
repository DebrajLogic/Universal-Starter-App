import { NextRequest, NextResponse } from "next/server";
import { auth, storage } from "@/MainApp/server";

type FileRouteContext = {
  params: Promise<{ fileId: string }>;
};

// ============================================================================
// MAINAPP FILE ACCESS ENDPOINT
// Only the owner who uploaded a file can retrieve or remove its original bytes.
// ============================================================================

function errorResponse(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function getOwnedFile(request: NextRequest, fileId: string) {
  const user = await auth.getCurrentUser();
  if (!user) return { ok: false as const, response: errorResponse("Sign in to access this file.", 401) };

  const scope = request.nextUrl.searchParams.get("scope");
  if (!scope) return { ok: false as const, response: errorResponse("A file scope is required.", 400) };

  try {
    const file = await storage.get(scope, user.id, fileId);
    if (!file) return { ok: false as const, response: errorResponse("File not found.", 404) };
    return { ok: true as const, file };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The file could not be opened.";
    return { ok: false as const, response: errorResponse(message, 403) };
  }
}

// Return the original bytes as a safe download.
export async function GET(request: NextRequest, context: FileRouteContext) {
  const { fileId } = await context.params;
  const result = await getOwnedFile(request, fileId);
  if (!result.ok) return result.response;

  const file = result.file;
  const safeName = encodeURIComponent(file.fileName);
  const previewableTypes = new Set([
    "application/pdf", "image/jpeg", "image/png", "image/gif",
    "image/webp", "image/avif", "text/plain",
  ]);
  const wantsPreview = request.nextUrl.searchParams.get("view") === "1";
  const canPreview = previewableTypes.has(file.mimeType);

  return new Response(Buffer.from(file.bytes), {
    headers: {
      "Content-Type": file.mimeType || "application/octet-stream",
      "Content-Length": String(file.sizeBytes),
      "Content-Disposition": (wantsPreview && canPreview ? "inline" : "attachment") + "; filename*=UTF-8''" + safeName,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}

// Remove the stored original after the app has removed its metadata record.
export async function DELETE(request: NextRequest, context: FileRouteContext) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return errorResponse("Request origin is not allowed.", 403);
  }

  const user = await auth.getCurrentUser();
  if (!user) return errorResponse("Sign in before deleting a file.", 401);

  const { fileId } = await context.params;
  const scope = request.nextUrl.searchParams.get("scope");
  if (!scope) return errorResponse("A file scope is required.", 400);

  try {
    await storage.delete(scope, user.id, fileId);
    return new Response(null, { status: 204 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The file could not be deleted.";
    return errorResponse(message, 403);
  }
}
