import "server-only";

import { MAINAPP_PROVIDERS } from "@/MainApp/config/providers";
import { localJsonStorage } from "./local-json-storage";
import type { StorageContract } from "./storage.contract";

// Keep provider selection here. Mini-apps only see this stable service.
function getActiveStorage(): StorageContract {
  if (MAINAPP_PROVIDERS.storage === "local-json") return localJsonStorage;
  throw new Error("The selected MainApp file storage provider is not available.");
}

const activeStorage = getActiveStorage();

export const storage: StorageContract = {
  put: (input) => activeStorage.put(input),
  getMetadata: (scope, ownerId, fileId) => activeStorage.getMetadata(scope, ownerId, fileId),
  get: (scope, ownerId, fileId) => activeStorage.get(scope, ownerId, fileId),
  delete: (scope, ownerId, fileId) => activeStorage.delete(scope, ownerId, fileId),
};

export { MAX_STORAGE_FILE_BYTES } from "./local-json-storage";

export type {
  StorageContract,
  StoredFileContent,
  StoredFileMetadata,
  StoreFileInput,
} from "./storage.contract";
