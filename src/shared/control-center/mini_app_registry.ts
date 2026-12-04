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
    tagline: 'A private home for links, notes, and files',
    summary: 'Resource Hub is a working personal workspace. Signed-in users save links, notes, and files, sort new items in an Inbox, group resources into Collections, and restore or delete items from Trash. Resource metadata uses MainApp DbContract; file bytes use MainApp StorageContract.',
    features: [
      'Responsive workspace with Overview, Inbox, Library, Collections, Notes, Favorites, and Trash',
      'Capture links, notes, and files in one shadcn/ui editor',
      'Search titles, descriptions, URLs, note text, and tags in the loaded workspace snapshot',
      'Tag resources, assign collections, and mark favorites',
      'Move resources between Inbox, Library, and Trash; restore or permanently delete items',
      'Private server-side owner checks for every resource and collection action',
      'Account cleanup removes saved files, resource records, and collections'
    ],
    routes: [
      '/resource_hub — workspace overview',
      '/resource_hub/inbox — new resources waiting to be sorted',
      '/resource_hub/library — organized resources',
      '/resource_hub/collections — resource groups',
      '/resource_hub/notes — saved notes',
      '/resource_hub/favorites — starred resources',
      '/resource_hub/trash — restore or permanently delete resources'
    ],
    inputs: [
      {group:'Signed-in user input',items:['Current user from MainApp AuthContract','Resource title, description, type, URL or note text','File selection up to 20 MB','Tags and optional collection','Search text and favorite, move, restore, or delete actions']},
      {group:'Collection input',items:['Collection name and optional description','Rename or delete a collection']}
    ],
    outputs: [
      {group:'Workspace output',items:['Private resource cards and recent saves','Inbox, Library, Notes, Favorites, and Trash views','Collection cards and their saved resources','Search results from the current workspace snapshot']},
      {group:'Persisted writes',items:['Resource and collection records through MainApp DbContract','File bytes through MainApp StorageContract','Account cleanup for all owned records and files']}
    ],
    stores: [
      {name:'resource_hub_resources',operations:['Read','Create','Update','Delete'],purpose:'Private links, notes, file metadata, tags, collection links, favorites, and Inbox/Library/Trash status.'},
      {name:'resource_hub_collections',operations:['Read','Create','Update','Delete'],purpose:'Private collection names and descriptions owned by each signed-in user.'},
      {name:'Local JSON file storage · resource_hub scope',operations:['Upload','Read','Delete'],purpose:'Uploaded file bytes and safe metadata, stored separately from database resource records. Current limit: 20 MB per file.'}
    ],
    services: [
      {name:'AuthContract',role:'Provides the current account and protects every Resource Hub write with a signed-in user check.',direction:'App ⇄ MainApp auth',receives:'Current-session lookup and user role.',returns:'Current AuthUser or null; access decision.'},
      {name:'DbContract',role:'Reads and writes resource and collection records through MainApp’s active database provider.',direction:'App ⇄ MainApp database',receives:'Collection name, record ID, and typed create/update payloads.',returns:'Record arrays; one record or null; created/updated record; delete completion.'},
      {name:'StorageContract',role:'Stores original file bytes outside the resource database and checks file ownership on every read or delete.',direction:'App ⇄ MainApp file storage',receives:'File scope, owner ID, file name, MIME type, bytes, or file ID.',returns:'Stored file ID and metadata; private file content; delete completion.'}
    ],
    dependencies: [
      {id:'auth',name:'Authentication system',area:'AUTH',role:'Provides identity and account checks.',miniAppSends:['auth.getCurrentUser()','auth.hasAccess(user.role, "user")','registerAccountCleanup("resource-hub", callback)'],mainAppReturns:['AuthUser or null','Role access result','Account cleanup runs before account deletion'],changeImpact:'Changes to session shape, role rules, or account-cleanup registration can affect workspace access and private data removal.'},
      {id:'database',name:'Database system',area:'DB',role:'Routes resource and collection records through the configured MainApp database provider.',miniAppSends:['db.getAll("resource_hub_resources")','db.getAll("resource_hub_collections")','db.insert(collection, data)','db.update(collection, id, data)','db.remove(collection, id)'],mainAppReturns:['Workspace record snapshots','Created or updated resource and collection records','Delete completion'],changeImpact:'Changes to DbContract, schema validation, collection prefixes, or provider routing can affect all Resource Hub views and writes.'},
      {id:'storage',name:'File storage system',area:'STORAGE',role:'Stores file bytes through MainApp’s provider-independent storage contract.',miniAppSends:['storage.put({ scope: "resource_hub", ownerId, fileName, mimeType, bytes })','storage.get("resource_hub", ownerId, fileId)','storage.delete("resource_hub", ownerId, fileId)'],mainAppReturns:['File ID and metadata','File bytes for the owning account','Delete completion'],changeImpact:'Changes to file IDs, ownership checks, storage scope rules, or provider behavior can affect file upload, download, and account cleanup.'}
    ],
    flow: [
      {title:'Signed-in user',detail:'Saves a link, note, or file and organizes it',kind:'input',items:['Resource details, tags, and collection','Search, favorite, move, restore, or delete action']},
      {title:'Resource Hub',detail:'Loads one private snapshot and keeps interactions in client state',kind:'app',items:['Route-aware shadcn/ui views','Client-side search and filters','Owner-checked server actions']},
      {title:'MainApp contracts',detail:'Keeps identity, records, and file bytes behind stable interfaces',kind:'service',items:['AuthContract for account identity','DbContract for resource and collection records','StorageContract for uploaded file bytes']},
      {title:'Configured storage',detail:'Uses the active database provider and Local JSON file storage',kind:'storage',items:['resource_hub_resources and resource_hub_collections','Local JSON files under the resource_hub scope']},
      {title:'Workspace output',detail:'Returns private records to the right screen',kind:'output',items:['Updated Inbox, Library, Collections, Notes, and Favorites','Restored or deleted Trash items','Account cleanup removes owned files and records']}
    ],
    notes: [
      'Resource Hub reads resource and collection records once per workspace load. Search and view filters use that snapshot instead of querying the database for every keystroke.',
      'File bytes use Local JSON storage and are limited to 20 MB per file. This is suitable for local development and a single server, not multi-server production hosting.',
      'Resource Hub is independent from Content Library. It has its own collections, folder tree, shadcn/ui components, and account cleanup.',
      'The workspace requires a signed-in account. Each server action checks ownership before changing a resource or collection.'
    ]
  },
  "guitar-simulator": {
    tagline: "A playable electric guitar and MIDI editor in one studio",
    summary: "Guitar Studio uses Karplus–Strong string physics to create each note in real time. Players switch between Standard E, Drop D, Drop C, and Drop B, choose neck or bridge pickup, toggle palm mute, strum chord presets, and build a two-bar MIDI pattern below the fretboard.",
    features: [
      "Karplus–Strong string synthesis with a pluck transient and natural decay",
      "Standard E, Drop D, Drop C, and Drop B tuning presets",
      "Neck and bridge pickup positions with palm-mute control",
      "Six-string fretboard with pointer strumming and animated string vibration",
      "Open power chord, clean add9, and third-fret power chord presets",
      "MIDI piano roll with draggable notes, adjustable note length, and live pitch preview",
      "Tempo, master volume, play, stop, and clear controls"
    ],
    routes: ["/guitar-simulator — guitar fretboard and MIDI studio"],
    inputs: [{
      group: "Player controls",
      items: [
        "Choose Standard E, Drop D, Drop C, or Drop B tuning",
        "Switch between neck and bridge pickup",
        "Turn palm mute on or off",
        "Tap a fret or drag across strings to strum",
        "Play one of the three chord presets",
        "Add MIDI notes, drag them to new pitches or beats, and resize their right edge",
        "Set note length, tempo, and master volume"
      ]
    }],
    outputs: [{
      group: "Live sound and sequence",
      items: [
        "Karplus–Strong plucked-string audio",
        "Pickup-shaped and cabinet-filtered guitar tone",
        "Visible fretboard string vibration",
        "Two-bar MIDI pattern with live note feedback",
        "Sequenced playback through the same guitar engine"
      ]
    }],
    stores: [],
    services: [],
    dependencies: [],
    flow: [
      { title: "Player input", detail: "Picks strings, changes the guitar setup, or edits MIDI notes", kind: "input", items: ["Tuning and pickup controls", "Fretboard and chord presets", "MIDI piano roll"] },
      { title: "Guitar physics", detail: "Turns a pluck into a moving wave that fades like a string", kind: "app", items: ["Karplus–Strong waveguide", "Pickup response", "Palm-mute decay"] },
      { title: "MIDI sequencer", detail: "Schedules the same guitar voice from the note grid", kind: "service", items: ["Pitch and step state", "Resizable note lengths", "Tempo and playhead"] },
      { title: "Audio output", detail: "Plays the synthesized string through the browser audio device", kind: "output", items: ["Live fretboard notes", "Chord strums", "MIDI sequence"] }
    ],
    notes: [
      "The guitar sound is synthesized in the browser from a Karplus–Strong string model. It uses no prerecorded guitar samples.",
      "MIDI notes stay in page state. Reloading clears the pattern; saving and MIDI file export are later additions.",
      "Audio starts after the first user interaction because browsers require a gesture before sound can play."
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
    maturity: id === 'ecommerce' || id === 'content_library' || id === 'resource_hub' || id === 'whiteboard' || id === 'guitar-simulator' ? 'Working mini-app' : 'Starter shell',
    ...details
  };
}

export function listMiniAppOverviews(): MiniAppOverview[] {
  return Object.keys(MINI_APP_SWITCHES).map(getMiniAppOverview).filter((item): item is MiniAppOverview => Boolean(item));
}
