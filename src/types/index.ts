export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'STAFF';
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  _count?: { products: number };
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  barcode?: string;
  categoryId: string;
  category?: Category;
  description?: string;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
  unit: string;
  imageUrl?: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  _count?: { purchases: number };
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  _count?: { sales: number };
}

export interface PurchaseItem {
  id: string;
  productId: string;
  product?: Product;
  quantity: number;
  unitCost: number;
  subtotal: number;
}

export interface Purchase {
  id: string;
  invoiceNumber: string;
  supplierId: string;
  supplier?: Supplier;
  userId: string;
  user?: User;
  totalAmount: number;
  status: string;
  notes?: string;
  createdAt: string;
  items: PurchaseItem[];
}

export interface SaleItem {
  id: string;
  productId: string;
  product?: Product;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  customerId?: string;
  customer?: Customer;
  userId: string;
  user?: User;
  totalAmount: number;
  discount: number;
  tax: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
  items: SaleItem[];
}

export interface StockMovement {
  id: string;
  productId: string;
  product?: Product;
  userId: string;
  user?: User;
  type: 'IN' | 'OUT' | 'ADJUSTMENT';
  quantity: number;
  referenceId?: string;
  notes?: string;
  createdAt: string;
}

export interface BusinessSettings {
  id: string;
  companyName: string;
  email: string;
  phone: string;
  address: string;
  currency: string;
  taxRate: number;
  logoUrl?: string;
}

export interface ReportSummary {
  totalProducts: number;
  totalStockQuantity: number;
  totalInventoryValue: number;
  lowStockCount: number;
  totalSalesRevenue: number;
  totalPurchaseCost: number;
  totalCategories: number;
  totalSuppliers: number;
  totalCustomers: number;
}
