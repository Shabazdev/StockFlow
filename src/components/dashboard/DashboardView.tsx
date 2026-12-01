import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { ReportSummary, Product, Sale, Purchase } from '../../types';
import {
  Package,
  TrendingUp,
  AlertTriangle,
  DollarSign,
  ShoppingCart,
  Receipt,
  Layers,
  ArrowUpRight,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export function DashboardView({ setCurrentTab }: { setCurrentTab: (tab: string) => void }) {
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/api/reports/summary'),
      api.get('/api/sales'),
      api.get('/api/products'),
    ])
      .then(([summaryRes, salesRes, prodRes]) => {
        setSummary(summaryRes);
        setSales(salesRes);
        setProducts(prodRes);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-slate-400">Loading dashboard analytics...</div>;
  }

  const lowStockProducts = products.filter((p) => p.stock <= p.minStock);

  // Prepare chart data from sales
  const salesChartData = sales.slice(0, 7).reverse().map((s) => ({
    date: new Date(s.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    amount: Number(s.totalAmount),
  }));

  return (
    <div className="p-8 space-y-8 bg-slate-950 min-h-full text-slate-100">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/20 rounded-2xl p-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">Welcome back to StockFlow</h2>
          <p className="text-sm text-slate-400 mt-1">Here is your real-time inventory and sales performance snapshot.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentTab('sales')}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 shadow-lg shadow-emerald-600/20"
          >
            <Receipt className="w-4 h-4" />
            <span>New Sale (POS)</span>
          </button>
          <button
            onClick={() => setCurrentTab('purchases')}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 border border-slate-700"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Stock Purchase</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Inventory Valuation</span>
            <div className="w-10 h-10 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-400">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            ৳ {summary?.totalInventoryValue?.toLocaleString() || '0'}
          </div>
          <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
            <span className="text-emerald-400 font-medium">{summary?.totalStockQuantity}</span> total items in stock
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Sales Revenue</span>
            <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center text-blue-400">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            ৳ {summary?.totalSalesRevenue?.toLocaleString() || '0'}
          </div>
          <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
            <span className="text-blue-400 font-medium">{sales.length}</span> total sales invoices
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Low Stock Alerts</span>
            <div className="w-10 h-10 bg-amber-500/10 rounded-lg flex items-center justify-center text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400">
            {summary?.lowStockCount || 0}
          </div>
          <p className="text-xs text-slate-400 mt-2">Products at or below minimum threshold</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Total Products</span>
            <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center text-purple-400">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {summary?.totalProducts || 0}
          </div>
          <p className="text-xs text-slate-400 mt-2">Across {summary?.totalCategories || 0} active categories</p>
        </div>
      </div>

      {/* Charts & Low Stock Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Chart */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-bold text-white">Sales Revenue Trend</h3>
              <p className="text-xs text-slate-400">Recent daily sales volume</p>
            </div>
          </div>
          <div className="h-72 w-full">
            {salesChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesChartData}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                    labelStyle={{ color: '#f8fafc' }}
                  />
                  <Area type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                No sales data available yet.
              </div>
            )}
          </div>
        </div>

        {/* Low Stock Watchlist */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-white">Low Stock Watchlist</h3>
            <span className="text-xs px-2.5 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full font-medium">
              {lowStockProducts.length} items
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 max-h-72 pr-1">
            {lowStockProducts.length > 0 ? (
              lowStockProducts.map((p) => (
                <div key={p.id} className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between">
                  <div className="min-w-0 pr-2">
                    <p className="text-sm font-medium text-white truncate">{p.name}</p>
                    <p className="text-xs text-slate-400">SKU: {p.sku}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-rose-400 bg-rose-500/10 px-2 py-1 rounded border border-rose-500/20">
                      {p.stock} left
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-sm py-12 text-center">
                <Package className="w-8 h-8 mb-2 opacity-40" />
                <span>All stock levels are optimal!</span>
              </div>
            )}
          </div>

          <button
            onClick={() => setCurrentTab('products')}
            className="mt-4 w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors border border-slate-700"
          >
            Manage All Products
          </button>
        </div>
      </div>
    </div>
  );
}
