"use server";

// =============================================================================
// CATEGORY ACTIONS (Keep the library organized as it grows)
// =============================================================================
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";

async function requireAdmin() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) {
    throw new Error("Only a library admin can manage categories.");
  }
}

// Add a category only when its name is not already in use.
export async function createCategory(data: {
  name: string;
  description: string;
  color: string;
}) {
  await requireAdmin();
  const name = data.name.trim();
  if (name.length < 2) throw new Error("Enter a category name.");

  const categories = await db.getAll<{ id: string; name: string }>("categories");
  if (categories.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
    throw new Error("That category already exists.");
  }

  const result = await db.insert("categories", {
    name,
    description: data.description.trim(),
    color: data.color,
  });

  revalidatePath("/content_library");
  revalidatePath("/content_library/admin/categories");
  return result;
}

// Rename a category without changing the resources linked to its ID.
export async function updateCategory(
  id: string,
  data: { name: string; description: string; color: string },
) {
  await requireAdmin();
  if (!id) throw new Error("Choose a category first.");

  const name = data.name.trim();
  const categories = await db.getAll<{ id: string; name: string }>("categories");
  if (categories.some((item) =>
    item.id !== id && item.name.toLowerCase() === name.toLowerCase(),
  )) {
    throw new Error("That category name is already in use.");
  }

  await db.update("categories", id, {
    name,
    description: data.description.trim(),
    color: data.color,
  });

  revalidatePath("/content_library");
  revalidatePath("/content_library/admin/categories");
}

// Prevent deletion while resources still use the category.
export async function deleteCategory(id: string) {
  await requireAdmin();
  const [category, resources] = await Promise.all([
    db.getById<{ id: string }>("categories", id),
    db.getAll<{ id: string; categoryId?: string }>("content"),
  ]);

  if (!category) throw new Error("This category no longer exists.");
  if (resources.some((item) => item.categoryId === id)) {
    throw new Error("Move the resources in this category before deleting it.");
  }

  await db.remove("categories", id);
  revalidatePath("/content_library/admin/categories");
}
