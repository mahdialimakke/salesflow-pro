import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  LayoutDashboard, 
  PlusCircle, 
  FileText, 
  Settings, 
  TrendingUp, 
  DollarSign, 
  Users, 
  ShoppingBag,
  Download,
  Lightbulb,
  Trash2,
  FileSpreadsheet,
  Wifi,
  WifiOff,
  MonitorDown,
  Upload,
  Database,
  Pencil,
  XCircle,
  Key,
  CheckCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';

import { Sale, BusinessType } from './types';
import * as StorageService from './services/storageService';
import * as GeminiService from './services/geminiService';
import { inventoryService } from './services/inventoryService';
import { StatsCard } from './components/StatsCard';
import { InvoiceModal } from './components/InvoiceModal';
import { InventoryView } from './components/InventoryView';

enum View {
  DASHBOARD = 'DASHBOARD',
  NEW_SALE = 'NEW_SALE',
  REPORTS = 'REPORTS',
  SETTINGS = 'SETTINGS',
  INVENTORY = 'INVENTORY'
}

function App() {
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  const [sales, setSales] = useState<Sale[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Sale | null>(null);
  const [analysisResult, setAnalysisResult] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isKeySaved, setIsKeySaved] = useState(false);
  
  const [stockError, setStockError] = useState<string | null>(null); 
  const customerNameInputRef = useRef<HTMLInputElement>(null); 

  const availableProducts = useMemo(() => {
    return inventoryService.getAllInventory();
  }, [currentView, sales]); 

  const [formData, setFormData] = useState({
    customerFullName: '',
    productName: '', 
    businessType: BusinessType.MARKET,
    status: 'Completed' as 'Completed' | 'Rejected',
    feedback: '',
    quantity: 1,
    amount: 0
  });
  
  // CALCULATED VALUES (Moved outside renderNewSale)
  const selectedProduct = availableProducts.find(p => p.name === formData.productName);
  const itemPrice = selectedProduct?.price || 0;
  const calculatedTotal = itemPrice * formData.quantity;
  
  
  // FIX 1: Secondary useEffect to set the default product name after products load
  useEffect(() => {
    if (!editingId && !formData.productName && availableProducts.length > 0) {
        setFormData(prev => ({
            ...prev,
            productName: availableProducts[0].name
        }));
    }
  }, [availableProducts, editingId, formData.productName]);

  // FIX 2: Autofill amount when product or quantity changes (Hook moved from renderNewSale)
  useEffect(() => {
    if (formData.status === 'Completed' && selectedProduct) {
         if (formData.amount !== calculatedTotal) {
             setFormData(prev => ({
                 ...prev,
                 amount: calculatedTotal
             }));
         }
    }
  }, [formData.productName, formData.quantity, itemPrice, formData.status, calculatedTotal, selectedProduct]); 

  // FIX 3: Focus fix (Hook moved from renderNewSale)
  useEffect(() => {
    if (currentView === View.NEW_SALE && customerNameInputRef.current) {
        customerNameInputRef.current.focus();
    }
  }, [currentView]);


  useEffect(() => {
    setSales(StorageService.getSales());
    
    const existingKey = StorageService.getApiKey();
    if (existingKey) {
      setApiKeyInput(existingKey);
      setIsKeySaved(true);
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const today = new Date().toLocaleDateString();
  const todaysSales = sales.filter(s => new Date(s.timestamp).toLocaleDateString() === today);
  const totalRevenue = todaysSales.reduce((acc, s) => s.status === 'Completed' ? acc + s.amount : acc, 0);
  const successfulSalesCount = todaysSales.filter(s => s.status === 'Completed').length;

  const businessTypeData = useMemo(() => {
    const counts: Record<string, number> = {};
    todaysSales.forEach(s => {
      counts[s.businessType] = (counts[s.businessType] || 0) + 1;
    });
    return Object.keys(counts).map(key => ({ name: key, value: counts[key] }));
  }, [todaysSales]);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'quantity' || name === 'amount' ? Number(value) : value
    }));
  };

  const resetForm = () => {
    setStockError(null); 
    setFormData({
      customerFullName: '',
      productName: availableProducts.length > 0 ? availableProducts[0].name : '', 
      businessType: BusinessType.MARKET,
      status: 'Completed',
      feedback: '',
      quantity: 1,
      amount: 0
    });
    setEditingId(null);
  };

  const handleStartEdit = (sale: Sale, e: React.MouseEvent) => {
    e.stopPropagation(); 
    setStockError(null); 
    setEditingId(sale.id);
    
    const customerName = (sale as any).customerFullName || (sale as any).customerName || '';
    const productName = (sale as any).productName || customerName;

    setFormData({
      customerFullName: customerName,
      productName: productName, 
      businessType: sale.businessType,
      status: sale.status,
      feedback: sale.feedback,
      quantity: sale.quantity,
      amount: sale.amount
    });
    setCurrentView(View.NEW_SALE);
  };

  const handleDeleteSale = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this record? This cannot be undone.")) {
      StorageService.deleteSale(id);
      setSales(StorageService.getSales());
    }
  };

  const handleSubmitSale = (e: React.FormEvent) => {
    e.preventDefault();
    setStockError(null); 

    if (!formData.productName) {
        setStockError("Please select a product before completing a sale.");
        return;
    }

    if (editingId) {
      const existingSale = sales.find(s => s.id === editingId);
      if (existingSale) {
        const updatedSale: Sale = {
          ...existingSale,
          customerFullName: formData.customerFullName,
          productName: formData.productName,
          businessType: formData.businessType as BusinessType,
          status: formData.status,
          feedback: formData.feedback,
          quantity: formData.quantity,
          amount: formData.amount,
        };
        StorageService.updateSale(updatedSale);
        alert("Sale updated successfully.");
      }
    } else {
      
      if (formData.status === 'Completed') {
        const productName = formData.productName;
        const requestedQuantity = formData.quantity;
        
        const { item, isAvailable } = inventoryService.checkStock(productName, requestedQuantity);

        if (!item) {
          setStockError(`Order Error: Product "${productName}" not found in inventory.`);
          return;
        }

        if (!isAvailable) {
          setStockError(
            `❌ Order Failed for ${productName}: Requested ${requestedQuantity} ${item.unit}, ` +
            `but only ${item.currentStock} ${item.unit} are in stock.`
          );
          return;
        }

        if (!inventoryService.deductStock(productName, requestedQuantity)) {
           setStockError(`System Error: Failed to deduct stock for ${productName}. Sale cancelled.`);
           return;
        }
      }
      
      const newSale: Sale = {
        id: crypto.randomUUID(),
        customerFullName: formData.customerFullName,
        productName: formData.productName,
        businessType: formData.businessType as BusinessType,
        status: formData.status,
        feedback: formData.feedback,
        quantity: formData.quantity,
        amount: formData.amount,
        timestamp: Date.now(),
        invoiceNumber: StorageService.getNextInvoiceNumber()
      };
      StorageService.saveSale(newSale);
      
      if (newSale.status === 'Completed') {
        setSelectedInvoice(newSale); 
      } else {
        alert("Feedback recorded for rejected sale.");
      }
    }

    setSales(StorageService.getSales()); 
    resetForm();
    if (editingId) setCurrentView(View.DASHBOARD); 
    setEditingId(null);
  };

  const handleCancelEdit = () => {
    resetForm();
    setCurrentView(View.DASHBOARD);
  };

  const handleClearDatabase = () => {
    if (window.confirm("ARE YOU SURE? This will delete all sales data permanently.")) {
      StorageService.deleteDatabase();
      setSales([]);
      alert("Database cleared.");
    }
  };

  const handleExportDatabase = () => {
    const data = StorageService.exportDatabase();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SalesFlow_Backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleImportDatabase = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const json = event.target?.result as string;
      const success = StorageService.importDatabase(json);
      if (success) {
        setSales(StorageService.getSales());
        alert('Database restored successfully!');
      } else {
        alert('Failed to restore database. Invalid file format.');
      }
    };
    reader.readAsText(file);
  };

  const handleInstallApp = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response to the install prompt: ${outcome}`);
    setDeferredPrompt(null);
  };

  const handleSaveApiKey = () => {
    if (!apiKeyInput.trim()) {
      StorageService.removeApiKey();
      setIsKeySaved(false);
      alert("API Key removed.");
      return;
    }
    StorageService.saveApiKey(apiKeyInput.trim());
    setIsKeySaved(true);
    alert("API Key saved successfully!");
  };

  const handleExportXLS = () => {
    const breakdown = businessTypeData.map(d => `${d.name}: ${d.value}`).join(', ');
    
    const summaryData = [{
      "Date": today,
      "Total Customers": todaysSales.length,
      "Business Breakdown": breakdown || 'No sales',
      "Total Sold ($)": totalRevenue,
      "Cash in Hand ($)": totalRevenue
    }];
    
    const detailedData = todaysSales.map((s: any) => ({
      "Date": new Date(s.timestamp).toLocaleDateString(),
      "Time": new Date(s.timestamp).toLocaleTimeString(),
      "Invoice #": s.invoiceNumber,
      "Customer Name": s.customerFullName || s.customerName,
      "Product Name": s.productName || s.customerName || 'N/A',
      "Business Type": s.businessType,
      "Status": s.status,
      "Quantity": s.quantity,
      "Amount ($)": s.amount,
      "Feedback/Reason": s.feedback
    }));

    const wb = XLSX.utils.book_new();
    
    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    wsSummary['!cols'] = [
      {wch: 12}, 
      {wch: 15}, 
      {wch: 40}, 
      {wch: 20}, 
      {wch: 20}  
    ];

    const wsDetailed = XLSX.utils.json_to_sheet(detailedData);
    wsDetailed['!cols'] = [
      {wch: 12}, 
      {wch: 12}, 
      {wch: 15}, 
      {wch: 25}, 
      {wch: 25}, 
      {wch: 15}, 
      {wch: 10}, 
      {wch: 10}, 
      {wch: 12}, 
      {wch: 50}  
    ];

    XLSX.utils.book_append_sheet(wb, wsSummary, "Daily Summary");
    XLSX.utils.book_append_sheet(wb, wsDetailed, "Detailed Transaction Log");

    XLSX.writeFile(wb, `Sales_Report_${today.replace(/\//g, '-')}.xlsx`);
  };

  const handleRunAnalysis = async () => {
    if (!isOnline) {
      alert("Analysis service requires an internet connection.");
      return;
    }
    
    if (!StorageService.getApiKey() && !process.env.API_KEY) {
      alert("Please configure your Market Analysis API Key in Settings first.");
      setCurrentView(View.SETTINGS);
      return;
    }

    setIsAnalyzing(true);
    const result = await GeminiService.analyzeDailyFeedback(sales, today);
    setAnalysisResult(result);
    setIsAnalyzing(false);
  };

  const renderSidebar = () => (
    <div className="w-64 bg-slate-900 text-white flex flex-col fixed left-0 top-0 h-full z-10 shadow-xl">
      <div className="p-6 flex items-center space-x-3 border-b border-slate-800">
        <TrendingUp className="text-indigo-400" size={24} />
        <div>
          <h1 className="text-lg font-bold leading-tight">SalesFlow Pro</h1>
          <div className="flex items-center gap-1.5 mt-1">
             {isOnline ? (
               <span className="flex items-center text-xs text-green-400 font-medium"><Wifi size={10} className="mr-1"/> Online</span>
             ) : (
               <span className="flex items-center text-xs text-orange-400 font-medium"><WifiOff size={10} className="mr-1"/> Offline</span>
             )}
          </div>
        </div>
      </div>
      
      <nav className="space-y-2 flex-1 p-4 overflow-y-auto no-scrollbar">
        <button 
          onClick={() => { resetForm(); setCurrentView(View.DASHBOARD); }}
          className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${currentView === View.DASHBOARD ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
        >
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </button>
        <button 
          onClick={() => { resetForm(); setCurrentView(View.NEW_SALE); }}
          className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${currentView === View.NEW_SALE ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
        >
          <PlusCircle size={20} />
          <span>New Sale</span>
        </button>
        <button 
          onClick={() => { resetForm(); setCurrentView(View.INVENTORY); }}
          className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${currentView === View.INVENTORY ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
        >
          <ShoppingBag size={20} />
          <span>Inventory Stock</span>
        </button>
        <button 
          onClick={() => { resetForm(); setCurrentView(View.REPORTS); }}
          className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${currentView === View.REPORTS ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
        >
          <FileText size={20} />
          <span>Reports & Analytics</span>
        </button>
        <button 
          onClick={() => { resetForm(); setCurrentView(View.SETTINGS); }}
          className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${currentView === View.SETTINGS ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
        >
          <Settings size={20} />
          <span>Admin Settings</span>
        </button>
      </nav>

      {deferredPrompt && (
        <div className="p-4 border-t border-slate-800">
           <button 
            onClick={handleInstallApp}
            className="w-full flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 text-indigo-400 py-2 rounded-lg text-sm font-medium transition-colors border border-slate-700"
          >
            <MonitorDown size={16} />
            <span>Install Desktop App</span>
          </button>
        </div>
      )}

      <div className="px-6 py-4 border-t border-slate-800">
        <p className="text-xs text-slate-500 font-medium">Database: Local Storage</p>
        <p className="text-[10px] text-slate-600 mt-1">v1.4.0 • Enterprise Edition</p>
      </div>
    </div>
  );

  const renderDashboard = () => (
    <div className="space-y-6 animate-fade-in pb-10">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard title="Today's Revenue" value={`$${totalRevenue.toFixed(2)}`} icon={DollarSign} colorClass="bg-green-500 text-green-600" />
        <StatsCard title="Customers Today" value={todaysSales.length} icon={Users} colorClass="bg-blue-500 text-blue-600" />
        <StatsCard title="Successful Sales" value={successfulSalesCount} icon={ShoppingBag} colorClass="bg-indigo-500 text-indigo-600" />
        <StatsCard title="Avg. Sale Value" value={successfulSalesCount ? `$${(totalRevenue / successfulSalesCount).toFixed(2)}` : '$0'} icon={TrendingUp} colorClass="bg-purple-500 text-purple-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-96">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Business Type Distribution (Today)</h3>
          <div className="h-full pb-10">
            {businessTypeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={businessTypeData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    label={({name, percent}: {name?: string | number, percent?: number}) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                  >
                    {businessTypeData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">No data for today</div>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col h-96">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Recent Transactions</h3>
          <div className="overflow-y-auto flex-1 pr-2 custom-scrollbar">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-700 uppercase bg-gray-50 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {todaysSales.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-4 text-center text-gray-500">No transactions today</td></tr>
                ) : (
                  todaysSales.slice(0).reverse().map((sale: any) => (
                    <tr key={sale.id} className="bg-white border-b hover:bg-gray-50 cursor-pointer transition-colors" onClick={() => setSelectedInvoice(sale)}>
                      <td className="px-4 py-3 font-medium text-gray-900">{sale.customerFullName || sale.customerName}</td>
                      <td className="px-4 py-3">${sale.amount}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs ${sale.status === 'Completed' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {sale.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                         <div className="flex items-center justify-end space-x-2">
                            <button 
                              onClick={(e) => handleStartEdit(sale, e)}
                              className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-md transition-colors"
                              title="Edit"
                            >
                              <Pencil size={14} />
                            </button>
                            <button 
                              onClick={(e) => handleDeleteSale(sale.id, e)}
                              className="p-1.5 text-red-600 hover:bg-red-100 rounded-md transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                         </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );

  const renderNewSale = () => {
    const selectedProduct = availableProducts.find(p => p.name === formData.productName);
    const itemPrice = selectedProduct?.price || 0;

    return (
        <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-md border border-gray-100 animate-fade-in-up">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              {editingId ? <Pencil className="text-indigo-600" /> : <PlusCircle className="text-indigo-600" />}
              {editingId ? 'Edit Transaction' : 'Record New Interaction'}
            </h2>
            {editingId && (
              <button 
                onClick={handleCancelEdit}
                className="flex items-center text-sm text-gray-500 hover:text-gray-700"
              >
                <XCircle size={16} className="mr-1" /> Cancel Edit
              </button>
            )}
          </div>

          {stockError && (
              <div className="bg-red-50 border border-red-300 text-red-700 p-4 rounded-lg mb-4 flex items-center gap-2 animate-fade-in-down">
                  <XCircle size={20} />
                  <strong>Stock Warning:</strong> {stockError}
              </div>
          )}

          <form onSubmit={handleSubmitSale} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Customer Full Name</label>
                <input 
                  required
                  name="customerFullName"
                  type="text" 
                  value={formData.customerFullName}
                  onChange={handleInputChange}
                  ref={customerNameInputRef}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                  placeholder="e.g. John Smith"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Purchased</label>
                <select 
                  required
                  name="productName"
                  value={formData.productName}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                >
                  {availableProducts.length === 0 && (
                      <option value="" disabled>No products available (Add some in Inventory)</option>
                  )}
                  {availableProducts.length > 0 && availableProducts.map(product => (
                      <option key={product.id} value={product.name}>
                        {product.name} (Stock: {product.currentStock})
                      </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Customer Business Type</label>
              <select 
                name="businessType"
                value={formData.businessType}
                onChange={handleInputChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              >
                {Object.values(BusinessType).map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>


            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Interaction Outcome</label>
              <div className="flex gap-4">
                <label className={`flex-1 flex items-center justify-center px-4 py-3 border rounded-lg cursor-pointer transition-all ${formData.status === 'Completed' ? 'bg-green-50 border-green-500 text-green-700 ring-1 ring-green-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                  <input 
                    type="radio" 
                    name="status" 
                    value="Completed" 
                    checked={formData.status === 'Completed'} 
                    onChange={() => setFormData(prev => ({ ...prev, status: 'Completed' }))}
                    className="hidden" 
                  />
                  <span className="font-medium">Successful Sale</span>
                </label>
                <label className={`flex-1 flex items-center justify-center px-4 py-3 border rounded-lg cursor-pointer transition-all ${formData.status === 'Rejected' ? 'bg-red-50 border-red-500 text-red-700 ring-1 ring-red-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                  <input 
                    type="radio" 
                    name="status" 
                    value="Rejected" 
                    checked={formData.status === 'Rejected'} 
                    onChange={() => setFormData(prev => ({ ...prev, status: 'Rejected' }))}
                    className="hidden" 
                  />
                  <span className="font-medium">Customer Rejected</span>
                </label>
              </div>
            </div>

            {formData.status === 'Completed' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in-down">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                  <input 
                    type="number" 
                    name="quantity"
                    min="1"
                    value={formData.quantity}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Total Amount ($)</label>
                  <input 
                    type="number" 
                    name="amount"
                    readOnly 
                    min="0"
                    step="0.01"
                    value={formData.amount.toFixed(2)} 
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-100 cursor-default"
                  />
                  {itemPrice > 0 && 
                    <p className="text-xs text-gray-500 mt-1">
                      Calculated: {formData.quantity} @ ${itemPrice.toFixed(2)}
                    </p>
                  }
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Feedback / Reason {formData.status === 'Completed' ? 'for Buying' : 'for Rejection'}</label>
              <textarea 
                required
                name="feedback"
                value={formData.feedback}
                onChange={handleInputChange}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                placeholder={formData.status === 'Completed' ? "e.g. Loved the product quality..." : "e.g. Price was too high..."}
              ></textarea>
            </div>

            <button 
              type="submit" 
              className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
            >
              {editingId ? 'Update Record' : (formData.status === 'Completed' ? 'Complete Sale & Generate Invoice' : 'Log Interaction')}
            </button>
          </form>
        </div>
      );
  };

  const renderReports = () => {
    const breakdown = businessTypeData.map(d => `${d.name}: ${d.value}`).join(', ');
    const reportString = `${today} - ${todaysSales.length} customers - (${breakdown || 'No sales'}) - $${totalRevenue.toFixed(2)} sold - $${totalRevenue.toFixed(2)} cash in hand`;

    return (
      <div className="space-y-6 pb-10">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <FileSpreadsheet className="text-green-600" />
              Daily Report ({today})
            </h2>
            <button 
              onClick={handleExportXLS}
              className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors shadow-sm"
            >
              <Download size={18} />
              <span>Export to Excel</span>
            </button>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 font-mono text-sm text-gray-700 break-all">
            {reportString}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
            <Lightbulb size={100} className="text-indigo-600" />
          </div>
          
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Lightbulb className="text-indigo-600" />
            Daily Market Analysis
          </h2>
          
          <p className="text-gray-600 mb-6 max-w-2xl">
            Analyze today's customer feedback to automatically identify buying drivers, rejection barriers, and market sentiment trends.
          </p>

          {!analysisResult && (
            <button 
              onClick={handleRunAnalysis}
              disabled={isAnalyzing || todaysSales.length === 0 || !isOnline}
              className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors ${
                isAnalyzing || !isOnline ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              {isAnalyzing ? (
                <span>Generating Analysis...</span>
              ) : !isOnline ? (
                <span>Offline - Service Unavailable</span>
              ) : (
                <>
                  <Lightbulb size={18} />
                  <span>Generate Market Insights</span>
                </>
              )}
            </button>
          )}

          {analysisResult && (
            <div className="mt-6 prose prose-indigo max-w-none bg-indigo-50 p-6 rounded-xl border border-indigo-100">
              <h3 className="text-indigo-900 font-semibold mb-2">Executive Summary:</h3>
              <div className="whitespace-pre-line text-gray-800">{analysisResult}</div>
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Detailed Daily Log</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-700 uppercase">
                <tr>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Feedback</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {todaysSales.map((sale: any) => (
                  <tr key={sale.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3">{new Date(sale.timestamp).toLocaleTimeString()}</td>
                    <td className="px-4 py-3 font-medium">{sale.customerFullName || sale.customerName}</td>
                    <td className="px-4 py-3">{sale.businessType}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs ${sale.status === 'Completed' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {sale.status === 'Completed' ? 'Sold' : 'Rejected'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{sale.feedback}</td>
                    <td className="px-4 py-3 text-right font-medium">${sale.amount}</td>
                    <td className="px-4 py-3 text-right">
                       <div className="flex items-center justify-end space-x-2">
                          <button 
                            onClick={(e) => handleStartEdit(sale, e)}
                            className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-md transition-colors"
                            title="Edit"
                          >
                            <Pencil size={14} />
                          </button>
                          <button 
                            onClick={(e) => handleDeleteSale(sale.id, e)}
                            className="p-1.5 text-red-600 hover:bg-red-100 rounded-md transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                            </button>
                       </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderInventory = () => (
    <InventoryView />
  );

  const renderSettings = () => (
    <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
      
      <div className="bg-white p-8 rounded-xl shadow-md border border-gray-100">
        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Key className="text-indigo-600" />
          Market Analysis Configuration
        </h2>
        <p className="text-gray-600 mb-6 text-sm">
          To enable automated Daily Market Analysis, please enter a valid Google Gemini API Key. 
          The key is stored locally on this device.
          <br/>
          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">
            Get a free API Key here &rarr;
          </a>
        </p>

        <div className="flex space-x-3 mb-2">
          <div className="relative flex-1">
            <input 
              type={showApiKey ? "text" : "password"}
              value={apiKeyInput}
              onChange={(e) => {
                setApiKeyInput(e.target.value);
                setIsKeySaved(false);
              }}
              placeholder="Paste your API Key here (e.g. AIzaSy...)"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none pr-10"
            />
            <button 
              type="button"
              onClick={() => setShowApiKey(!showApiKey)}
              className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600"
            >
              {showApiKey ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
          <button 
            onClick={handleSaveApiKey}
            className={`px-6 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2 ${
              isKeySaved 
                ? 'bg-green-100 text-green-700 border border-green-200' 
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            {isKeySaved ? <CheckCircle size={18} /> : null}
            <span>{isKeySaved ? 'Saved' : 'Save Key'}</span>
          </button>
        </div>
        {isKeySaved && <p className="text-xs text-green-600 mt-2">API Key is configured and ready to use.</p>}
      </div>

      <div className="bg-white p-8 rounded-xl shadow-md border border-gray-100">
        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Database className="text-indigo-600" />
          Database Management
        </h2>
        <p className="text-gray-600 mb-6">
          Manually backup your specific database file or restore from a previous backup. 
          Keep your file safe as it contains all sales history.
        </p>
        
        <div className="flex flex-col md:flex-row gap-4">
          <button 
            onClick={handleExportDatabase}
            className="flex-1 flex items-center justify-center space-x-2 bg-indigo-50 text-indigo-700 px-6 py-3 rounded-lg hover:bg-indigo-100 transition-colors border border-indigo-200 font-medium"
          >
            <Download size={18} />
            <span>Export Database File</span>
          </button>
          
          <label className="flex-1 flex items-center justify-center space-x-2 bg-white text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-50 transition-colors border border-gray-300 font-medium cursor-pointer">
            <Upload size={18} />
            <span>Restore from File</span>
            <input 
              type="file" 
              accept=".json" 
              ref={fileInputRef} 
              onChange={handleImportDatabase} 
              className="hidden" 
            />
          </label>
        </div>
      </div>

      <div className="bg-white p-8 rounded-xl shadow-md border border-red-100">
        <h2 className="text-xl font-bold text-red-600 mb-4 flex items-center gap-2">
          <Trash2 />
          Danger Zone
        </h2>
        <p className="text-gray-600 mb-6">
          This action will permanently delete all sales records from this app's internal memory. 
          This cannot be undone. Only perform this if you are the Admin.
        </p>
        <button 
          onClick={handleClearDatabase}
          className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors font-medium shadow-lg shadow-red-200 w-full md:w-auto"
        >
          Reset Database
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex bg-gray-50 min-h-screen font-sans">
      {renderSidebar()}

      <main className="ml-64 flex-1 p-8 h-screen overflow-y-auto">
        <header className="flex justify-between items-center mb-8 sticky top-0 bg-gray-50/95 backdrop-blur-sm z-20 py-4 border-b border-gray-100">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {currentView === View.DASHBOARD && 'Dashboard'}
              {currentView === View.NEW_SALE && 'New Sale Entry'}
              {currentView === View.REPORTS && 'Reports & Analytics'}
              {currentView === View.SETTINGS && 'Admin Settings'}
              {currentView === View.INVENTORY && 'Inventory Stock Management'}
            </h1>
            <p className="text-gray-500 text-sm mt-1">{today}</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg font-medium border border-indigo-100 shadow-sm">
               Cash in Hand: ${totalRevenue.toFixed(2)}
            </div>
          </div>
        </header>

        {currentView === View.DASHBOARD && renderDashboard()}
        {currentView === View.NEW_SALE && renderNewSale()}
        {currentView === View.REPORTS && renderReports()}
        {currentView === View.SETTINGS && renderSettings()}
        {currentView === View.INVENTORY && renderInventory()}
      </main>

      {selectedInvoice && (
        <InvoiceModal 
          sale={selectedInvoice} 
          onClose={() => setSelectedInvoice(null)} 
        />
      )}
    </div>
  );
}

export default App;