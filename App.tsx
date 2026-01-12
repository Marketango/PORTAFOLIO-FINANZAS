import React, { useState, useEffect } from 'react';
import { Asset, Transaction, TransactionFilters } from './types';
import { INITIAL_ASSETS, INITIAL_TRANSACTIONS } from './constants';
import { calculateNewWAC, recalculateAssetFromHistory } from './utils/financials';
import { Dashboard } from './components/Dashboard';
import { NewAssetForm, TransactionForm } from './components/AssetForms';
import { TransactionList } from './components/TransactionList';
import { PieChart, List, Wallet } from 'lucide-react';

function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'records'>('dashboard');
  
  // --- Persistence Logic: Load Initial State ---
  const [assets, setAssets] = useState<Asset[]>(() => {
    const saved = localStorage.getItem('portfolio_assets');
    return saved ? JSON.parse(saved) : INITIAL_ASSETS;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('portfolio_transactions');
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  // --- Filter State Persistence ---
  const [txFilters, setTxFilters] = useState<TransactionFilters>({
    type: 'ALL',
    assetId: '',
    platform: ''
  });

  // --- Persistence Logic: Save on Change ---
  useEffect(() => {
    localStorage.setItem('portfolio_assets', JSON.stringify(assets));
  }, [assets]);

  useEffect(() => {
    localStorage.setItem('portfolio_transactions', JSON.stringify(transactions));
  }, [transactions]);


  // --- Asset Management ---
  const handleSaveAsset = (assetData: Omit<Asset, 'id' | 'avgPriceOriginal' | 'avgPriceCOP' | 'quantity'>) => {
    if (editingAsset) {
      const updatedAssets = assets.map(a => 
        a.id === editingAsset.id 
          ? { ...a, ...assetData } 
          : a
      );
      setAssets(updatedAssets);
      setEditingAsset(null);
      alert(`Activo ${assetData.ticker} actualizado.`);
    } else {
      const newAsset: Asset = {
        ...assetData,
        id: Date.now().toString(),
        quantity: 0,
        avgPriceOriginal: 0,
        avgPriceCOP: 0
      };
      setAssets([...assets, newAsset]);
      alert(`Activo ${newAsset.ticker} creado exitosamente.`);
    }
  };

  const handleEditRequest = (asset: Asset) => {
    setEditingAsset(asset);
    setEditingTransaction(null); // Clear other mode
    setActiveTab('records');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditTransactionRequest = (tx: Transaction) => {
    setEditingTransaction(tx);
    setEditingAsset(null); // Clear other mode
    setActiveTab('records');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingAsset(null);
    setEditingTransaction(null);
  };

  // --- Transaction Logic ---
  const handleTransactionSubmit = (txData: Omit<Transaction, 'id' | 'totalCOP' | 'assetId'>, assetId: string) => {
    
    if (editingTransaction) {
        // UPDATE Existing Transaction
        handleUpdateTransaction({
            ...editingTransaction,
            ...txData,
            totalCOP: txData.quantity * txData.pricePerUnit * txData.trm,
            assetId: assetId // Should match editingTransaction.assetId usually
        });
    } else {
        // CREATE New Transaction
        handleNewTransaction(txData, assetId);
    }
  };

  const handleNewTransaction = (txData: Omit<Transaction, 'id' | 'totalCOP' | 'assetId'>, assetId: string) => {
    const assetIndex = assets.findIndex(a => a.id === assetId);
    if (assetIndex === -1) return;

    const currentAsset = assets[assetIndex];
    const totalCOP = txData.quantity * txData.pricePerUnit * txData.trm;

    const newTransaction: Transaction = {
      ...txData,
      id: Date.now().toString(),
      assetId,
      totalCOP
    };

    // Incremental Update (WAC)
    let updatedAsset = { ...currentAsset };

    if (txData.type === 'BUY') {
      const { newAvgOriginal, newAvgCOP } = calculateNewWAC(
        currentAsset,
        txData.quantity,
        txData.pricePerUnit,
        txData.trm
      );
      updatedAsset.quantity += txData.quantity;
      updatedAsset.avgPriceOriginal = newAvgOriginal;
      updatedAsset.avgPriceCOP = newAvgCOP;
    } else {
      if (currentAsset.quantity < txData.quantity) {
        alert("Error: Cantidad insuficiente para vender.");
        return;
      }
      updatedAsset.quantity -= txData.quantity;
    }

    const newAssets = [...assets];
    newAssets[assetIndex] = updatedAsset;
    
    setAssets(newAssets);
    setTransactions([newTransaction, ...transactions]);
    setActiveTab('dashboard');
  };

  const handleUpdateTransaction = (updatedTx: Transaction) => {
      // 1. Update the transactions array
      const updatedTransactions = transactions.map(t => 
          t.id === updatedTx.id ? updatedTx : t
      );
      setTransactions(updatedTransactions);

      // 2. Recalculate Financials for the specific Asset (The Replay Strategy)
      const assetIndex = assets.findIndex(a => a.id === updatedTx.assetId);
      if (assetIndex === -1) return;
      
      const currentAsset = assets[assetIndex];
      const assetHistory = updatedTransactions.filter(t => t.assetId === updatedTx.assetId);
      
      // Heavy lifting done in utils to ensure math correctness
      const newFinancials = recalculateAssetFromHistory(currentAsset, assetHistory);

      const updatedAssets = [...assets];
      updatedAssets[assetIndex] = {
          ...currentAsset,
          ...newFinancials
      };

      setAssets(updatedAssets);
      setEditingTransaction(null);
      alert('Transacción actualizada y promedio ponderado recalculado.');
      setActiveTab('dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans selection:bg-emerald-500 selection:text-white">
      
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50 backdrop-blur-md bg-opacity-90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="bg-emerald-500 p-1.5 rounded-lg">
                <Wallet className="w-5 h-5 text-slate-900" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">Portfolio<span className="text-emerald-500">COP</span></h1>
          </div>
          
          <nav className="flex space-x-1">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'dashboard' 
                  ? 'bg-slate-800 text-emerald-400 shadow-sm ring-1 ring-slate-700' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <PieChart className="w-4 h-4" />
              <span>Dashboard</span>
            </button>
            <button
              onClick={() => setActiveTab('records')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'records' 
                  ? 'bg-slate-800 text-emerald-400 shadow-sm ring-1 ring-slate-700' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <List className="w-4 h-4" />
              <span>Registros</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        
        {activeTab === 'dashboard' ? (
          <Dashboard assets={assets} onEditAsset={handleEditRequest} />
        ) : (
          <div className="animate-fade-in space-y-8">
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
                   <NewAssetForm 
                      onSubmit={handleSaveAsset} 
                      initialData={editingAsset}
                      onCancel={handleCancelEdit}
                   />
                </div>
                <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
                   <TransactionForm 
                        assets={assets} 
                        onSubmit={handleTransactionSubmit} 
                        initialData={editingTransaction}
                        onCancel={handleCancelEdit}
                   />
                </div>
             </div>
             
             {/* Full Transaction History with Filters */}
             <TransactionList 
                transactions={transactions} 
                assets={assets} 
                filters={txFilters}
                onFilterChange={setTxFilters}
                onEditTransaction={handleEditTransactionRequest}
             />
          </div>
        )}

      </main>
    </div>
  );
}

export default App;