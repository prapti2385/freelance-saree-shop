import type { MovementType, PaymentMethod, Role, StockStatus } from './types';

const nf0 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const numFmt = new Intl.NumberFormat('en-IN');

export function formatINR(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return '₹0';
  const isWhole = Math.abs(n - Math.round(n)) < 0.005;
  return (isWhole ? nf0 : nf2).format(n);
}

export function formatNumber(value: number | null | undefined): string {
  return numFmt.format(Number(value ?? 0));
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })}`;
}

export function formatTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
}

export function toDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const STOCK_META: Record<StockStatus, { label: string; cls: string; dot: string }> = {
  IN_STOCK: { label: 'Available', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200', dot: 'bg-emerald-500' },
  LOW_STOCK: { label: 'Low stock', cls: 'bg-amber-50 text-amber-800 border border-amber-200', dot: 'bg-amber-500' },
  OUT_OF_STOCK: { label: 'Out of stock', cls: 'bg-rose-50 text-rose-700 border border-rose-200', dot: 'bg-rose-500' },
};

export const MOVEMENT_META: Record<MovementType, { label: string; cls: string }> = {
  OPENING: { label: 'Opening stock', cls: 'bg-brand-100 text-brand-800 border border-brand-200' },
  ADDITION: { label: 'Stock added', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  REMOVAL: { label: 'Stock removed', cls: 'bg-rose-50 text-rose-700 border border-rose-200' },
  SALE: { label: 'Sale', cls: 'bg-brand-700 text-white border border-brand-700' },
  ADJUSTMENT: { label: 'Adjustment', cls: 'bg-amber-50 text-amber-800 border border-amber-200' },
};

export const ROLE_META: Record<Role, { label: string; description: string; cls: string }> = {
  OWNER: {
    label: 'Owner',
    description: 'Full access: dashboard, inventory, stock, sales, reports, staff and settings.',
    cls: 'bg-brand-700 text-white',
  },
  INVENTORY_MANAGER: {
    label: 'Inventory manager',
    description: 'Add and edit sarees, upload images, manage stock and view stock history.',
    cls: 'bg-brand-100 text-brand-800 border border-brand-200',
  },
  SALES_STAFF: {
    label: 'Sales staff',
    description: 'View available stock, record sales and view sales history.',
    cls: 'bg-slate-100 text-slate-700 border border-slate-200',
  },
};

export const PAYMENT_META: Record<PaymentMethod, { label: string; cls: string; color: string }> = {
  CASH: { label: 'Cash', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200', color: '#294A68' },
  UPI: { label: 'UPI', cls: 'bg-brand-100 text-brand-800 border border-brand-200', color: '#779DBB' },
  CARD: { label: 'Card', cls: 'bg-violet-50 text-violet-700 border border-violet-200', color: '#A78BFA' },
  OTHER: { label: 'Other', cls: 'bg-slate-100 text-slate-700 border border-slate-200', color: '#C4D8E7' },
};

export const CHANNEL_META: Record<string, { label: string; cls: string }> = {
  STORE: { label: 'In store', cls: 'bg-brand-100 text-brand-800 border border-brand-200' },
  WHATSAPP: { label: 'WhatsApp', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
};

/** Only digits, used to build wa.me links. */
export function phoneDigits(phone: string | null | undefined): string {
  return (phone || '').replace(/\D/g, '');
}

export function whatsappLink(number: string | null | undefined, message?: string): string {
  const digits = phoneDigits(number);
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${text}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
