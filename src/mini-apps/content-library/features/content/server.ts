import "server-only";

// =============================================================================
// CONTENT SERVER API (Keep database reads on the server side of the feature)
// =============================================================================
export {
  getAllResources,
  getPublishedResources,
  getResourceById,
  getResourceRevisions,
} from "./content.queries";
