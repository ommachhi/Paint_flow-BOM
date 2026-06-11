import React, { useState, useEffect } from 'react';
import {
  Save,
  Building,
  Info,
  Server,
  Monitor,
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function Settings() {
  // Shop Details
  const [shopName, setShopName] = useState('Sri Balaji Paints & Hardware');
  const [proprietor, setProprietor] = useState('Ramesh Kumar');
  const [gstin, setGstin] = useState('29AABCU9603R1ZV');
  const [address, setAddress] = useState('104, Outer Ring Road, Hebbal, Bangalore, Karnataka - 560024');

  // Network URLs
  const [backendUrl, setBackendUrl] = useState('http://localhost:5000/api');
  const [aiServiceUrl, setAiServiceUrl] = useState('http://localhost:8000');

  // App settings
  const [invoicePrefix, setInvoicePrefix] = useState('BILL-');
  const [currencySymbol, setCurrencySymbol] = useState('₹');

  // Load from localstorage on mount
  useEffect(() => {
    const savedShopName = localStorage.getItem('PF_SHOP_NAME');
    const savedProprietor = localStorage.getItem('PF_PROPRIETOR');
    const savedGstin = localStorage.getItem('PF_GSTIN');
    const savedAddress = localStorage.getItem('PF_ADDRESS');
    const savedBackend = localStorage.getItem('PF_BACKEND_URL');
    const savedAi = localStorage.getItem('PF_AI_URL');
    const savedPrefix = localStorage.getItem('PF_INVOICE_PREFIX');

    if (savedShopName) setShopName(savedShopName);
    if (savedProprietor) setProprietor(savedProprietor);
    if (savedGstin) setGstin(savedGstin);
    if (savedAddress) setAddress(savedAddress);
    if (savedBackend) setBackendUrl(savedBackend);
    if (savedAi) setAiServiceUrl(savedAi);
    if (savedPrefix) setInvoicePrefix(savedPrefix);
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    localStorage.setItem('PF_SHOP_NAME', shopName.trim());
    localStorage.setItem('PF_PROPRIETOR', proprietor.trim());
    localStorage.setItem('PF_GSTIN', gstin.trim());
    localStorage.setItem('PF_ADDRESS', address.trim());
    localStorage.setItem('PF_BACKEND_URL', backendUrl.trim());
    localStorage.setItem('PF_AI_URL', aiServiceUrl.trim());
    localStorage.setItem('PF_INVOICE_PREFIX', invoicePrefix.trim());

    toast.success('System configuration saved successfully!');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h2 className="font-heading font-extrabold text-base text-slate-800">ERP & AI System Settings</h2>
        <p className="text-slate-400 text-xs mt-0.5">Customize shop metadata, receipt branding, and AI service endpoints.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Shop Branding Card */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Building className="h-5 w-5 text-[#3B0FA0]" />
            <h3 className="font-heading font-extrabold text-sm text-slate-800">Shop Branding Details</h3>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Registered Shop Name</label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Proprietor / Owner Name</label>
              <input
                type="text"
                required
                value={proprietor}
                onChange={(e) => setProprietor(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">GSTIN Tax Registration Number</label>
              <input
                type="text"
                required
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Bill Prefix Symbol</label>
              <input
                type="text"
                required
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Shop Address (For Invoice Header)</label>
            <textarea
              required
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200 resize-none"
            />
          </div>
        </div>

        {/* Network and AI Configurations */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Server className="h-5 w-5 text-[#3B0FA0]" />
            <h3 className="font-heading font-extrabold text-sm text-slate-800">API Connection Settings</h3>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Express Backend URL</label>
              <input
                type="url"
                required
                value={backendUrl}
                onChange={(e) => setBackendUrl(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">FastAPI OCR AI Service URL</label>
              <input
                type="url"
                required
                value={aiServiceUrl}
                onChange={(e) => setAiServiceUrl(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-6 py-3 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-md shadow-purple-900/15 transition-all"
          >
            <Save className="h-4 w-4" />
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
