import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { ReportSummary } from '../../types';
import { BarChart3, TrendingUp, DollarSign, Package, ShoppingCart, Receipt } from 'lucide-react';

export function ReportsView() {
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/reports/summary')
      .then((res) => setSummary(res))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-slate-400">Loading business reports...</div>;
  }

  const grossProfit = (summary?.totalSalesRevenue || 0) - (summary?.totalPurchaseCost || 0);

  return (
    <div className="p-8 space-y-8 bg-slate-950 min-h-full text-slate-100">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-white">Business Reports & Analytics</h2>
        <p className="text-sm text-slate-400">Comprehensive financial metrics, inventory valuation, and profit analysis.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Total Sales Revenue</span>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-2">
            ৳ {summary?.totalSalesRevenue?.toLocaleString() || '0'}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Total Purchase Cost</span>
          <div className="text-2xl font-bold font-mono text-blue-400 mt-2">
            ৳ {summary?.totalPurchaseCost?.toLocaleString() || '0'}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Estimated Gross Profit</span>
          <div className="text-2xl font-bold font-mono text-purple-400 mt-2">
            ৳ {grossProfit.toLocaleString()}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Inventory Valuation</span>
          <div className="text-2xl font-bold font-mono text-white mt-2">
            ৳ {summary?.totalInventoryValue?.toLocaleString() || '0'}
          </div>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
        <h3 className="text-base font-bold text-white">Inventory & Business Summary breakdown</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-slate-400">Total Products Catalog</p>
              <p className="text-lg font-bold font-mono text-white mt-1">{summary?.totalProducts}</p>
            </div>
            <Package className="w-8 h-8 text-emerald-400 opacity-80" />
          </div>

          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-slate-400">Active Suppliers</p>
              <p className="text-lg font-bold font-mono text-white mt-1">{summary?.totalSuppliers}</p>
            </div>
            <ShoppingCart className="w-8 h-8 text-blue-400 opacity-80" />
          </div>

          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-slate-400">Active Customers</p>
              <p className="text-lg font-bold font-mono text-white mt-1">{summary?.totalCustomers}</p>
            </div>
            <Receipt className="w-8 h-8 text-purple-400 opacity-80" />
          </div>
        </div>
      </div>
    </div>
  );
}
