// ============================================================================
// MINI-APP REGISTRY
// Controls which mini-apps MainApp can load. Add new apps here first.
// The URL resolver and Control Center both read this registry.
// ============================================================================
export interface MiniAppConfig {
  enabled: boolean;
  name: string;
  description: string;
  tablePrefix: string;
  collections?: string[];
}

export const MINI_APP_SWITCHES: Record<string, MiniAppConfig> = {
  ecommerce: {
    enabled: true,
    name: "E-Commerce Store",
    description: "Modular storefront with prefixed ecom_* collections.",
    tablePrefix: "ecom_",
  },
  blog: {
    enabled: true,
    name: "Editorial Blog",
    description: "Clean publishing engine with prefixed blog_* collections.",
    tablePrefix: "blog_",
  },
  saas: {
    enabled: true,
    name: "SaaS Workspace",
    description: "Dashboard starter with prefixed saas_* collections.",
    tablePrefix: "saas_",
  },
  content_library: {
    enabled: true,
    name: "Content Library",
    description: "A curated resource hub with personal reading tools.",
    tablePrefix: "library_",
    collections: [
      "content",
      "bookmarks",
      "reviews",
      "categories",
      "collections",
      "notes",
    ],
  },
  "guitar-simulator": {
    enabled: true,
    name: "Guitar Studio",
    description: "Karplus–Strong electric guitar with tuning, pickup, palm mute, chord strums, and a MIDI sequencer.",
    tablePrefix: "guitar_simulator_",
    collections: [],
  },
  resource_hub: {
    enabled: true,
    name: "Resource Hub",
    description: "Private workspace for saving and organizing links, notes, and files.",
    tablePrefix: "resource_hub_",
    collections: [],
  },
  whiteboard: {
    enabled: true,
    name: "Universal & Next.js Whiteboards",
    description: "Two visual workspaces: a freeform canvas and a structured Next.js architecture canvas.",
    tablePrefix: "whiteboard_",
    collections: [],
  },
};
