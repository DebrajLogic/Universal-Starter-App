// SA-GATHER-EDITOR-IMAGE-UPLOAD-ENGINE
// Compress pasted and selected images before storage, keeping database rows small.
export type GatherUploadedImage = { id?: string; fileId: string; fileName: string };

async function prepareGatherImage(file: File): Promise<File> {
  // Keep vector artwork and animated GIFs intact; raster photos become compact WebP files.
  if (file.type === "image/svg+xml" || file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file);
  try {
    const maxEdge = 2048;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This image could not be prepared for upload.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => result ? resolve(result) : reject(new Error("This image could not be compressed.")),
        "image/webp",
        0.82,
      );
    });
    // Some browsers silently fall back to PNG when WebP encoding is unavailable.
    if (blob.type !== "image/webp") return file;
    const baseName = file.name.replace(/\.[^.]+$/, "") || "gather-image";
    return new File([blob], `${baseName}.webp`, { type: "image/webp", lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}

export async function uploadGatherImage(file: File): Promise<GatherUploadedImage> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  const preparedFile = await prepareGatherImage(file);
  const formData = new FormData();
  formData.append("file", preparedFile, preparedFile.name);
  formData.append("title", preparedFile.name);
  const response = await fetch("/api/resource-hub/upload", { method: "POST", body: formData });
  const result = await response.json() as { ok?: boolean; resource?: GatherUploadedImage; error?: string };
  if (!response.ok || !result.ok || !result.resource?.fileId) {
    throw new Error(result.error || "The image could not be saved.");
  }
  return result.resource;
}
