import React, { useMemo } from 'react';
import { Transaction, Asset, TransactionFilters } from '../types';
import { formatCurrency } from '../utils/financials';
import { Filter, Pencil } from 'lucide-react';

interface TransactionListProps {
  transactions: Transaction[];
  assets: Asset[];
  filters: TransactionFilters;
  onFilterChange: (filters: TransactionFilters) => void;
  onEditTransaction: (tx: Transaction) => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({ transactions, assets, filters, onFilterChange, onEditTransaction }) => {
  
  // Extract unique platforms for the filter dropdown
  const platforms = useMemo(() => {
    const allPlatforms = transactions.map(t => t.platform).filter(p => p && p.trim() !== '');
    return Array.from(new Set(allPlatforms)).sort();
  }, [transactions]);

  // Apply filters and sort
  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
        const matchesType = filters.type === 'ALL' || tx.type === filters.type;
        const matchesAsset = filters.assetId === '' || tx.assetId === filters.assetId;
        const matchesPlatform = filters.platform === '' || tx.platform === filters.platform;
        return matchesType && matchesAsset && matchesPlatform;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, filters]);

  const handleFilterChange = (key: keyof TransactionFilters, value: string) => {
      onFilterChange({ ...filters, [key]: value });
  };

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-lg overflow-hidden flex flex-col">
      
      {/* Header and Filters */}
      <div className="p-4 border-b border-slate-700 bg-slate-850 space-y-4">
        <div className="flex justify-between items-center">
            <h3 className="text-white font-semibold flex items-center">
                <Filter className="w-4 h-4 mr-2 text-emerald-500" />
                Historial de Transacciones
            </h3>
            <span className="text-xs text-slate-500 bg-slate-900 px-2 py-1 rounded border border-slate-700">
            {filteredTransactions.length} visibles
            </span>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
                <select 
                    value={filters.type}
                    onChange={(e) => handleFilterChange('type', e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white focus:ring-1 focus:ring-emerald-500 outline-none"
                >
                    <option value="ALL">Todas las Operaciones</option>
                    <option value="BUY">Solo Compras</option>
                    <option value="SELL">Solo Ventas</option>
                </select>
            </div>
            <div>
                <select 
                    value={filters.assetId}
                    onChange={(e) => handleFilterChange('assetId', e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white focus:ring-1 focus:ring-emerald-500 outline-none"
                >
                    <option value="">Todos los Activos</option>
                    {assets.map(a => (
                        <option key={a.id} value={a.id}>{a.ticker} - {a.name}</option>
                    ))}
                </select>
            </div>
            <div>
                 <select 
                    value={filters.platform}
                    onChange={(e) => handleFilterChange('platform', e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white focus:ring-1 focus:ring-emerald-500 outline-none"
                >
                    <option value="">Todas las Plataformas</option>
                    {platforms.map(p => (
                        <option key={p} value={p}>{p}</option>
                    ))}
                </select>
            </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-900 text-xs uppercase font-medium text-slate-500">
            <tr>
              <th className="px-6 py-4">Fecha</th>
              <th className="px-6 py-4">Tipo</th>
              <th className="px-6 py-4">Activo</th>
              <th className="px-6 py-4">Plataforma</th>
              <th className="px-6 py-4 text-right">Cantidad</th>
              <th className="px-6 py-4 text-right">Precio Unit.</th>
              <th className="px-6 py-4 text-right">TRM</th>
              <th className="px-6 py-4 text-right">Total (COP)</th>
              <th className="px-6 py-4 text-center">Editar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {filteredTransactions.map((tx) => {
              const asset = assets.find((a) => a.id === tx.assetId);
              const isBuy = tx.type === 'BUY';
              
              return (
                <tr key={tx.id} className="hover:bg-slate-750 transition-colors">
                  <td className="px-6 py-4 font-mono text-slate-400 whitespace-nowrap">{tx.date}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        isBuy
                          ? 'bg-emerald-900/30 text-emerald-400 border-emerald-800'
                          : 'bg-red-900/30 text-red-400 border-red-800'
                      }`}
                    >
                      {isBuy ? 'COMPRA' : 'VENTA'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                        <span className="text-white font-medium">{asset ? asset.ticker : 'Desconocido'}</span>
                        <span className="text-xs text-slate-500">{asset?.currency || '-'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 rounded bg-slate-800 border border-slate-600 text-xs text-slate-300">
                        {tx.platform || 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-white">
                    {tx.quantity.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-slate-300">
                    {formatCurrency(tx.pricePerUnit, asset?.currency || 'USD')}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-slate-400">
                     {asset?.currency === 'USD' ? formatCurrency(tx.trm, 'COP') : '1.00'}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-slate-300">
                    {formatCurrency(tx.totalCOP, 'COP')}
                  </td>
                  <td className="px-6 py-4 text-center">
                      <button 
                        onClick={() => onEditTransaction(tx)}
                        className="p-1.5 hover:bg-slate-600 rounded-lg text-slate-400 hover:text-white transition-colors"
                        title="Editar Transacción"
                      >
                         <Pencil className="w-4 h-4" />
                      </button>
                  </td>
                </tr>
              );
            })}
             {filteredTransactions.length === 0 && (
                <tr>
                    <td colSpan={9} className="px-6 py-12 text-center text-slate-500 italic">
                        No hay movimientos registrados que coincidan con los filtros.
                    </td>
                </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};