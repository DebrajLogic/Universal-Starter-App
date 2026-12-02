"use server";

// =============================================================================
// CONTENT ACTION API (Expose safe resource changes to the editor feature)
// =============================================================================
import {
  createResource as createResourceAction,
  deleteResource as deleteResourceAction,
  updateResource as updateResourceAction,
} from "./content.actions";

// Keep each public action async so Next.js can expose it to client components.
export async function createResource(data: unknown) {
  return createResourceAction(data);
}

export async function updateResource(id: string, data: unknown) {
  return updateResourceAction(id, data);
}

export async function deleteResource(id: string) {
  return deleteResourceAction(id);
}
