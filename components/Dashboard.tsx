import React, { useMemo, useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Asset, AssetType } from '../types';
import { formatCurrency } from '../utils/financials';
import { COLORS } from '../constants';
import { Pencil } from 'lucide-react';

interface DashboardProps {
  assets: Asset[];
  onEditAsset: (asset: Asset) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ assets, onEditAsset }) => {
  
  // Persist Global TRM
  const [globalTRM, setGlobalTRM] = useState<number>(() => {
    const saved = localStorage.getItem('portfolio_global_trm');
    return saved ? parseFloat(saved) : 4200;
  });

  useEffect(() => {
    localStorage.setItem('portfolio_global_trm', globalTRM.toString());
  }, [globalTRM]);

  // Derived State: Calculate Portfolio Totals
  const portfolioData = useMemo(() => {
    let totalInvestedCOP = 0;
    
    // For allocation chart
    const allocationMap = new Map<string, number>();

    assets.forEach(asset => {
      const investedCOP = asset.quantity * asset.avgPriceCOP;
      totalInvestedCOP += investedCOP;

      // Allocation group by Type
      const currentAlloc = allocationMap.get(asset.type) || 0;
      allocationMap.set(asset.type, currentAlloc + investedCOP);
    });

    const chartData = Array.from(allocationMap.entries()).map(([name, value]) => ({
      name,
      value
    }));

    return { totalInvestedCOP, chartData };
  }, [assets]);

  // Simulated Current Market Value
  const estimatedCurrentValueCOP = useMemo(() => {
    return assets.reduce((acc, asset) => {
        let mockMarketPriceOriginal = 0;

        if (asset.type === AssetType.FIXED_INCOME) {
            mockMarketPriceOriginal = asset.avgPriceOriginal * 1.01; 
        } else {
             mockMarketPriceOriginal = asset.avgPriceOriginal * 1.05; 
        }
        
        let valueInCOP = 0;
        if (asset.currency === 'USD') {
            valueInCOP = asset.quantity * mockMarketPriceOriginal * globalTRM;
        } else {
            valueInCOP = asset.quantity * mockMarketPriceOriginal;
        }
        return acc + valueInCOP;
    }, 0);
  }, [assets, globalTRM]);

  const roi = portfolioData.totalInvestedCOP > 0 
    ? ((estimatedCurrentValueCOP - portfolioData.totalInvestedCOP) / portfolioData.totalInvestedCOP) * 100 
    : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Global TRM Control */}
      <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col sm:flex-row items-center justify-between shadow-lg">
        <div className="mb-2 sm:mb-0">
            <h3 className="text-emerald-400 font-semibold text-lg">Panel de Control</h3>
            <p className="text-slate-400 text-sm">Resumen global de inversiones</p>
        </div>
        <div className="flex items-center space-x-3">
            <label className="text-slate-300 text-sm font-medium">TRM Actual (Estimación):</label>
            <div className="relative">
                <span className="absolute left-3 top-2 text-slate-500">$</span>
                <input 
                    type="number" 
                    value={globalTRM}
                    onChange={(e) => setGlobalTRM(Number(e.target.value))}
                    className="bg-slate-900 text-white pl-6 pr-3 py-1.5 rounded-lg border border-slate-600 focus:border-emerald-500 focus:outline-none w-32 font-mono text-right"
                />
            </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
            <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">Costo Total Invertido</p>
            <p className="text-3xl font-bold text-white mt-2 font-mono">
                {formatCurrency(portfolioData.totalInvestedCOP, 'COP')}
            </p>
        </div>
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
            <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">Valor Mercado (Est.)</p>
            <p className="text-3xl font-bold text-white mt-2 font-mono">
                {formatCurrency(estimatedCurrentValueCOP, 'COP')}
            </p>
        </div>
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg relative overflow-hidden">
            <div className={`absolute right-0 top-0 h-full w-2 ${roi >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
            <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">Retorno (Est.)</p>
            <p className={`text-3xl font-bold mt-2 font-mono ${roi >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {roi > 0 ? '+' : ''}{roi.toFixed(2)}%
            </p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Assets Table (Takes 2 columns) */}
        <div className="lg:col-span-2 bg-slate-800 rounded-xl border border-slate-700 shadow-lg overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-700 bg-slate-850">
                <h3 className="text-white font-semibold">Mis Activos</h3>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                    <thead className="bg-slate-900 text-xs uppercase font-medium text-slate-500">
                        <tr>
                            <th className="px-6 py-4">Ticker / Activo</th>
                            <th className="px-6 py-4">Tipo</th>
                            <th className="px-6 py-4 text-right">Cant.</th>
                            <th className="px-6 py-4 text-right">Prom. Orig</th>
                            <th className="px-6 py-4 text-right">Prom. COP</th>
                            <th className="px-6 py-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700">
                        {assets.map((asset) => (
                            <tr key={asset.id} className="hover:bg-slate-750 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="flex flex-col">
                                        <span className="text-white font-bold">{asset.ticker}</span>
                                        <div className="flex flex-col text-xs text-slate-500">
                                            <span>{asset.name}</span>
                                            {asset.type === AssetType.FIXED_INCOME && asset.cdtRate && (
                                                <span className="text-emerald-500 font-mono mt-0.5">
                                                    {asset.cdtRate}% E.A. ({asset.cdtTerm}m)
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="px-2 py-1 bg-slate-700 rounded-full text-xs text-slate-300 whitespace-nowrap">
                                        {asset.type}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-right font-mono">{asset.quantity.toLocaleString()}</td>
                                <td className="px-6 py-4 text-right font-mono text-emerald-400">
                                    {formatCurrency(asset.avgPriceOriginal, asset.currency)}
                                </td>
                                <td className="px-6 py-4 text-right font-mono text-slate-400">
                                    {formatCurrency(asset.avgPriceCOP, 'COP')}
                                </td>
                                <td className="px-6 py-4 text-center">
                                    <button 
                                        onClick={() => onEditAsset(asset)}
                                        className="p-1.5 hover:bg-slate-600 rounded-lg text-slate-400 hover:text-white transition-colors"
                                        title="Editar Activo"
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {assets.length === 0 && (
                             <tr>
                                <td colSpan={6} className="px-6 py-8 text-center text-slate-500 italic">
                                    No hay activos registrados. Ve a la pestaña "Registros".
                                </td>
                             </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>

        {/* Chart (Takes 1 column) */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-lg p-4 flex flex-col">
             <div className="mb-4">
                <h3 className="text-white font-semibold">Diversificación (COP)</h3>
            </div>
            <div className="h-64 w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={portfolioData.chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            labelLine={true}
                        >
                            {portfolioData.chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#f1f5f9' }}
                            itemStyle={{ color: '#f1f5f9' }}
                            formatter={(value: number) => formatCurrency(value, 'COP')}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>

      </div>
    </div>
  );
};