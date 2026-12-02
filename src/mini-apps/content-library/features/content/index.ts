// =============================================================================
// CONTENT FEATURE API (Give other features one clear doorway to resource data)
// =============================================================================
export {
  createResource,
  deleteResource,
  updateResource,
} from "./content.actions";

export type {
  LibraryResource,
  ResourceInput,
  ResourceType,
} from "./content.types";
