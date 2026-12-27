export type Role = 'OWNER' | 'INVENTORY_MANAGER' | 'SALES_STAFF';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  active: boolean;
  createdAt?: string;
}

export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
export type TrackingType = 'BULK' | 'INDIVIDUAL';
export type MovementType = 'OPENING' | 'ADDITION' | 'REMOVAL' | 'SALE' | 'ADJUSTMENT';
export type SalesChannel = 'STORE' | 'WHATSAPP';
export type PaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'OTHER';

export interface ProductImage {
  id: string;
  url: string;
  position: number;
  variantId?: string | null;
}

export interface Variant {
  id: string;
  productId: string;
  colour: string;
  sku: string;
  sellingPrice: number;
  purchasePrice?: number | null;
  trackingType: TrackingType;
  quantity: number;
  stockStatus: StockStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  fabric: string;
  design: string;
  category: string;
  description: string | null;
  defaultSellingPrice: number;
  published: boolean;
  featured: boolean;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  images: ProductImage[];
  variants: Variant[];
}

export interface InventoryRow extends Variant {
  name: string;
  design: string;
  fabric: string;
  category: string;
  published: boolean;
  image: string | null;
}

export interface Movement {
  id: string;
  type: MovementType;
  quantity: number;
  balanceAfter: number;
  reason: string | null;
  reference: string | null;
  createdAt: string;
  variantId: string;
  sku: string;
  colour: string;
  productId: string;
  productName: string;
  image: string | null;
  userName: string | null;
}

export interface SaleItem {
  id: string;
  variantId: string;
  productId: string;
  productName: string;
  sku: string;
  colour: string;
  fabric: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  purchasePrice?: number | null;
}

export interface SalePayment {
  id?: string;
  method: PaymentMethod;
  amount: number;
  reference?: string | null;
}

export interface Sale {
  id: string;
  saleNumber: string;
  customerName: string | null;
  customerPhone: string | null;
  channel: SalesChannel;
  totalAmount: number;
  notes: string | null;
  createdAt: string;
  createdBy: string | null;
  items: SaleItem[];
  payments: SalePayment[];
}

export interface Shop {
  shopName: string;
  tagline: string;
  contactPhone: string;
  whatsappNumber: string;
  address: string;
  email: string;
}

export interface Settings {
  id: string;
  shopName: string;
  tagline: string;
  contactPhone: string;
  whatsappNumber: string;
  address: string;
  email: string;
  lowStockThreshold: number;
  currency: string;
  updatedAt?: string;
}

export interface PublicVariant {
  id: string;
  colour: string;
  sku: string;
  sellingPrice: number;
  inStock: boolean;
  stockStatus: StockStatus;
}

export interface PublicProduct {
  id: string;
  name: string;
  fabric: string;
  design: string;
  category: string;
  description: string | null;
  featured: boolean;
  minPrice: number;
  maxPrice: number;
  available: boolean;
  images: { id: string; url: string }[];
  variants: PublicVariant[];
  createdAt: string;
}

export interface PublicFilters {
  fabrics: string[];
  categories: string[];
  designs: string[];
  colours: string[];
  minPrice: number;
  maxPrice: number;
}

export interface CartItem {
  productId: string;
  variantId: string;
  name: string;
  colour: string;
  sku: string;
  price: number;
  image: string | null;
  quantity: number;
}

export interface Paged<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
