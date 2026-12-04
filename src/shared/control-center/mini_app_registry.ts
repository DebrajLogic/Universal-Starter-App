import { MINI_APP_SWITCHES } from '@/mini-apps/mini_app_switches';

export type AppDataStore = { name: string; operations: string[]; purpose: string; };
export type AppFlowStage = { title: string; detail: string; kind: 'input'|'app'|'service'|'storage'|'output'; items: string[]; };
export type MiniAppDependency = {
  id: string;
  name: string;
  area: string;
  role: string;
  miniAppSends: string[];
  mainAppReturns: string[];
  changeImpact: string;
};
export type MiniAppOverview = {
  id: string;
  name: string;
  tagline: string;
  route: string;
  maturity: 'Working mini-app'|'Starter shell';
  summary: string;
  features: string[];
  routes: string[];
  inputs: { group: string; items: string[] }[];
  outputs: { group: string; items: string[] }[];
  stores: AppDataStore[];
  services: { name: string; role: string; direction: string; receives: string; returns: string }[];
  dependencies: MiniAppDependency[];
  flow: AppFlowStage[];
  notes: string[];
};

const OVERVIEWS: Record<string, Omit<MiniAppOverview,'id'|'name'|'route'|'maturity'>> = {
  ecommerce: {
    tagline: 'Storefront, customer accounts, orders, and store operations',
    summary: 'A working local commerce prototype. Shoppers browse products, manage a cart, and place demo orders. Admins manage the catalog, stock, reviews, and order status. Data access goes through the shared DB contract.',
    features: [
      'Public storefront with search, category filters, sorting, product pages, and multi-image galleries',
      'Cart, checkout, order placement, stock updates, and order history',
      'Customer dashboard, password change, account deletion, and sign-out through the auth facade',
      'Product create, edit, publish/hide, delete, stock controls, and bulk JSON import',
      'Custom categories and saved AI product prompts',
      'Verified-purchase reviews, moderation, notifications, and delivered-order analytics'
    ],
    routes: ['/ecommerce — storefront','/ecommerce/product/:slug — product details','/ecommerce/cart — cart','/ecommerce/checkout — demo checkout','/ecommerce/thank-you — order confirmation','/ecommerce/orders — customer order history','/ecommerce/dashboard — customer account','/ecommerce/dashboard/settings — account and theme settings','/ecommerce/dashboard/notifications — notifications','/ecommerce/admin — store administration'],
    inputs: [
      {group:'Visitor and shopper input',items:['URL route and product slug','Search text, category filter, and sort choice','Product selection and cart quantity changes','Checkout name, phone, street address, city, and postal code','Review rating and review text for a delivered purchase']},
      {group:'Signed-in account input',items:['Current user from the shared AuthContract','Current password and new password for password changes','Explicit sign-out and account deletion requests']},
      {group:'Admin input',items:['Product name, description, category, price, discount, stock, and image URLs','Publish/hide and stock changes','Bulk product JSON with product names, descriptions, categories, prices, discounts, stock, and image URLs','New category names and saved prompt name/body','Order status changes and review visibility changes']}
    ],
    outputs: [
      {group:'Shopper-facing output',items:['Filtered product cards and product detail views','Cart totals and checkout summary','Created order and updated inventory count','Order history and order progress','Review cards and verified-purchase status','Account notifications']},
      {group:'Admin-facing output',items:['Product catalog and stock state','Order and review management views','Delivered revenue, order count, units sold, average order value, best sellers, and category sales']},
      {group:'Persisted writes',items:['Product, cart, order, review, category, and AI prompt records','Order and account notifications through the shared notification service']}
    ],
    stores: [
      {name:'ecom_products',operations:['Read','Create','Update','Delete'],purpose:'Product details, images, prices, discounts, stock, and publish state.'},
      {name:'ecom_orders',operations:['Read','Create','Update','Delete'],purpose:'Customer orders, line items, delivery address, totals, and order status.'},
      {name:'ecom_carts',operations:['Read','Create','Update','Delete'],purpose:'Cart lines grouped by user ID.'},
      {name:'ecom_reviews',operations:['Read','Create','Update','Delete'],purpose:'Product ratings, review text, visibility, and purchase verification.'},
      {name:'ecom_categories',operations:['Read','Create'],purpose:'Custom product category names.'},
      {name:'ecom_ai_prompts',operations:['Read','Create','Update','Delete'],purpose:'Saved bulk-product prompt templates.'},
      {name:'usa_notifications',operations:['Read','Create','Update','Delete'],purpose:'Shared user notifications, read state, and order links.'}
    ],
    services: [
      {name:'AuthContract',role:'Public AUTH facade for identity, sign-in, sign-up, password changes, sign-out, and account deletion. Account deletion runs registered mini-app cleanup callbacks first.',direction:'App ⇄ shared auth adapter',receives:'Current-session lookup; current and new password; sign-out request; account-delete request.',returns:'AuthUser or null; password-change result; sign-out result; account-delete result.'},
      {name:'DbContract',role:'Public DB facade with stable CRUD methods; mini-apps never import a provider adapter.',direction:'App ⇄ active DB adapter',receives:'Collection name; record ID for read/update/delete; typed data payload for create/update.',returns:'Record arrays; one record or null; created/updated record; completion for delete.'},
      {name:'Notification service',role:'Creates, reads, marks, and removes user notifications.',direction:'App ⇄ shared notification store',receives:'User ID, title, message, optional product/order details and link; notification ID for read/delete.',returns:'User notification records sorted newest first; saved notification; updated read state; delete completion.'}
    ],
    dependencies: [
      {id:'auth',name:'Authentication system',area:'AUTH',role:'Provides identity and account actions to the mini-app.',miniAppSends:['auth.getCurrentUser()','auth.signUp(name, email, password)','auth.signIn(email, password)','auth.changePassword(currentPassword, newPassword)','auth.signOut() / auth.deleteAccount()','registerAccountCleanup(scope, callback)'],mainAppReturns:['AuthUser or null','Created or signed-in AuthUser','Password-change completion','Sign-out / account-delete completion'],changeImpact:'Changes to AuthContract, session shape, role rules, account-cleanup registration, or auth events can affect customer sessions, protected account screens, checkout identity, and admin access.'},
      {id:'database',name:'Database system',area:'DB',role:'Provides the storage adapter behind one stable CRUD contract.',miniAppSends:['db.getAll(collection)','db.getById(collection, id)','db.insert(collection, data)','db.update(collection, id, data)','db.remove(collection, id)'],mainAppReturns:['Record arrays','Record or null','Created / updated record','Delete completion'],changeImpact:'Changes to DbContract method names, record IDs, timestamps, or adapter behavior can affect every e-commerce query, action, product, cart, order, review, category, and prompt.'},
      {id:'notifications',name:'Notification service',area:'SHARED SERVICE',role:'Stores and delivers account notifications using the shared database.',miniAppSends:["notifications.getForUser(userId)","notifications.create(data)","notifications.markRead(id)","notifications.remove(id)","notifications.deleteForUser(userId)"],mainAppReturns:['User notifications sorted newest first','Saved notification record','Updated read state or delete completion'],changeImpact:'Changes to notification fields, collection rules, events, or function signatures can affect order alerts, the header bell, and the notifications page.'},
      {id:'themes',name:'Theme system',area:'THEMES',role:'Supplies active color tokens and light/dark mode to shared and mini-app UI.',miniAppSends:['useThemeMode().toggleMode()','useThemeMode().setTheme(name)'],mainAppReturns:['useThemeMode().mode and theme','Theme registry and custom theme actions'],changeImpact:'Changes to theme token names, provider hooks, or preference loading can affect colors, contrast, and layout across all e-commerce screens.'},
      {id:'shell',name:'Shared app shell',area:'LAYOUT',role:'Provides the common header, navigation slots, and page-level visual shell.',miniAppSends:['Render <Header brandName brandHref navItems />','Optional rightSlot / beforeNotifications content'],mainAppReturns:['Shared header and navigation UI','Notification bell when a user is signed in'],changeImpact:'Changes to Header props, route behavior, or shared layout structure can affect navigation and the notification entry point across mini-apps.'}
    ],
    flow: [
      {title:'People and screens',detail:'Shopper, signed-in customer, or store admin',kind:'input',items:['Route and page state','Search, filters, forms, clicks','Product, cart, order, review, and admin actions']},
      {title:'E-Commerce mini-app',detail:'EcommerceClient and its route-aware UI',kind:'app',items:['Validates form and page state','Applies shop and order rules','Calls app queries and actions']},
      {title:'Shared service contracts',detail:'Stable interfaces hide provider details',kind:'service',items:['DbContract for records','AuthContract for account actions','Notification service for user updates']},
      {title:'Active local adapters',detail:'Current configured providers in this branch',kind:'storage',items:['LocalStorage DB adapter','Local auth adapter','Browser-local notification records']},
      {title:'Results and records',detail:'Data returns to the app and the screen',kind:'output',items:['Products, carts, orders, reviews, and categories','Admin analytics and customer order views','Notifications and updated account state']}
    ],
    notes: [
      'The current database provider is browser LocalStorage. Records stay in this browser and are not shared between users or devices.',
      'Checkout is a demo flow. It does not charge cards, create shipments, or provide production-grade multi-user inventory control.',
      'The diagram lists the app’s current wired inputs, outputs, collections, and shared services. It does not claim that planned providers are active.'
    ]
  },
  blog: {
    tagline: 'Editorial publishing starter',
    summary: 'The Blog mini-app is currently a UI shell. It renders its header, navigation, route slug, and subscribe feedback. It does not yet read or write blog content.',
    features: ['Editorial header and navigation','Articles and Drafts route links','Subscribe button with an on-screen info message','Shared theme tokens and footer'],
    routes: ['/blog — blog shell','/blog/drafts — route placeholder','/blog/:slug — route placeholder'],
    inputs: [{group:'Current inputs',items:['URL path and optional route slug','Click on All Apps, Articles, or Drafts','Click on Subscribe']}],
    outputs: [{group:'Current outputs',items:['Blog shell and active route slug','Info toast after Subscribe is clicked']}],
    stores: [],
    services: [{name:'Toast service',role:'Shows the subscribe feedback message.',direction:'Blog UI → toast service',receives:'Static subscribe info message.',returns:'Visible info toast only; no subscription record or API response.'}],
    dependencies: [
      {id:'shell',name:'Shared app shell',area:'LAYOUT',role:'Provides the common header and shared page shell.',miniAppSends:['Brand name and destination','Navigation labels and routes'],mainAppReturns:['Rendered shared header','Common navigation structure'],changeImpact:'Changes to Header props or shared layout behavior can affect the blog navigation and page frame.'},
      {id:'themes',name:'Theme system',area:'THEMES',role:'Supplies the active theme palette and light/dark mode.',miniAppSends:['Theme preference interaction when shown'],mainAppReturns:['Theme tokens and current color mode'],changeImpact:'Changes to theme tokens or provider behavior can affect the blog colors, text contrast, and shared components.'},
      {id:'toast',name:'Toast service',area:'SHARED SERVICE',role:'Displays feedback after the Subscribe button is clicked.',miniAppSends:['Static subscribe info message'],mainAppReturns:['Visible info toast'],changeImpact:'Changes to the toast API or message shape can break the current Subscribe feedback.'}
    ],
    flow: [
      {title:'Visitor',detail:'Opens a blog route or clicks a button',kind:'input',items:['Path and route slug','Navigation click','Subscribe click']},
      {title:'Blog mini-app',detail:'Renders the current placeholder shell',kind:'app',items:['Header and links','Active route display','Subscribe click handler']},
      {title:'Toast service',detail:'Shows the subscribe feedback',kind:'service',items:['Info message only','No subscription request is sent']},
      {title:'Screen output',detail:'Visible page and feedback',kind:'output',items:['Editorial Blog Mini-App screen','Active sub-route label','Subscribe info toast']}
    ],
    notes: ['No blog database collections, content queries, post editor, subscription API, or authentication flow are wired into this mini-app yet.']
  },
  content_library: {
    tagline: 'Save, organize, and share useful resources',
    summary: 'Content Library is a working mini-app. Visitors browse published resources, signed-in users save bookmarks, and admins manage the library. All database reads and writes go through the MainApp runtime provider.',
    features: [
      'Public resource library with article, link, video, note, and file types',
      'Personal library with saved bookmarks',
      'Admin dashboard for creating, editing, publishing, and deleting resources',
      'Server-side authentication and access checks',
      'Database test area in My Library to verify Local JSON and Appwrite switching'
    ],
    routes: ['/content_library — public resource library','/content_library/my-library — personal bookmarks and database test area','/content_library/admin — library administration'],
    inputs: [
      {group:'Visitor input',items:['Open the public library route','Search and browse published resources','Open resource links']},
      {group:'Signed-in user input',items:['Sign in to save or remove bookmarks','Open My Library','Enter and save a database test message','Reload or delete personal database test records']},
      {group:'Admin input',items:['Create and edit resource title, description, type, URL, and tags','Publish or hide resources','Delete library resources']}
    ],
    outputs: [
      {group:'Reader-facing output',items:['Published resource cards and resource details','Personal bookmark list']},
      {group:'Admin-facing output',items:['Resource management dashboard','Publish state and saved resource records']},
      {group:'Persisted writes',items:['Content and bookmark records through MainApp DbContract','Private database test records in the active provider']}
    ],
    stores: [
      {name:'content',operations:['Read','Create','Update','Delete'],purpose:'Library resources and private database test messages. Test messages are filtered out of normal library views.'},
      {name:'bookmarks',operations:['Read','Create','Delete'],purpose:'Links a signed-in user to saved content records.'}
    ],
    services: [
      {name:'AuthContract',role:'Checks the current user and protects bookmark, admin, and database-test actions.',direction:'Mini-app ⇄ MainApp auth',receives:'Current-session lookup and role checks.',returns:'Current AuthUser or null and access decisions.'},
      {name:'DbContract',role:'Reads and writes content and bookmark records through the active runtime-selected provider.',direction:'Mini-app ⇄ MainApp database',receives:'Collection name, record ID, and typed create/update payloads.',returns:'Records, one record or null, and write/delete results.'},
      {name:'Provider settings',role:'Selects Local JSON or Appwrite for every MainApp database operation.',direction:'Mini-app → MainApp runtime settings',receives:'Current server-side database selection.',returns:'The selected provider used by the next database operation.'}
    ],
    dependencies: [
      {id:'auth',name:'Authentication system',area:'AUTH',role:'Provides signed-in identity and role checks.',miniAppSends:['auth.getCurrentUser()','auth.hasAccess(user.role, requiredRole)'],mainAppReturns:['AuthUser or null','Role access result'],changeImpact:'Changes to session handling or role rules can affect bookmarks, admin access, and private database tests.'},
      {id:'database',name:'Database system',area:'DB',role:'Routes stable collection operations to the active Local JSON or Appwrite adapter.',miniAppSends:['db.content.get() / create() / update() / delete()','db.bookmarks.get() / create() / delete()'],mainAppReturns:['Content and bookmark rows','Created, updated, or deleted records'],changeImpact:'Changes to DbContract or provider routing can affect resource management, bookmarks, and database-switch verification.'}
    ],
    flow: [
      {title:'Reader or admin',detail:'Opens a library route and submits actions',kind:'input',items:['Browse and save resources','Manage resources as an admin','Save a database test message']},
      {title:'Content Library',detail:'Validates requests and loads library data',kind:'app',items:['Public resource queries','Personal bookmark queries','Protected server actions']},
      {title:'MainApp contracts',detail:'Keeps provider details out of the mini-app',kind:'service',items:['AuthContract for identity and roles','DbContract for collection CRUD','Provider settings for active database']},
      {title:'Active database',detail:'MainApp selects one provider at runtime',kind:'storage',items:['Local JSON file database','Appwrite TablesDB']},
      {title:'Screen and stored records',detail:'Data returns to the correct library view',kind:'output',items:['Published resources and bookmarks','Admin resource dashboard','Saved test message and record ID']}
    ],
    notes: [
      'The database test messages are private to the signed-in user and are hidden from normal library resource lists.',
      'A test message is saved only in the provider that is active at the time of the write. Switch providers and reload to verify that each provider has separate records.',
      'Appwrite needs its existing content table configured with the Content Library columns used by the app.'
    ]
  },
  saas: {
    tagline: 'SaaS workspace starter',
    summary: 'The SaaS mini-app is currently a UI shell. It renders a dashboard placeholder, navigation, route slug, and a sync confirmation toast. It does not yet connect to workspace data or billing.',
    features: ['SaaS header and navigation','Overview and Billing route links','Sync Data button with success feedback','Shared theme tokens and footer'],
    routes: ['/saas — dashboard shell','/saas/billing — route placeholder','/saas/:slug — route placeholder'],
    inputs: [{group:'Current inputs',items:['URL path and optional route slug','Click on All Apps, Overview, or Billing','Click on Sync Data']}],
    outputs: [{group:'Current outputs',items:['SaaS dashboard shell and active route slug','Success toast after Sync Data is clicked']}],
    stores: [],
    services: [{name:'Toast service',role:'Shows the sync confirmation message.',direction:'SaaS UI → toast service',receives:'Static workspace-synced success message.',returns:'Visible success toast only; no workspace data or sync result.'}],
    dependencies: [
      {id:'shell',name:'Shared app shell',area:'LAYOUT',role:'Provides the common header and shared page shell.',miniAppSends:['Brand name and destination','Navigation labels and routes'],mainAppReturns:['Rendered shared header','Common navigation structure'],changeImpact:'Changes to Header props or shared layout behavior can affect the SaaS navigation and page frame.'},
      {id:'themes',name:'Theme system',area:'THEMES',role:'Supplies the active theme palette and light/dark mode.',miniAppSends:['Theme preference interaction when shown'],mainAppReturns:['Theme tokens and current color mode'],changeImpact:'Changes to theme tokens or provider behavior can affect the SaaS colors, text contrast, and shared components.'},
      {id:'toast',name:'Toast service',area:'SHARED SERVICE',role:'Displays feedback after the Sync Data button is clicked.',miniAppSends:['Static workspace-synced success message'],mainAppReturns:['Visible success toast'],changeImpact:'Changes to the toast API or message shape can break the current Sync Data feedback.'}
    ],
    flow: [
      {title:'Visitor',detail:'Opens a workspace route or clicks a button',kind:'input',items:['Path and route slug','Navigation click','Sync Data click']},
      {title:'SaaS mini-app',detail:'Renders the current placeholder shell',kind:'app',items:['Header and links','Active route display','Sync click handler']},
      {title:'Toast service',detail:'Shows a confirmation message',kind:'service',items:['Success toast only','No workspace sync request is sent']},
      {title:'Screen output',detail:'Visible page and feedback',kind:'output',items:['SaaS Dashboard Mini-App screen','Active sub-route label','Sync confirmation toast']}
    ],
    notes: ['No SaaS database collections, workspace queries, billing provider, subscription management, or sync API are wired into this mini-app yet.']
  },
  resource_hub: {
    tagline: "Keep every useful file, link, and note within reach",
    summary: "A private personal library for files, links, and notes. Organize items with tags and collections, search your own records, and move resources between Inbox, Library, and Trash.",
    features: [
      "Private Inbox for new files, links, and quick notes",
      "Library with search, tags, categories, and favorites",
      "Personal collections for related resources",
      "Trash with restore and permanent delete actions",
      "Original file storage through MainApp Local JSON storage",
      "Manual organization only; no AI processing or generated content"
    ],
    routes: [
      "/resource_hub — overview",
      "/resource_hub/inbox — new items",
      "/resource_hub/library — saved resources",
      "/resource_hub/collections — personal collections",
      "/resource_hub/notes — saved notes",
      "/resource_hub/favorites — favorite resources",
      "/resource_hub/trash — deleted items"
    ],
    inputs: [
      { group: "Capture", items: ["Upload files up to 20 MB","Save a web link","Write a quick note","Add a title, description, category, and tags"] },
      { group: "Organization", items: ["Move items between Inbox and Library","Create collections","Mark favorites","Search titles, descriptions, categories, and tags"] }
    ],
    outputs: [
      { group: "Personal library", items: ["Private resource cards","Inbox, Library, Notes, Favorites, and Trash views","Collection lists and item counts"] },
      { group: "Stored data", items: ["Resource and collection records in the active MainApp database","Original uploaded file bytes in MainApp Local JSON storage"] }
    ],
    stores: [
      { name: "resource_hub_resources", operations: ["Read","Create","Update","Delete"], purpose: "File, link, and note details, ownership, tags, categories, favorites, collection links, and status." },
      { name: "resource_hub_collections", operations: ["Read","Create","Delete"], purpose: "Private collection names and descriptions owned by the signed-in user." }
    ],
    services: [
      { name: "AuthContract", role: "Keeps records and files private to their signed-in owner.", direction: "Resource Hub ⇄ MainApp auth", receives: "Current session and account ID.", returns: "Signed-in user or no access." },
      { name: "DbContract", role: "Saves resource and collection details through the active MainApp database.", direction: "Resource Hub ⇄ MainApp database", receives: "Collection names, record IDs, and validated data.", returns: "Saved records and query results." },
      { name: "StorageContract", role: "Stores original file bytes without exposing the provider to Resource Hub.", direction: "Resource Hub ⇄ MainApp file storage", receives: "File name, MIME type, bytes, owner, and app scope.", returns: "Safe file ID, metadata, and original bytes." }
    ],
    dependencies: [
      { id: "auth", name: "MainApp authentication", area: "AUTH", role: "Checks the signed-in owner before private actions.", miniAppSends: ["Current user lookup","Owner-scoped record and file requests"], mainAppReturns: ["Current AuthUser or null","Access decision"], changeImpact: "Changes to session IDs or auth checks can affect private resource access." },
      { id: "database", name: "MainApp database", area: "DATABASE", role: "Stores resource metadata and collection records.", miniAppSends: ["resource_hub_resources CRUD","resource_hub_collections CRUD"], mainAppReturns: ["Resource and collection records"], changeImpact: "Changes to the database contract or provider routing can affect saved metadata." },
      { id: "storage", name: "MainApp file storage", area: "FILE STORAGE", role: "Stores original file bytes using the active storage adapter.", miniAppSends: ["Upload bytes with scope and owner","Retrieve or delete by safe file ID"], mainAppReturns: ["Stored file metadata","Original file bytes"], changeImpact: "Changes to StorageContract or file ownership rules can affect upload and download." }
    ],
    flow: [
      { title: "Signed-in user", detail: "Adds a file, link, or note and chooses how to organize it", kind: "input", items: ["Upload original file","Save a link or note","Add tags and category"] },
      { title: "Resource Hub", detail: "Checks the owner and validates the item", kind: "app", items: ["Resource actions","Search and filters","Collections and favorites"] },
      { title: "MainApp contracts", detail: "Keep provider details out of the mini-app", kind: "service", items: ["AuthContract","DbContract","StorageContract"] },
      { title: "Local JSON providers", detail: "Save data on the local server", kind: "storage", items: ["Resource and collection records","One JSON file per uploaded original"] },
      { title: "Personal library", detail: "Show each saved item in its selected view", kind: "output", items: ["Inbox and Library","Collections and Notes","Favorites and Trash"] }
    ],
    notes: [
      "Resource Hub is separate from Content Library. It does not read, update, or reuse Content Library records or components.",
      "Local JSON file storage is for local development and single-server use. Each upload is limited to 20 MB.",
      "Original files are preserved. Preview support depends on the browser; unsupported formats remain downloadable.",
      "The app does not use AI to inspect, summarize, tag, or answer questions about files."
    ]
  },
  whiteboard: {
    tagline: "Two canvases for open ideas and clear Next.js architecture",
    summary: "Whiteboard opens with two workspaces. Universal Whiteboard is a blank freeform canvas. Next.js Whiteboard starts with a root spine, section branches, and smaller spines for connected parts. Both boards save in browser localStorage.",
    features: [
      "Universal Whiteboard: blank canvas with notes, folders, pages, components, APIs, and database blocks",
      "Next.js Whiteboard: root spine with App Router, Views, Features, Engines, and Shared branches",
      "Connect blocks, edit their names and notes, and move them around the canvas",
      "Undo and redo board edits with local browser saving"
    ],
    routes: [
      "/whiteboard — choose a whiteboard",
      "/whiteboard/universal — freeform blank canvas",
      "/whiteboard/nextjs — structured Next.js architecture canvas"
    ],
    inputs: [{
      group: "Current inputs",
      items: [
        "Choose Universal Whiteboard or Next.js Whiteboard",
        "Add blocks from the canvas library",
        "Drag blocks and connect their handles",
        "Edit block names and notes in the inspector"
      ]
    }],
    outputs: [{
      group: "Current outputs",
      items: [
        "A freeform board or root-spine architecture map",
        "Saved board state in browser localStorage",
        "Undo and redo history during the current session"
      ]
    }],
    stores: [],
    services: [],
    dependencies: [],
    flow: [
      { title: "Whiteboard home", detail: "Choose the kind of canvas to open", kind: "input", items: ["Universal Whiteboard", "Next.js Whiteboard"] },
      { title: "Canvas workspace", detail: "Add, move, connect, and edit blocks", kind: "app", items: ["React Flow canvas", "Zustand board model", "Zundo undo and redo"] },
      { title: "Local storage", detail: "Keep each board in this browser", kind: "storage", items: ["Universal board snapshot", "Next.js board snapshot"] },
      { title: "Screen output", detail: "Return to the same board next time", kind: "output", items: ["Saved freeform canvas", "Saved root-spine architecture"] }
    ],
    notes: [
      "The Next.js canvas starts with a sample architecture backbone. Its blocks and connections are editable.",
      "Moving a block changes its canvas position only. It does not move a real project file.",
      "The local save is browser-specific. It does not sync between devices or users.",
      "Project scanning, code generation, architecture linting, and flow simulation remain later stages."
    ]
  }
};

export function getMiniAppOverview(id: string): MiniAppOverview | null {
  const config = MINI_APP_SWITCHES[id];
  const details = OVERVIEWS[id];
  if (!config || !details) return null;
  return {
    id,
    name: config.name,
    route: '/' + id,
    maturity: id === 'ecommerce' || id === 'content_library' || id === 'resource_hub' || id === 'whiteboard' ? 'Working mini-app' : 'Starter shell',
    ...details
  };
}

export function listMiniAppOverviews(): MiniAppOverview[] {
  return Object.keys(MINI_APP_SWITCHES).map(getMiniAppOverview).filter((item): item is MiniAppOverview => Boolean(item));
}
