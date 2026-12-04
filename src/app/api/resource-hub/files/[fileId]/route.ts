// SA-RESOURCE-HUB-FILE-DELIVERY-API
// Return a file only to the account that uploaded it.
import { NextRequest, NextResponse } from "next/server";
import { auth, storage } from "@/MainApp/server";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ fileId: string }> },
) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ ok: false, error: "Request origin is not allowed." }, { status: 403 });
  }

  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) {
    return NextResponse.json({ ok: false, error: "Sign in to open this file." }, { status: 401 });
  }

  try {
    const { fileId } = await context.params;
    const file = await storage.get("resource_hub", user.id, fileId);
    if (!file) {
      return NextResponse.json({ ok: false, error: "This file could not be found." }, { status: 404 });
    }

    const safeName = file.fileName.replace(/["\\\r\n]/g, "_");
    return new NextResponse(Buffer.from(file.bytes), {
      headers: {
        "Content-Type": file.mimeType,
        "Content-Length": String(file.sizeBytes),
        "Content-Disposition": `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The file could not be opened.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}