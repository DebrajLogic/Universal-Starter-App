'use client';

// ============================================================================
// E-COMMERCE APP CONTROLLER
// Coordinates screen state, user actions, and feature UI for the E-Commerce app.
// Route matching lives in ../../app.tsx. Data access lives in ../../data/.
// Reusable visual pieces live in ../../components/, grouped by feature.
// ============================================================================

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import '@/mini-apps/ecommerce/account_cleanup';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShoppingBag, UserRound, Package, Check, ShieldCheck, ChevronRight, LayoutDashboard, List, FilePlus2, UploadCloud, BarChart3, MessageSquare,
} from 'lucide-react';
import { getProducts, getOrders, getCart, getReviews } from '../../data/queries';
import { saveCart } from '../../data/actions';
import { readEcommerceCollection, readEcommercePrompts } from '../../data/server-actions';
import type { Product, Order, CartLine, Review } from '../../data/types';
import { money, discountPercent, salePrice } from '../../lib/formatters';
import { AuthSignOutButton, Header, Footer, useThemeMode, auth, notifications, notify, type AuthUser, type AppNotification } from '@/MainApp';
import { ProductArt } from '../../components/catalog/ProductArt';
import Storefront from '../../components/public/Storefront/Storefront';
import CartScreen from '../../components/public/Cart/CartScreen';
import CheckoutScreen from '../../components/public/Checkout/CheckoutScreen';
import ThankYouScreen from '../../components/public/ThankYou/ThankYouScreen';
import ProductDetailsScreen from '../../components/public/ProductDetails/ProductDetailsScreen';
import { useStorefrontCatalog } from '../../features/storefront/useStorefrontCatalog';
import { useStoreAnalytics } from '../../features/analytics/useStoreAnalytics';
import { useCheckout } from '../../features/checkout/useCheckout';
const AdminModuleSkeleton = () => <div aria-busy="true" className="mt-6 space-y-4"><div className="h-8 w-56 animate-pulse rounded-lg bg-color_2"/><div className="grid gap-4 sm:grid-cols-2"><div className="h-32 animate-pulse rounded-2xl bg-color_2"/><div className="h-32 animate-pulse rounded-2xl bg-color_2"/></div><div className="h-48 animate-pulse rounded-2xl bg-color_2"/></div>;
const AdminReviewsScreen = dynamic(() => import('../../components/admin/Reviews/AdminReviewsScreen'), { loading: AdminModuleSkeleton });
const AdminOrdersScreen = dynamic(() => import('../../components/admin/Orders/AdminOrdersScreen'), { loading: AdminModuleSkeleton });
const AdminAnalyticsScreen = dynamic(() => import('../../components/admin/Analytics/AdminAnalyticsScreen'), { loading: AdminModuleSkeleton });
const AdminProductsScreen = dynamic(() => import('../../components/admin/Products/AdminProductsScreen'), { loading: AdminModuleSkeleton });
import CustomerOrdersScreen from '../../components/user/Orders/CustomerOrdersScreen';
import CustomerDashboardScreen from '../../components/user/Dashboard/CustomerDashboardScreen';
import { useAdminProductActions } from '../../features/admin-products/useAdminProductActions';
import { useShoppingCart } from '../../features/cart/useShoppingCart';
import { useAdminOrderActions } from '../../features/admin-orders/useAdminOrderActions';
import { useProductReviews } from '../../features/reviews/useProductReviews';
import { useAdminProductManagement } from '../../features/admin-products/useAdminProductManagement';

// Keep resolved data in memory while Next.js changes the catch-all page URL.
// This prevents route changes from restarting loaders for data already fetched.
const ecommerceSessionCache = {
  user: undefined as AuthUser | null | undefined,
  authLoaded: false,
  products: [] as Product[],
  productsLoaded: false,
  orders: [] as Order[],
  ordersLoaded: false,
  reviews: [] as Review[],
  reviewsLoaded: false,
  cart: [] as CartLine[],
  cartOwnerId: null as string | null,
  cartLoaded: false,
};

// ============================================================================
// APP STATE
// One controller owns shared state. Route-specific UI is rendered below.
// Keep data reads/writes in ../data and reusable UI in ../components.
// ============================================================================

function EcommerceContent({ slug = [], routeKey }: { slug?: string[]; routeKey?: string }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(() => ecommerceSessionCache.user ?? null);
  const [products, setProducts] = useState<Product[]>(() => ecommerceSessionCache.products);
  const [orders, setOrders] = useState<Order[]>(() => ecommerceSessionCache.orders);
  const [reviews, setReviews] = useState<Review[]>(() => ecommerceSessionCache.reviews);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewBody, setReviewBody] = useState('');
  const [orderReviewProductId, setOrderReviewProductId] = useState<string | null>(null);
  const [cart, setCart] = useState<CartLine[]>(() => ecommerceSessionCache.cart);
  const [productsLoaded, setProductsLoaded] = useState(() => ecommerceSessionCache.productsLoaded);
  const [ordersLoaded, setOrdersLoaded] = useState(() => ecommerceSessionCache.ordersLoaded);
  const [reviewsLoaded, setReviewsLoaded] = useState(() => ecommerceSessionCache.reviewsLoaded);
  const [authChecked, setAuthChecked] = useState(false);
  const [authVerified, setAuthVerified] = useState(false);
  const [cartLoaded, setCartLoaded] = useState(() => ecommerceSessionCache.cartLoaded);
  const cartSaveQueue = useMemo(() => ({ current: Promise.resolve() as Promise<void> }), []);
  const [busy, setBusy] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({ name: '', description: '', category: 'Footwear', price: '1999', discount: '0', stock: '10', image: '', images: [''] });
  const [selectedProductImage, setSelectedProductImage] = useState(0);
  const [productEntryMode, setProductEntryMode] = useState<'manual' | 'json'>('manual');
  const [productJson, setProductJson] = useState('');
  const [jsonError, setJsonError] = useState('');
  const [adminTab, setAdminTab] = useState<'products' | 'orders' | 'reviews' | 'analytics'>('products');
  const [productView, setProductView] = useState<'add' | 'bulk' | 'listed'>('listed');
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [categoryBusy, setCategoryBusy] = useState(false);
  const [aiPromptCopied, setAiPromptCopied] = useState(false);
  const [promptDraft, setPromptDraft] = useState("You are a senior e-commerce catalog writer and conversion-focused copywriter.\n\nGenerate exactly one distinct product for EACH category in the locked category list shown separately below. Never add, rename, merge, or remove a category.\n\n### Product requirements\n\n- Create realistic, varied products with different materials, designs, colors, use cases, and price points.\n- Use realistic Indian INR prices.\n- Set stock to either 5 or 6 for every product.\n- Apply discounts to only 2 or 3 randomly selected products. The remaining products must have a discount_percent of 0.\n- Discount percentages must be between 5 and 30 for discounted products.\n- Set active to true for every product.\n- Set featured to true for exactly ONE randomly selected product.\n- Avoid duplicate or repetitive product ideas.\n\n### Product descriptions\n\nWrite each description using three copywriting principles from Maria Velso's *Write Copy That Sells*:\n\n1. **Emotional Resonance:** Connect the product to the customer's desires, feelings, and everyday experiences.\n2. **Redefinition:** Turn product features into meaningful benefits. Explain why those features matter.\n3. **Resistance:** Address likely buying objections and reduce hesitation through practical, believable benefits.\n\nWrite natural, persuasive descriptions of 60–100 words. Include relevant materials, features, fit or dimensions, use cases, and care instructions. Avoid generic marketing language, exaggerated claims, and repetitive writing.\n\n### Images (MANDATORY)\n\n- Every product MUST have 3–5 real, working image URLs.\n- Use only freely accessible images from Pexels, Pixabay, Openverse, or Wikimedia Commons.\n- Images must permit commercial use under their applicable licenses.\n- Prefer CC0 or public-domain images.\n- Verify image URLs and licensing before including them.\n- Use different images showing the same product from different angles or details.\n- The first image must be the main image.\n- Never invent URLs, use placeholders, or repeat image URLs.\n- If a product lacks enough suitable images, choose another product in the same category.\n\n### Output requirements\n\nUse this exact JSON structure:\n\n{\n\"products\": [\n{\n\"name\": \"Product name\",\n\"description\": \"Product description\",\n\"category\": \"[USE THE EXACT MATCHING CATEGORY FROM THE LOCKED LIST]\",\n\"price\": 2499,\n\"discount_percent\": 0,\n\"stock\": 5,\n\"images\": [],\n\"active\": true,\n\"featured\": false\n}\n]\n}\n\n### CRITICAL OUTPUT RULES\n\n- Return ONLY a JSON code block.\n- The code block must contain valid, raw JSON.\n- Make the JSON directly copy-pasteable into a .json file or JavaScript seed-data file.\n- No introductions, explanations, notes, or filler text outside the code block.\n- No comments, extra fields, or trailing commas.\n- Use correct JSON data types.\n- Validate that the JSON parses before returning it.");
  const [promptName, setPromptName] = useState('My product prompt');
  const [savedPrompts, setSavedPrompts] = useState<Array<{ id: string; name: string; body: string; created_at?: string }>>([]);
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const [promptBusy, setPromptBusy] = useState(false);
  const [promptEditId, setPromptEditId] = useState<string | null>(null);
  const [promptEditName, setPromptEditName] = useState('');
  const [promptEditBody, setPromptEditBody] = useState('');
  const [selectedAdminProductId, setSelectedAdminProductId] = useState<string | null>(null);
  const [previewAdminProductId, setPreviewAdminProductId] = useState<string | null>(null);
  const [previewAdminImageIndex, setPreviewAdminImageIndex] = useState(0);
  const [accountTab, setAccountTab] = useState<'overview' | 'orders' | 'notifications' | 'settings'>(slug[1] === 'notifications' ? 'notifications' : slug[1] === 'settings' ? 'settings' : slug[0] === 'orders' ? 'orders' : 'overview');
  const [accountNotifications, setAccountNotifications] = useState<AppNotification[]>([]);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [breadcrumbProductId, setBreadcrumbProductId] = useState<string | null>(null);
  const [breadcrumbContext, setBreadcrumbContext] = useState('');
  const [adminBreadcrumbSource, setAdminBreadcrumbSource] = useState('');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // ============================================================================
  // DERIVED APP DATA
  // Values below are calculated from state; they are not separate DB records.
  // ============================================================================
  const allProductCategories = [...new Set(['Footwear', 'Bags', 'Tech', 'Accessories', 'Clothing', 'Home', ...customCategories, ...products.map(product => product.category)])].filter(Boolean);

  const aiProductPrompt = promptDraft.trim() + '\n\n### LOCKED PRODUCT CATEGORIES — DO NOT EDIT\n\nGenerate exactly ' + allProductCategories.length + ' products, with exactly ONE product from each category below. Do not add, rename, merge, or remove categories.\n\n' + allProductCategories.map(category => '- ' + category).join('\n') + '\n\nEvery product category value in the JSON must exactly match one category above.';
  const page = routeKey || slug[0] || 'home';
  const productSlug = slug[1] || '';
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const isProtectedPage = ['checkout', 'dashboard', 'orders', 'thank-you', 'admin'].includes(page);
  const { mode, toggleMode } = useThemeMode();
  useEffect(() => {
    if (page === 'cart' || page === 'checkout') {
      const fromProduct = new URLSearchParams(window.location.search).get('fromProduct');
      setBreadcrumbProductId(fromProduct);
    } else if (page === 'product') setBreadcrumbProductId(productSlug);
    else setBreadcrumbProductId(null);
  }, [page, productSlug]);

  // ============================================================================
  // STARTUP AND DATA LIFECYCLE
  // Load the current account, app data, categories, prompts, and notifications.
  // ============================================================================
  useEffect(() => {
    let mounted = true;
    readEcommercePrompts().then(rows => { if (mounted) setSavedPrompts(rows.filter(row => typeof row.name === 'string' && typeof row.body === 'string').sort((a,b) => (b.created_at || '').localeCompare(a.created_at || ''))); }).catch(() => undefined);
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    readEcommerceCollection('ecom_categories').then(rows => { if (mounted) setCustomCategories((rows as Array<{ id: string; name: string }>).map(row => row.name).filter(Boolean)); }).catch(() => undefined);
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setBreadcrumbContext(params.get('from') || '');
    if (page === 'admin') setAdminBreadcrumbSource(params.get('from') || '');
    else setAdminBreadcrumbSource('');
  }, [page, slug[1]]);

  useEffect(() => {
    if (page === 'dashboard') setAccountTab(slug[1] === 'settings' ? 'settings' : slug[1] === 'notifications' ? 'notifications' : 'overview');
    else if (page === 'orders') setAccountTab('orders');
  }, [page, slug[1]]);

  const loadData = useCallback(async () => {
    const productRequest = getProducts()
      .then(foundProducts => {
        const validProducts = foundProducts.filter((product): product is Product =>
        Boolean(product && typeof product === 'object' && typeof product.id === 'string' &&
          typeof product.name === 'string' && typeof product.description === 'string' &&
          typeof product.category === 'string' && typeof product.price === 'number' &&
          typeof product.stock === 'number')
        );
        ecommerceSessionCache.products = validProducts;
        ecommerceSessionCache.productsLoaded = true;
        setProducts(validProducts);
      })
      .catch(error => {
        ecommerceSessionCache.products = [];
        ecommerceSessionCache.productsLoaded = true;
        setProducts([]);
        notify.error(error instanceof Error ? error.message : 'Could not load products.');
      })
      .finally(() => { ecommerceSessionCache.productsLoaded = true; setProductsLoaded(true); });

    const orderRequest = getOrders()
      .then(foundOrders => {
        const validOrders = foundOrders.filter((order): order is Order =>
        Boolean(order && typeof order === 'object' && typeof order.id === 'string')
        );
        ecommerceSessionCache.orders = validOrders;
        ecommerceSessionCache.ordersLoaded = true;
        setOrders(validOrders);
      })
      .catch(error => {
        ecommerceSessionCache.orders = [];
        ecommerceSessionCache.ordersLoaded = true;
        setOrders([]);
        notify.error(error instanceof Error ? error.message : 'Could not load orders.');
      })
      .finally(() => { ecommerceSessionCache.ordersLoaded = true; setOrdersLoaded(true); });

    const reviewRequest = getReviews()
      .then(foundReviews => {
        const validReviews = foundReviews.filter((review): review is Review =>
        Boolean(review && typeof review === 'object' && typeof review.id === 'string' &&
          typeof review.product_id === 'string' && Number.isInteger(review.rating) &&
          review.rating >= 1 && review.rating <= 5)
        );
        ecommerceSessionCache.reviews = validReviews;
        ecommerceSessionCache.reviewsLoaded = true;
        setReviews(validReviews);
      })
      .catch(error => {
        ecommerceSessionCache.reviews = [];
        ecommerceSessionCache.reviewsLoaded = true;
        setReviews([]);
        notify.error(error instanceof Error ? error.message : 'Could not load reviews.');
      })
      .finally(() => { ecommerceSessionCache.reviewsLoaded = true; setReviewsLoaded(true); });

    await Promise.all([productRequest, orderRequest, reviewRequest]);
  }, []);

  useEffect(() => {
    let mounted = true;
    auth.getCurrentUser().then(current => {
      if (!mounted) return;
      const ownerId = current?.id ?? 'guest';
      ecommerceSessionCache.user = current;
      ecommerceSessionCache.authLoaded = true;
      setUser(current);
      setAuthChecked(true);
      setAuthVerified(true);

      if (ecommerceSessionCache.cartLoaded && ecommerceSessionCache.cartOwnerId === ownerId) {
        setCart(ecommerceSessionCache.cart);
        setCartLoaded(true);
      } else {
        setCartLoaded(false);
        void getCart(ownerId)
          .then(foundCart => {
            if (!mounted) return;
            ecommerceSessionCache.cart = foundCart;
            ecommerceSessionCache.cartOwnerId = ownerId;
            ecommerceSessionCache.cartLoaded = true;
            setCart(foundCart);
          })
          .catch(() => {
            if (!mounted) return;
            ecommerceSessionCache.cart = [];
            ecommerceSessionCache.cartOwnerId = ownerId;
            ecommerceSessionCache.cartLoaded = true;
            setCart([]);
          })
          .finally(() => {
            if (mounted) setCartLoaded(true);
          });
      }
    }).catch(() => {
      if (mounted) {
        ecommerceSessionCache.user = null;
        ecommerceSessionCache.authLoaded = true;
        ecommerceSessionCache.cart = [];
        ecommerceSessionCache.cartOwnerId = 'guest';
        ecommerceSessionCache.cartLoaded = true;
        setUser(null);
        setCart([]);
        setCartLoaded(true);
        setAuthChecked(true);
        setAuthVerified(true);
      }
    });
    // The legacy admin workspace keeps a session cache for fast navigation.
    // Refresh its source collections whenever the admin route is opened so
    // orders, products, and reviews changed elsewhere do not stay stale.
    if (page === 'admin' || !ecommerceSessionCache.productsLoaded || !ecommerceSessionCache.ordersLoaded || !ecommerceSessionCache.reviewsLoaded) {
      void loadData();
    }
    return () => { mounted = false; };
  }, [loadData]);

  useEffect(() => {
    if (!cartLoaded || !authVerified) return;
    const ownerId = user?.id ?? 'guest';
    const snapshot = cart.map(line => ({ ...line }));
    ecommerceSessionCache.cart = snapshot;
    ecommerceSessionCache.cartOwnerId = ownerId;
    ecommerceSessionCache.cartLoaded = true;
    cartSaveQueue.current = cartSaveQueue.current
      .catch(() => undefined)
      .then(() => saveCart(ownerId, snapshot))
      .catch(error => notify.error(error instanceof Error ? error.message : 'Could not save your bag.'));
  }, [cart, cartLoaded, authVerified, user, cartSaveQueue]);

  useEffect(() => {
    if (productsLoaded) {
      ecommerceSessionCache.products = products;
      ecommerceSessionCache.productsLoaded = true;
    }
  }, [products, productsLoaded]);

  useEffect(() => {
    if (ordersLoaded) {
      ecommerceSessionCache.orders = orders;
      ecommerceSessionCache.ordersLoaded = true;
    }
  }, [orders, ordersLoaded]);

  useEffect(() => {
    if (reviewsLoaded) {
      ecommerceSessionCache.reviews = reviews;
      ecommerceSessionCache.reviewsLoaded = true;
    }
  }, [reviews, reviewsLoaded]);

  useEffect(() => {
    if (!user) return;
    const refresh = () => { void notifications.getForUser(user.id).then(setAccountNotifications).catch(() => undefined); };
    refresh();
    window.addEventListener('usa-notifications-change', refresh);
    return () => window.removeEventListener('usa-notifications-change', refresh);
  }, [user?.id]);

  useEffect(() => {
    if (!user || (page !== 'orders' && !(page === 'dashboard' && accountTab === 'orders'))) return;
    // Fetch only when the customer opens order history. No background polling.
    void getOrders().then(setOrders).catch(() => undefined);
  }, [user, page, accountTab]);

  useEffect(() => {
    const productId = page === 'product' ? productSlug : '';
    const own = user && productId ? reviews.find(review => review.product_id === productId && review.user_id === user.id) : undefined;
    setReviewRating(own?.rating ?? 5);
    setReviewBody(own?.body ?? '');
  }, [user?.id, page, productSlug, reviews]);

  useEffect(() => {
    if (user) {
      setCheckoutName(user.name);
    }
  }, [user]);

  useEffect(() => {
    if (!authChecked) return;
    if (isProtectedPage && authChecked && !user) router.replace('/login?next=' + encodeURIComponent('/ecommerce/' + page));
  }, [authChecked, isProtectedPage, page, user]);

  const { query, setQuery, category, setCategory, sort, setSort, activeProducts, bestSellers, purchasedProductIds, newArrivals, categories } = useStorefrontCatalog(products, orders, user?.id);

  const { cartDetails, subtotal, shipping, cartCount, addToCart, updateQuantity } = useShoppingCart({
    cart,
    products,
    setCart,
  });

  const {
    checkoutAddress,
    setCheckoutAddress,
    checkoutName,
    setCheckoutName,
    checkoutPhone,
    setCheckoutPhone,
    checkoutCity,
    setCheckoutCity,
    checkoutPostal,
    setCheckoutPostal,
    formError,
    placeOrder,
  } = useCheckout({
    user,
    cartDetails,
    subtotal,
    shipping,
    loadData,
    setCart,
    setBusy,
  });
  const { deliveredOrders, deliveredRevenue, deliveredUnits, averageOrderValue, categorySales } = useStoreAnalytics(orders, products);
  const { toggleProduct, deleteProduct, changeProductStock, setProductStock, startEdit } = useAdminProductActions({
    setProducts,
    setEditing,
    setProductView,
    setProductForm,
    setSelectedProductImage,
    loadData,
  });
  const { toggleReviewVisibility, changeOrderStatus, removeOrderRecord } = useAdminOrderActions({
    setOrders,
    setReviews,
  });
  const { saveProduct, createProductCategory, importProductsFromJson } = useAdminProductManagement({
    editing,
    productForm,
    newCategoryName,
    allProductCategories,
    customCategories,
    productJson,
    loadData,
    setBusy,
    setEditing,
    setProductForm,
    setCategoryBusy,
    setCustomCategories,
    setCategoryFilter,
    setNewCategoryName,
    setShowCreateCategory,
    setJsonError,
    setProductJson,
  });
  const { submitProductReview } = useProductReviews({
    user,
    orders,
    reviews,
    reviewRating,
    reviewBody,
    setReviews,
    setBusy,
  });

  // ============================================================================
  // CUSTOMER ACTIONS
  // Cart, checkout, and review actions used by the storefront screens.
  // ============================================================================
  // ============================================================================
  // ADMIN ACTIONS
  // Product, category, order, review, and stock changes live in this section.
  // ============================================================================
  const listedProducts = products.filter(product => categoryFilter === 'All' || product.category === categoryFilter);
  const currentRoutePath = page === 'product' ? '/ecommerce/product/' + productSlug
    : page === 'dashboard' ? '/ecommerce/dashboard' + (slug[1] ? '/' + slug[1] : '')
    : page === 'orders' ? '/ecommerce/orders'
    : page === 'cart' || page === 'checkout' ? '/ecommerce/' + page + (breadcrumbProductId ? '?fromProduct=' + encodeURIComponent(breadcrumbProductId) : '')
    : '/ecommerce';
  const inheritedBreadcrumbContext = page === 'product' ? currentRoutePath : breadcrumbContext;
  const adminSourcePath = inheritedBreadcrumbContext || currentRoutePath;
  const adminHref = '/ecommerce/admin?from=' + encodeURIComponent(adminSourcePath);
  const withBreadcrumbContext = (href: string) => inheritedBreadcrumbContext ? href + '?from=' + encodeURIComponent(inheritedBreadcrumbContext) : href;
  const breadcrumbTrail: Array<{ label: string; href?: string }> = [];
  const addContextCrumb = (source: string) => {
    const productMatch = source.match(/^\/ecommerce\/product\/([^/?#]+)/);
    if (productMatch) {
      const sourceProduct = products.find(item => item.id === productMatch[1]);
      breadcrumbTrail.push({ label: sourceProduct?.name || 'Product', href: '/ecommerce/product/' + productMatch[1] });
    } else if (source.startsWith('/ecommerce/orders')) {
      breadcrumbTrail.push({ label: 'My orders', href: '/ecommerce/orders' });
    } else if (source.startsWith('/ecommerce/dashboard')) {
      breadcrumbTrail.push({ label: 'My account', href: '/ecommerce/dashboard' });
      if (source.includes('/settings')) breadcrumbTrail.push({ label: 'Settings', href: '/ecommerce/dashboard/settings' });
      else if (source.includes('/notifications')) breadcrumbTrail.push({ label: 'Notifications', href: '/ecommerce/dashboard/notifications' });
    }
  };
  if (page !== 'home') {
    breadcrumbTrail.push({ label: 'Shop', href: '/ecommerce' });
    if (page === 'admin') {
      addContextCrumb(adminBreadcrumbSource);
      breadcrumbTrail.push({ label: 'Admin Dashboard' });
    } else if (page === 'dashboard') {
      addContextCrumb(breadcrumbContext);
      breadcrumbTrail.push({ label: 'My account', href: withBreadcrumbContext('/ecommerce/dashboard') });
      if (slug[1]) breadcrumbTrail.push({ label: slug[1] === 'settings' ? 'Settings' : slug[1] === 'notifications' ? 'Notifications' : slug[1] });
    } else if (page === 'orders') {
      addContextCrumb(breadcrumbContext);
      breadcrumbTrail.push({ label: 'My orders' });
    } else {
      const labels: Record<string, string> = {
        product: products.find(item => item.id === productSlug)?.name || 'Product',
        cart: 'Shopping bag',
        checkout: 'Checkout',
        'thank-you': 'Order confirmation',
      };
      if (page === 'cart' && breadcrumbProductId) {
        const previousProduct = products.find(item => item.id === breadcrumbProductId);
        if (previousProduct) breadcrumbTrail.push({ label: previousProduct.name, href: '/ecommerce/product/' + previousProduct.id });
      }
      if (page === 'checkout') {
        if (breadcrumbProductId) {
          const previousProduct = products.find(item => item.id === breadcrumbProductId);
          if (previousProduct) breadcrumbTrail.push({ label: previousProduct.name, href: '/ecommerce/product/' + previousProduct.id });
        }
        breadcrumbTrail.push({ label: 'Shopping bag', href: '/ecommerce/cart' });
      }
      breadcrumbTrail.push({ label: labels[page] || page });
    }
  }

  const cartAction = (
    <Link href={page === 'product' && productSlug ? '/ecommerce/cart?fromProduct=' + encodeURIComponent(productSlug) : '/ecommerce/cart'} className="relative rounded-full border border-color_3 p-2.5 text-color_4 hover:bg-color_3" aria-label="Shopping bag">
      <ShoppingBag size={18} />
      {cartCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-color_6 px-1 text-[10px] font-bold text-white">{cartCount}</span>}
    </Link>
  );
  const accountAction = (
    <div className="relative">
      <button type="button" onClick={() => setAccountMenuOpen(open => !open)} aria-expanded={accountMenuOpen} aria-label="Open account menu" className={'relative flex h-11 w-11 items-center justify-center rounded-full border-2 bg-color_2 text-color_4 transition hover:bg-color_3 sm:h-12 sm:w-12 ' + (isAdmin ? 'border-amber-400 ring-2 ring-amber-100' : 'border-color_3')}>
        <UserRound size={20}/>
        {isAdmin && <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-white ring-2 ring-white"><ShieldCheck size={10}/></span>}
      </button>
      {accountMenuOpen && <div className="absolute right-0 top-14 z-50 w-60 overflow-hidden rounded-xl border border-color_3 bg-color_2 py-2 shadow-xl">
        <div className="border-b border-color_3 px-4 py-3"><p className="text-sm font-semibold text-color_4">{user?.name || 'Your account'}</p><p className="mt-0.5 truncate text-xs text-color_5">{user?.email}</p>{isAdmin && <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800"><ShieldCheck size={11}/> Administrator</span>}</div>
        <Link onClick={() => setAccountMenuOpen(false)} href={withBreadcrumbContext('/ecommerce/dashboard')} className="block px-4 py-2.5 text-sm text-color_4 hover:bg-color_3">My account</Link>
        <Link onClick={() => setAccountMenuOpen(false)} href={withBreadcrumbContext('/ecommerce/orders')} className="block px-4 py-2.5 text-sm text-color_4 hover:bg-color_3">My orders</Link>
        <Link onClick={() => setAccountMenuOpen(false)} href={withBreadcrumbContext('/ecommerce/dashboard/settings')} className="block px-4 py-2.5 text-sm text-color_4 hover:bg-color_3">Settings</Link>
        {isAdmin && <Link onClick={() => setAccountMenuOpen(false)} href={adminHref} className="block px-4 py-2.5 text-sm text-color_4 hover:bg-color_3">Admin dashboard</Link>}
        <AuthSignOutButton onStart={() => setAccountMenuOpen(false)} onError={message => notify.error(message)} redirectTo="/login?next=%2Fecommerce" className="mt-1 flex w-full items-center gap-2 border-t border-color_3 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"/>
      </div>}
    </div>
  );

  if (page === 'admin' && authChecked && !isAdmin) return (
    <div className="min-h-screen bg-color_1 px-6 py-24 text-center"><ShieldCheck className="mx-auto mb-4" size={36}/><h1 className="text-2xl font-semibold">Admin access required</h1><p className="mt-2 text-color_5">This local account is not on the admin allowlist.</p><Link className="mt-6 inline-flex rounded-full bg-color_6 px-5 py-3 text-sm text-white" href="/ecommerce">Back to store</Link></div>
  );

  // ============================================================================
  // ROUTE VIEW
  // The route map chooses the screen key; this section renders its UI.
  // ============================================================================
  return (
    <div className="flex min-h-screen flex-col bg-color_1 text-color_4">
      <Header brandName="SHOPCRAFT" brandHref="/ecommerce" navItems={[{ label: 'Shop', href: '/ecommerce' }]} beforeNotifications={cartAction} rightSlot={accountAction} showThemeToggle showMainAppDashboard={isAdmin} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-8 lg:px-10">
        {isProtectedPage && !authChecked && page !== 'admin' ? (
          <section aria-busy="true" aria-label="Checking account" className="py-8">
            <div className="h-3 w-24 animate-pulse rounded bg-color_2" />
            <div className="mt-4 h-10 w-64 max-w-full animate-pulse rounded-lg bg-color_2" />
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {Array.from({ length: 3 }, (_, index) => <div key={index} className="h-28 animate-pulse rounded-2xl bg-color_2" />)}
            </div>
          </section>
        ) : <>
        {page !== 'home' && <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-color_5">{breadcrumbTrail.map((item, index) => <span key={item.label + index} className="inline-flex items-center gap-2">{index > 0 && <ChevronRight size={14} className="text-color_5"/>}{item.href ? <Link href={item.href} className="transition hover:text-color_4 hover:underline">{item.label}</Link> : <span aria-current="page" className="font-semibold text-color_4">{item.label}</span>}</span>)}</nav>}
        {page === 'home' && <Storefront
          newArrivals={newArrivals}
          bestSellers={bestSellers}
          reviews={reviews}
          query={query}
          setQuery={setQuery}
          sort={sort}
          setSort={setSort}
          categories={categories}
          category={category}
          setCategory={setCategory}
          activeProducts={activeProducts}
          purchasedProductIds={purchasedProductIds}
          addToCart={addToCart}
          productsLoading={!productsLoaded}
          ordersLoading={!ordersLoaded}
        />}

        {page === 'product' && (
          <ProductDetailsScreen
            productId={slug[1] || ''}
            products={products}
            productsLoading={!productsLoaded}
            reviewsLoading={!reviewsLoaded}
            user={user}
            orders={orders}
            reviews={reviews}
            cart={cart}
            selectedProductImage={selectedProductImage}
            setSelectedProductImage={setSelectedProductImage}
            reviewRating={reviewRating}
            setReviewRating={setReviewRating}
            reviewBody={reviewBody}
            setReviewBody={setReviewBody}
            busy={busy}
            addToCart={addToCart}
            updateQuantity={updateQuantity}
            submitProductReview={submitProductReview}
          />
        )}

        {page === 'cart' && (
          <CartScreen cartDetails={cartDetails} subtotal={subtotal} shipping={shipping} breadcrumbProductId={breadcrumbProductId} updateQuantity={updateQuantity} isLoading={!cartLoaded} />
        )}

        {page === 'checkout' && (
          <CheckoutScreen
            cartDetails={cartDetails}
            isLoading={!cartLoaded || !productsLoaded}
            subtotal={subtotal}
            shipping={shipping}
            busy={busy}
            formError={formError}
            checkoutName={checkoutName}
            setCheckoutName={setCheckoutName}
            checkoutPhone={checkoutPhone}
            setCheckoutPhone={setCheckoutPhone}
            checkoutAddress={checkoutAddress}
            setCheckoutAddress={setCheckoutAddress}
            checkoutCity={checkoutCity}
            setCheckoutCity={setCheckoutCity}
            checkoutPostal={checkoutPostal}
            setCheckoutPostal={setCheckoutPostal}
            onPlaceOrder={placeOrder}
          />
        )}

        {page === 'thank-you' && (
          <ThankYouScreen
            orders={orders}
            ordersLoading={!ordersLoaded}
            orderId={productSlug}
            userId={user?.id}
            withBreadcrumbContext={withBreadcrumbContext}
          />
        )}
        {(page === 'dashboard' || page === 'orders') && <CustomerDashboardScreen {...{ accountNotifications, accountTab, adminHref, busy, expandedOrderId, isAdmin, mode, orderReviewProductId, orders, page, products, ordersLoading: !ordersLoaded, reviewBody, reviewRating, reviews, router, setAccountTab, setExpandedOrderId, setOrderReviewProductId, setReviewBody, setReviewRating, submitProductReview, toggleMode, user, withBreadcrumbContext }} />}
        {page === 'admin' && <section className="py-8"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Store management</p><h1 className="mt-2 font-serif text-5xl">Admin dashboard</h1><p className="mt-2 text-sm text-color_5">Manage your catalog and orders.</p></div><span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800">Store administrator</span></div>{authChecked && <div className="mt-8 grid gap-4 sm:grid-cols-3"><div className="rounded-2xl bg-color_2 p-5"><Package className="text-color_5"/><p className="mt-4 text-3xl font-semibold">{products.length}</p><p className="text-xs text-color_5">Products</p></div><div className="rounded-2xl bg-color_2 p-5"><ShoppingBag className="text-color_5"/><p className="mt-4 text-3xl font-semibold">{orders.length}</p><p className="text-xs text-color_5">Orders</p></div><div className="rounded-2xl bg-color_2 p-5"><span className="text-xl font-semibold">₹</span><p className="mt-4 text-3xl font-semibold">{money(orders.filter(o => o.status === 'delivered').reduce((sum,o) => sum + o.total,0))}</p><p className="text-xs text-color_5">Total sales · delivered</p></div></div>}<div className="mt-8 grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)]"><aside className="h-fit rounded-2xl border border-color_3 bg-color_2 p-3 shadow-sm"><p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-color_5">Workspace</p><nav className="space-y-1"><button onClick={() => setAdminTab('products')} className={'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium ' + (adminTab === 'products' ? 'bg-color_3 text-color_4' : 'text-color_5 hover:bg-color_3')}><Package size={17}/> Products</button>{adminTab === 'products' && <div className="ml-5 space-y-1 border-l border-color_3 pl-3"><button onClick={() => {setProductView('add');setEditing(null);}} className={'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs ' + (productView === 'add' ? 'bg-color_3 font-semibold text-color_4' : 'text-color_5 hover:bg-color_3')}><FilePlus2 size={14}/> Add product</button><button onClick={() => {setProductView('bulk');setEditing(null);}} className={'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs ' + (productView === 'bulk' ? 'bg-color_3 font-semibold text-color_4' : 'text-color_5 hover:bg-color_3')}><UploadCloud size={14}/> Bulk add</button><button onClick={() => {setProductView('listed');setEditing(null);}} className={'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs ' + (productView === 'listed' ? 'bg-color_3 font-semibold text-color_4' : 'text-color_5 hover:bg-color_3')}><List size={14}/> Listed products <span className="ml-auto text-[10px] text-color_5">{products.length}</span></button></div>}<button onClick={() => setAdminTab('orders')} className={'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium ' + (adminTab === 'orders' ? 'bg-color_3 text-color_4' : 'text-color_5 hover:bg-color_3')}><ShoppingBag size={17}/> Orders</button><button onClick={() => setAdminTab('reviews')} className={'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium ' + (adminTab === 'reviews' ? 'bg-color_3 text-color_4' : 'text-color_5 hover:bg-color_3')}><MessageSquare size={17}/> Reviews</button><button onClick={() => setAdminTab('analytics')} className={'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium ' + (adminTab === 'analytics' ? 'bg-color_3 text-color_4' : 'text-color_5 hover:bg-color_3')}><BarChart3 size={17}/> Analytics</button></nav><div className="mt-4 border-t border-color_3 px-3 pt-3"><Link href={withBreadcrumbContext('/ecommerce/dashboard')} className="flex items-center gap-2 text-xs text-color_5 hover:text-color_4"><LayoutDashboard size={14}/> My account</Link></div></aside><div className="min-w-0">{!authChecked ? <div aria-busy="true" className="rounded-2xl border border-color_3 bg-color_2 p-5 text-sm text-color_5">Checking admin access…</div> : <>{adminTab === 'analytics' && (
          <AdminAnalyticsScreen
            orders={orders}
            bestSellers={bestSellers}
            deliveredRevenue={deliveredRevenue}
            deliveredOrders={deliveredOrders}
            deliveredUnits={deliveredUnits}
            averageOrderValue={averageOrderValue}
            categorySales={categorySales}
          />
        )}{adminTab === 'products' && <AdminProductsScreen {...{ aiProductPrompt, aiPromptCopied, allProductCategories, busy, categoryBusy, categoryFilter, createProductCategory, editing, importProductsFromJson, jsonError, listedProducts, newCategoryName, productForm, productJson, productView, products, productsLoading: !productsLoaded, promptBusy, promptDraft, promptEditBody, promptEditId, promptEditName, promptName, saveProduct, savedPrompts, selectedAdminProductId, selectedProductImage, selectedPromptId, setAiPromptCopied, setCategoryFilter, setEditing, setJsonError, setNewCategoryName, setPreviewAdminImageIndex, setPreviewAdminProductId, setProductForm, setProductJson, setProducts, setPromptBusy, setPromptDraft, setPromptEditBody, setPromptEditId, setPromptEditName, setPromptName, setSavedPrompts, setSelectedAdminProductId, setSelectedProductImage, setSelectedPromptId, setShowCreateCategory, showCreateCategory }} />}{adminTab === 'orders' && <AdminOrdersScreen orders={orders} loading={!ordersLoaded} onChangeStatus={changeOrderStatus} onDelete={removeOrderRecord} />}{adminTab === 'reviews' && <AdminReviewsScreen products={products} reviews={reviews} loading={!reviewsLoaded} onToggleVisibility={toggleReviewVisibility} />}</>}</div></div></section>}
        </>}
      </main>
      <section className="mt-12 border-t-2 border-color_3 bg-color_2 text-color_4"><div className="mx-auto grid max-w-7xl gap-8 px-6 py-12 sm:grid-cols-3"><div><p className="font-serif text-2xl">SHOPCRAFT</p><p className="mt-3 max-w-xs text-sm leading-6 text-color_5">Thoughtful things for everyday living. Built for the demo, ready to grow.</p></div><div><p className="text-xs font-bold uppercase tracking-widest">Explore</p><div className="mt-4 space-y-2 text-sm text-color_5"><Link className="block" href="/ecommerce">Shop all</Link><Link className="block" href={withBreadcrumbContext('/ecommerce/orders')}>Order history</Link><Link className="block" href={withBreadcrumbContext('/ecommerce/dashboard')}>My account</Link></div></div><div><p className="text-xs font-bold uppercase tracking-widest">Store information</p><p className="mt-4 text-sm leading-6 text-color_5">Checkout does not collect payment or create a real shipment.</p></div></div></section>
      {previewAdminProductId && (() => {
        const previewProduct = products.find(item => item.id === previewAdminProductId);
        if (!previewProduct) return null;
        const previewImages = previewProduct.images?.length ? previewProduct.images : previewProduct.image ? [previewProduct.image] : [];
        return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-3 sm:p-6" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setPreviewAdminProductId(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="admin-product-preview-title" className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-color_3 bg-color_1 text-color_4 shadow-2xl">
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-color_3 px-5 py-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-color_5">Customer view preview</p><h2 id="admin-product-preview-title" className="mt-1 text-lg font-semibold">{previewProduct.name}</h2></div><button type="button" onClick={() => setPreviewAdminProductId(null)} className="rounded-full border border-color_3 px-3 py-1.5 text-xs font-semibold hover:bg-color_2">Close</button></header>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5"><div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3"><div className="overflow-hidden rounded-2xl bg-color_2"><ProductArt product={previewProduct} large imageOverride={previewImages[previewAdminImageIndex]}/></div>
                {previewImages.length > 1 && <div className="grid grid-cols-5 gap-2">{previewImages.map((image,index) => <button type="button" key={image+index} onClick={() => setPreviewAdminImageIndex(index)} className={'aspect-square overflow-hidden rounded-lg border-2 ' + (previewAdminImageIndex === index ? 'border-color_6' : 'border-color_3')}><img src={image} alt={previewProduct.name + ' view ' + (index+1)} className="h-full w-full object-cover"/></button>)}</div>}
              </div>
              <div className="flex flex-col"><p className="text-xs font-bold uppercase tracking-[0.2em] text-color_5">{previewProduct.category}</p><h3 className="mt-2 font-serif text-3xl">{previewProduct.name}</h3>
                <p className="mt-4 text-2xl font-semibold">{money(salePrice(previewProduct))}{discountPercent(previewProduct) > 0 && <><del className="ml-2 text-sm font-normal text-color_5">{money(previewProduct.compare_at_price || previewProduct.price)}</del><span className="ml-2 rounded-full bg-amber-100 px-2 py-1 align-middle text-xs font-semibold text-amber-900">{discountPercent(previewProduct)}% OFF</span></>}</p>
                <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-color_5">{previewProduct.description || 'No product description has been added yet.'}</p>
                <div className="mt-5 flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-color_2 px-3 py-1.5">{previewProduct.stock > 0 ? previewProduct.stock + ' in stock' : 'Currently sold out'}</span><span className={'rounded-full px-3 py-1.5 ' + (previewProduct.active ? 'bg-emerald-100 text-emerald-800' : 'bg-color_2 text-color_5')}>{previewProduct.active ? 'Published' : 'Hidden from shop'}</span></div><div className="mt-6 flex max-w-sm items-center justify-center gap-2 rounded-full bg-color_6 px-6 py-3.5 text-sm font-semibold text-white"><ShoppingBag size={16}/> Add to bag</div><div className="mt-5 grid max-w-sm grid-cols-2 gap-3 border-t border-color_3 pt-4 text-xs text-color_5"><p>Free shipping<br/><b className="mt-1 inline-block text-color_4">Orders over ₹3,000</b></p><p>Easy support<br/><b className="mt-1 inline-block text-color_4">We’re here to help</b></p></div>
                <div className="mt-6 rounded-xl border border-color_3 bg-color_2 p-4"><p className="text-xs font-semibold">Customer-facing details</p><p className="mt-2 text-xs leading-5 text-color_5">This preview shows the images, price, discount, description, and stock message a shopper sees on the product page.</p></div>
              </div>
            </div></div>
            <footer className="flex shrink-0 justify-end gap-2 border-t border-color_3 px-5 py-3"><button type="button" onClick={() => { const item = previewProduct; setPreviewAdminProductId(null); startEdit(item); }} className="rounded-full border border-color_3 px-4 py-2 text-xs font-semibold hover:bg-color_2">Edit product</button><button type="button" onClick={() => setPreviewAdminProductId(null)} className="rounded-full bg-color_6 px-4 py-2 text-xs font-semibold text-white">Done</button></footer>
          </section>
        </div>;
      })()}
      <Footer appName="ShopCraft" />
    </div>
  );
}


export default function EcommerceClient({ slug = [], routeKey }: { slug?: string[]; routeKey?: string }) {
  return <EcommerceContent slug={slug} routeKey={routeKey} />;
}
