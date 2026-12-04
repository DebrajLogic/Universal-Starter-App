// ============================================================================
// FILE STORAGE CONTRACT
// This gives every mini-app the same simple way to save and retrieve files.
// ============================================================================

export type StoreFileInput = {
  scope: string;
  ownerId: string;
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
};

export type StoredFileMetadata = {
  id: string;
  scope: string;
  ownerId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

export type StoredFileContent = StoredFileMetadata & {
  bytes: Uint8Array;
};

export interface StorageContract {
  put(input: StoreFileInput): Promise<StoredFileMetadata>;
  getMetadata(scope: string, ownerId: string, fileId: string): Promise<StoredFileMetadata | null>;
  get(
    scope: string,
    ownerId: string,
    fileId: string,
  ): Promise<StoredFileContent | null>;
  delete(scope: string, ownerId: string, fileId: string): Promise<void>;
}
