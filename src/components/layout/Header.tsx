import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Bell, Sparkles } from 'lucide-react';

interface HeaderProps {
  currentTab: string;
}

export function Header({ currentTab }: HeaderProps) {
  const { user } = useAuth();

  const titleMap: Record<string, string> = {
    dashboard: 'Dashboard Overview',
    products: 'Product Inventory',
    categories: 'Product Categories',
    suppliers: 'Supplier Directory',
    customers: 'Customer Directory',
    purchases: 'Purchases & Stock In',
    sales: 'Sales & Invoicing',
    stock: 'Stock Movement Audit',
    reports: 'Business Reports & Analytics',
    settings: 'Business Settings',
  };

  return (
    <header className="h-16 px-8 bg-slate-900 border-b border-slate-800 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-bold text-white tracking-tight">
          {titleMap[currentTab] || 'Dashboard'}
        </h1>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-xs font-medium text-emerald-300">Live SaaS Mode</span>
        </div>

        <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 text-xs font-semibold">
          {user?.name?.charAt(0) || 'A'}
        </div>
      </div>
    </header>
  );
}
