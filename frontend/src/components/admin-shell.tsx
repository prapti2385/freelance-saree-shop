'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  ChevronRight,
  History,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Package,
  Plus,
  ReceiptIndianRupee,
  Settings,
  Store,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { BrandMark } from '@/components/brand';
import { useAuth } from '@/components/providers';
import { ROLE_META, initials } from '@/lib/format';
import { ALL_ROLES, MANAGER_ROLES, SALES_ROLES, roleHome, routeAllowed } from '@/lib/permissions';
import type { Role } from '@/lib/types';
import { Modal, PageLoader, cn } from '@/components/ui';

interface NavEntry {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
  isActive: (pathname: string) => boolean;
}

const NAV: NavEntry[] = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, roles: ['OWNER'], isActive: (p) => p === '/admin' || p === '/admin/' },
  { href: '/admin/inventory', label: 'Inventory', icon: Package, roles: ALL_ROLES, isActive: (p) => p.startsWith('/admin/inventory') },
  { href: '/admin/stock', label: 'Stock', icon: ArrowLeftRight, roles: MANAGER_ROLES, isActive: (p) => p === '/admin/stock' },
  {
    href: '/admin/stock/history',
    label: 'Stock history',
    icon: History,
    roles: MANAGER_ROLES,
    isActive: (p) => p.startsWith('/admin/stock/history'),
  },
  {
    href: '/admin/sales/new',
    label: 'New sale',
    icon: Plus,
    roles: SALES_ROLES,
    isActive: (p) => p.startsWith('/admin/sales/new'),
  },
  {
    href: '/admin/sales',
    label: 'Sales',
    icon: ReceiptIndianRupee,
    roles: SALES_ROLES,
    isActive: (p) => p.startsWith('/admin/sales') && !p.startsWith('/admin/sales/new'),
  },
  { href: '/admin/reports', label: 'Reports', icon: BarChart3, roles: ['OWNER'], isActive: (p) => p.startsWith('/admin/reports') },
  { href: '/admin/staff', label: 'Staff', icon: Users, roles: ['OWNER'], isActive: (p) => p.startsWith('/admin/staff') },
  { href: '/admin/settings', label: 'Settings', icon: Settings, roles: ['OWNER'], isActive: (p) => p.startsWith('/admin/settings') },
];

const MOBILE_PRIMARY: Record<Role, string[]> = {
  OWNER: ['/admin', '/admin/inventory', '/admin/sales', '/admin/reports'],
  INVENTORY_MANAGER: ['/admin/inventory', '/admin/stock', '/admin/stock/history'],
  SALES_STAFF: ['/admin/inventory', '/admin/sales/new', '/admin/sales'],
};

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  useEffect(() => {
    if (user && !routeAllowed(pathname, user.role)) router.replace(roleHome(user.role));
  }, [user, pathname, router]);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  const nav = useMemo(() => (user ? NAV.filter((n) => n.roles.includes(user.role)) : []), [user]);
  const primary = useMemo(() => {
    if (!user) return [];
    const hrefs = MOBILE_PRIMARY[user.role];
    return hrefs.map((h) => nav.find((n) => n.href === h)).filter((n): n is NavEntry => Boolean(n));
  }, [nav, user]);
  const overflow = useMemo(() => nav.filter((n) => !primary.includes(n)), [nav, primary]);
  const current = useMemo(() => {
    const sorted = [...nav].sort((a, b) => b.href.length - a.href.length);
    return sorted.find((n) => n.isActive(pathname));
  }, [nav, pathname]);

  if (loading || !user || !routeAllowed(pathname, user.role)) {
    return (
      <div className="min-h-screen bg-brand-50">
        <PageLoader label="Checking your access…" />
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const roleMeta = ROLE_META[user.role];

  return (
    <div className="min-h-screen bg-brand-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col bg-brand-900 text-brand-100 lg:flex">
        <div className="px-6 pb-6 pt-6">
          <BrandMark href="/admin" light />
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3.5" aria-label="Admin">
          {nav.map((item) => {
            const active = item.isActive(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors',
                  active ? 'bg-white/12 text-white shadow-sm' : 'text-brand-200/80 hover:bg-white/[0.07] hover:text-white',
                )}
                aria-current={active ? 'page' : undefined}
              >
                <item.icon size={18} className={active ? 'text-brand-200' : 'text-brand-300/70'} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="m-3.5 rounded-2xl bg-white/[0.06] p-3.5 ring-1 ring-white/10">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-400 text-sm font-bold text-brand-950">
              {initials(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user.name}</p>
              <p className="truncate text-[11px] text-brand-300">{roleMeta.label}</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link href="/" target="_blank" className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-white/10 text-xs font-semibold text-white transition hover:bg-white/15">
              <Store size={14} /> Shop
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-white/10 text-xs font-semibold text-white transition hover:bg-rose-500/70"
            >
              <LogOut size={14} /> Log out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 border-b border-brand-100 bg-white/90 backdrop-blur-xl lg:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark href="/admin" compact />
            <span className="truncate text-[15px] font-bold text-ink">{current?.label ?? 'SareeFlow'}</span>
          </div>
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-700 text-xs font-bold text-white"
            aria-label="Account and more options"
          >
            {initials(user.name)}
          </button>
        </div>
      </header>

      {/* Content */}
      <div className="lg:pl-[248px]">
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:pb-14 lg:pt-8">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-brand-100 bg-white/95 backdrop-blur-xl lg:hidden"
        aria-label="Primary"
      >
        <div className={cn('grid h-[62px]', primary.length >= 4 ? 'grid-cols-5' : 'grid-cols-4')}>
          {primary.map((item) => {
            const active = item.isActive(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-1 text-[10.5px] font-semibold transition-colors',
                  active ? 'text-brand-800' : 'text-slate-500',
                )}
                aria-current={active ? 'page' : undefined}
              >
                {active && <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-brand-700" />}
                <item.icon size={21} strokeWidth={active ? 2.3 : 1.9} />
                {item.label === 'Stock history' ? 'History' : item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[10.5px] font-semibold text-slate-500"
          >
            <MoreHorizontal size={21} strokeWidth={1.9} />
            More
          </button>
        </div>
      </nav>

      {/* More sheet */}
      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="Account & menu">
        <div className="flex items-center gap-3 rounded-2xl bg-brand-50 p-3.5 ring-1 ring-brand-100">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-700 text-sm font-bold text-white">
            {initials(user.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
            <span className={cn('badge mt-1.5', roleMeta.cls)}>{roleMeta.label}</span>
          </div>
        </div>

        <div className="mt-4 space-y-1">
          {overflow.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMoreOpen(false)}
              className="flex min-h-[50px] items-center gap-3 rounded-xl px-3 text-[15px] font-semibold text-ink transition hover:bg-brand-50"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-700">
                <item.icon size={18} />
              </span>
              <span className="flex-1">{item.label}</span>
              <ChevronRight size={17} className="text-slate-400" />
            </Link>
          ))}
        </div>

        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
          <Link href="/" target="_blank" className="btn-secondary w-full">
            <Store size={17} /> View customer website
          </Link>
          <button type="button" onClick={handleLogout} className="btn-danger-soft w-full">
            <LogOut size={17} /> Log out
          </button>
        </div>
      </Modal>
    </div>
  );
}
