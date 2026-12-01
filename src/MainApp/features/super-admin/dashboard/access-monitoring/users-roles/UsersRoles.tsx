import { ManagerView } from "../../ManagerView";

// =============================================================================
// SECTION: TABS (List the pages in Users and Roles)
// =============================================================================

export const USERS_ROLES_TABS = [
  { id: "users-list", label: "Users", value: "users" },
  { id: "users-roles", label: "Roles", value: "roles" },
  { id: "users-permissions", label: "Permissions", value: "permissions" },
];

// =============================================================================
// SECTION: SAMPLE CONTENT (Provide the details for each tab)
// =============================================================================

const CONTENT = {
  users: {
    title: "Platform users",
    description: "Sample user list summary.",
    stats: [
      {
        label: "Total users",
        value: "1,284",
        detail: "Sample total",
      },
      {
        label: "Admins",
        value: "8",
        detail: "Sample count",
      },
      {
        label: "New this week",
        value: "18",
        detail: "Sample count",
      },
    ],
    rows: [
      { label: "Alex Morgan", value: "Super Admin" },
      { label: "Jamie Lee", value: "Admin" },
      { label: "Taylor Smith", value: "Customer" },
    ],
  },
  roles: {
    title: "Platform roles",
    description: "Example role groups. No permissions are changed here.",
    stats: [
      {
        label: "Roles",
        value: "3",
        detail: "Sample role types",
      },
      {
        label: "Assigned users",
        value: "1,284",
        detail: "Sample total",
      },
    ],
    rows: [
      { label: "Super Admin", value: "1 user" },
      { label: "Admin", value: "7 users" },
      { label: "Customer", value: "1,276 users" },
    ],
  },
  permissions: {
    title: "Permissions",
    description: "Placeholder permission groups for future planning.",
    stats: [
      {
        label: "Permission groups",
        value: "5",
        detail: "Sample groups",
      },
      {
        label: "Custom rules",
        value: "12",
        detail: "Sample rules",
      },
    ],
    rows: [
      { label: "Platform settings", value: "Super Admin only" },
      { label: "Mini-app management", value: "Admin access" },
      { label: "Customer account", value: "User access" },
    ],
  },
};

type Props = { activeTab: string };

// =============================================================================
// SECTION: MAIN COMPONENT (Show the selected users and roles page)
// =============================================================================

/**
 * COMPONENT: SA-SUPER-ADMIN-USERS-ROLES-VIEW
 * Keep this label in sync with the component's purpose.
 */
export function UsersRoles({ activeTab }: Props) {
  // Use the users page when the requested tab is not in this list.
  const content =
    CONTENT[activeTab as keyof typeof CONTENT] ?? CONTENT.users;

  return <ManagerView {...content} />;
}
