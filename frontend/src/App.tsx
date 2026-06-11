import React, { useEffect, useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  QrCode,
  Calculator,
  FileText,
  Layers,
  BarChart3,
  TrendingUp,
  Settings as SettingsIcon,
  Search,
  Bell,
  Sparkles
} from 'lucide-react';

// Page imports
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import ScanProduct from './pages/ScanProduct';
import Billing from './pages/Billing';
import Invoices from './pages/Invoices';
import Inventory from './pages/Inventory';
import Reports from './pages/Reports';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import MobileScanner from './pages/MobileScanner';

export default function App() {
  const location = useLocation();
  const isMobileScanner = location.pathname.startsWith('/scanner/');
  const [shopName, setShopName] = useState('PaintFlow AI');
  
  // Load shop settings from localStorage
  useEffect(() => {
    const rawSettings = localStorage.getItem('paintflow_settings');
    if (rawSettings) {
      try {
        const parsed = JSON.parse(rawSettings);
        if (parsed.shopName) setShopName(parsed.shopName);
      } catch (e) {
        console.error(e);
      }
    }
  }, [location.pathname]);

  if (isMobileScanner) {
    return (
      <Routes>
        <Route path="/scanner/:sessionId" element={<MobileScanner />} />
      </Routes>
    );
  }

  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/products', icon: Package, label: 'Products' },
    { path: '/scan', icon: QrCode, label: 'Scan Product' },
    { path: '/billing', icon: Calculator, label: 'Billing' },
    { path: '/invoices', icon: FileText, label: 'Invoices' },
    { path: '/inventory', icon: Layers, label: 'Inventory' },
    { path: '/reports', icon: BarChart3, label: 'Reports' },
    { path: '/analytics', icon: TrendingUp, label: 'Analytics' },
    { path: '/settings', icon: SettingsIcon, label: 'Settings' }
  ];

  // Helper to format the page title in header
  const getHeaderTitle = () => {
    const currentPath = location.pathname;
    const matched = navItems.find(item => item.path === currentPath);
    return matched ? matched.label : 'PaintFlow AI';
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-body text-slate-600">
      {/* ==========================================
          SIDEBAR (Dark purple #1E0A5C)
          ========================================== */}
      <aside className="w-64 bg-[#1E0A5C] flex-shrink-0 text-white flex flex-col justify-between select-none">
        <div>
          {/* Logo Brand Header */}
          <div className="p-6 border-b border-purple-950 flex items-center gap-3">
            <span className="text-3xl">🪣</span>
            <div>
              <h1 className="font-heading font-extrabold text-lg tracking-tight leading-none text-white truncate max-w-[150px]">
                {shopName}
              </h1>
              <p className="text-[10px] text-purple-300 font-medium tracking-wider uppercase mt-1">Smart Paint Billing</p>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                    isActive
                      ? 'bg-white text-[#3B0FA0] shadow-md shadow-purple-950/20 font-semibold'
                      : 'text-purple-200 hover:text-white hover:bg-purple-900/40'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-[#3B0FA0]' : 'text-purple-300'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* AI Assistant Bottom Card */}
        <div className="p-4">
          <div className="bg-purple-950/60 border border-purple-900/60 rounded-2xl p-4 flex flex-col items-center text-center">
            <div className="h-10 w-10 bg-purple-900 rounded-xl flex items-center justify-center text-lg mb-2 shadow-inner animate-pulse">
              🤖
            </div>
            <p className="font-heading font-semibold text-xs text-white">PaintFlow AI</p>
            <p className="text-[10px] text-purple-300 mt-0.5">AI-Powered Billing & Inventory</p>
            <div className="w-full bg-purple-900/50 hover:bg-purple-900 rounded-lg py-1.5 px-3 mt-3 cursor-pointer transition-colors">
              <span className="text-[10px] text-purple-200 font-semibold flex items-center justify-center gap-1">
                <Sparkles className="h-3 w-3 text-amber-400" />
                Copilot Active
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* ==========================================
          MAIN AREA CONTENT
          ========================================== */}
      <div className="flex-1 flex flex-col min-h-screen overflow-y-auto">
        {/* Top Header Navbar */}
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-8 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <h2 className="font-heading font-bold text-xl text-slate-850">{getHeaderTitle()}</h2>
            <div className="relative w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search catalog, customer, logs..."
                disabled
                className="pl-9 pr-4 py-1.5 w-full bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none cursor-not-allowed text-slate-450"
              />
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Notification Bell */}
            <div className="relative cursor-pointer hover:bg-slate-50 p-2 rounded-xl transition-colors">
              <Bell className="h-5 w-5 text-slate-600" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-amber-500 rounded-full ring-2 ring-white"></span>
            </div>

            {/* Admin Profile */}
            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-800">Admin Owner</p>
                <p className="text-[10px] font-medium text-purple-600 uppercase tracking-wider">ADMIN</p>
              </div>
              <div className="h-9 w-9 bg-purple-100 border border-purple-200 rounded-xl flex items-center justify-center text-sm font-bold text-[#3B0FA0]">
                AO
              </div>
            </div>
          </div>
        </header>

        {/* Content Body Router Wrapper */}
        <main className="p-8 flex-1 overflow-x-hidden">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/products" element={<Products />} />
            <Route path="/scan" element={<ScanProduct />} />
            <Route path="/billing" element={<Billing />} />
            <Route path="/invoices" element={<Invoices />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
