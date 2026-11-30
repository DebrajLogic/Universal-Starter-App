'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, Check, Trash2, Package, Sun, Moon, Home, ChevronDown, LayoutDashboard, Store, UserRound } from 'lucide-react';
import { useThemeMode } from '@/shared/themes/ThemeProvider';
import { cn } from '@/shared/utils/helpers';
import { auth } from '@/AUTH';
import { notifications as notificationService, type AppNotification } from '@/shared/notifications';

export interface NavItem {
  label: string;
  href: string;
}

interface HeaderProps {
  brandName?: string;
  brandHref?: string;
  navItems?: NavItem[];
  className?: string;
  beforeNotifications?: React.ReactNode;
  rightSlot?: React.ReactNode;
  showThemeToggle?: boolean;
  /** Optional role override for shells that already resolved the current user. */
  showMainAppDashboard?: boolean;
}

/**
 * COMPONENT INSPECTOR: Keep data-inspector-name descriptive and specific.
 * Do not rename this React function to change the Inspector label.
 */
export function Header({
  brandName = 'UniversalStarterApp',
  brandHref = '/',
  navItems = [],
  className,
  beforeNotifications,
  rightSlot,
  showThemeToggle = true,
  showMainAppDashboard,
}: HeaderProps) {
  const { mode, toggleMode } = useThemeMode();
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [dashboardRole, setDashboardRole] = useState<'user' | 'admin' | 'super_admin' | null>(null);
  const [dashboardMenuOpen, setDashboardMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const unreadCount = notifications.filter(item => !item.read_at).length;

  useEffect(() => {
    let lastY = window.scrollY;
    const handleScroll = () => {
      const currentY = window.scrollY;
      if (currentY <= 12 || currentY < lastY - 4 || notificationsOpen) setHeaderVisible(true);
      else if (currentY > lastY + 4) setHeaderVisible(false);
      lastY = currentY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [notificationsOpen]);

  const refreshNotifications = useCallback(async (id: string) => {
    try { setNotifications(await notificationService.getForUser(id)); }
    catch { setNotifications([]); }
  }, []);

  useEffect(() => {
    let active = true;
    auth.getCurrentUser().then(user => {
      if (!active) return;
      setUserId(user?.id ?? null);
      setIsAdmin((user?.role === 'admin' || user?.role === 'super_admin'));
      setDashboardRole(user?.role ?? null);
      if (user) void refreshNotifications(user.id);
    }).catch(() => { if (active) { setUserId(null); setIsAdmin(false); setDashboardRole(null); } });
    const refresh = () => { void auth.getCurrentUser().then(current => { setUserId(current?.id ?? null); setIsAdmin((current?.role === 'admin' || current?.role === 'super_admin')); setDashboardRole(current?.role ?? null); if (current) void refreshNotifications(current.id); }).catch(() => { setUserId(null); setIsAdmin(false); }); };
    window.addEventListener('usa-notifications-change', refresh);
    window.addEventListener('usa-auth-change', refresh);
    const onStorage = () => { if (userId) void refreshNotifications(userId); };
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      window.removeEventListener('usa-notifications-change', refresh);
      window.removeEventListener('usa-auth-change', refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, [refreshNotifications, userId]);

  async function markRead(item: AppNotification) {
    if (item.read_at) return;
    await notificationService.markRead(item.id);
    if (userId) await refreshNotifications(userId);
  }

  async function remove(item: AppNotification) {
    await notificationService.remove(item.id);
    if (userId) await refreshNotifications(userId);
  }

  return (
    <header data-mini-app-header="true" data-inspector-name="Main Site Header" data-component="Header" data-source="src/shared/layout/Header.tsx" className={cn('sticky top-0 z-50 w-full border-b border-color_3 bg-color_2 px-6 py-4 transition-transform duration-300 will-change-transform', headerVisible || notificationsOpen ? 'translate-y-0' : '-translate-y-full', className)}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link href={brandHref} className="truncate text-lg font-bold tracking-tight text-color_4">
            {brandName}
          </Link>
          {(showMainAppDashboard ?? isAdmin) && <div className="relative shrink-0"><button type="button" onClick={() => setDashboardMenuOpen(open => !open)} aria-expanded={dashboardMenuOpen} aria-haspopup="menu" className="inline-flex h-9 items-center gap-2 rounded-full border border-color_3 px-3 text-xs font-semibold text-color_4 transition hover:bg-color_3"><Home size={15}/><span className="hidden sm:inline">Dashboards</span><ChevronDown size={13}/></button>{dashboardMenuOpen && <div role="menu" className="absolute left-0 top-11 z-[80] w-56 overflow-hidden rounded-xl border border-color_3 bg-color_2 p-1.5 shadow-2xl"><Link role="menuitem" onClick={() => setDashboardMenuOpen(false)} href="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-color_4 hover:bg-color_3"><Home size={15}/>MainApp Dashboard</Link>{dashboardRole === 'super_admin' && <><Link role="menuitem" onClick={() => setDashboardMenuOpen(false)} href="/super-admin" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-color_4 hover:bg-color_3"><LayoutDashboard size={15}/>Super Admin Dashboard</Link><Link role="menuitem" onClick={() => setDashboardMenuOpen(false)} href="/ecommerce/admin/dashboard" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-color_4 hover:bg-color_3"><Store size={15}/>Admin Dashboard</Link></>}<Link role="menuitem" onClick={() => setDashboardMenuOpen(false)} href="/ecommerce/dashboard" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-color_4 hover:bg-color_3"><UserRound size={15}/>User Dashboard</Link></div>}</div>}
          {showThemeToggle && <button type="button" onClick={toggleMode} aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-color_3 text-color_4 transition hover:bg-color_3">{mode === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}</button>}
        </div>
        <nav className="flex items-center gap-3 sm:gap-4">
          {navItems.map(item => (
            <Link key={item.href} href={item.href} className="text-sm font-medium text-color_5 transition hover:text-color_4">
              {item.label}
            </Link>
          ))}
          {beforeNotifications}
          {userId && (
            <div className="relative">
              <button type="button" onClick={() => setNotificationsOpen(open => !open)} aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'} aria-expanded={notificationsOpen} className="relative rounded-full border border-color_3 p-2.5 text-color_4 transition hover:bg-color_3">
                <Bell size={18}/>
                {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-color_6 px-1 text-[10px] font-bold text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}
              </button>
              {notificationsOpen && <div className="absolute right-0 top-12 z-[70] w-[min(90vw,360px)] overflow-hidden rounded-2xl border border-color_3 bg-color_2 shadow-2xl">
                <div className="flex items-center justify-between border-b border-color_3 px-4 py-3"><div><p className="text-sm font-semibold text-color_4">Notifications</p><p className="text-xs text-color_5">{unreadCount ? `${unreadCount} unread` : 'All caught up'}</p></div><Link href="/ecommerce/dashboard/notifications" onClick={() => setNotificationsOpen(false)} className="text-xs font-semibold text-color_6 hover:underline">View all</Link></div>
                <div className="max-h-[min(65vh,420px)] overflow-y-auto">
                  {notifications.length === 0 ? <p className="px-4 py-10 text-center text-sm text-color_5">No notifications yet.</p> : notifications.slice(0, 8).map(item => <article key={item.id} className={`border-b border-color_3 px-4 py-3 last:border-0 ${item.read_at ? 'opacity-[0.55]' : ''}`}>
                    <div className="flex items-start gap-3"><div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-color_3 bg-color_3">{item.product_image ? <img src={item.product_image} alt={item.product_name || 'Product'} className="h-full w-full object-cover"/> : <div className="flex h-full items-center justify-center text-color_5"><Package size={17}/></div>}</div><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-color_4">{item.title}</p>{item.product_name && <p className="mt-0.5 text-xs font-medium text-color_4">{item.product_name}</p>}<p className="mt-1 text-xs leading-5 text-color_5">{item.message.replace(/order #[a-f0-9]{8}/i, 'order')}</p><p className="mt-1 text-[10px] text-color_5">{item.created_at ? new Date(item.created_at).toLocaleString() : 'Just now'}</p></div><div className="flex shrink-0 items-center gap-1">
                      {!item.read_at && <button type="button" onClick={() => void markRead(item)} aria-label="Mark notification as read" title="Mark as read" className="rounded-lg p-2 text-color_5 hover:bg-color_3 hover:text-color_4"><Check size={14}/></button>}
                      <button type="button" onClick={() => void remove(item)} aria-label="Delete notification" title="Delete notification" className="rounded-lg p-2 text-color_5 hover:bg-red-500/10 hover:text-red-500"><Trash2 size={14}/></button>
                    </div></div>
                    {item.href && <Link href={item.href} onClick={() => { setNotificationsOpen(false); if (!item.read_at) void markRead(item); }} className="mt-2 inline-block text-xs font-semibold text-color_6 hover:underline">Open</Link>}
                  </article>)}
                </div>
              </div>}
            </div>
          )}
          {rightSlot}
        </nav>
      </div>
    </header>
  );
}
