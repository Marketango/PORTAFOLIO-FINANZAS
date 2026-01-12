import React, { useState, useEffect } from 'react';
import { Asset, AssetType, Transaction, Currency } from '../types';
import { formatCurrency, calculateCDTReturn } from '../utils/financials';

// --- Form A: Create or Edit Asset ---
interface NewAssetFormProps {
    onSubmit: (asset: Omit<Asset, 'id' | 'avgPriceOriginal' | 'avgPriceCOP' | 'quantity'>) => void;
    initialData?: Asset | null;
    onCancel?: () => void;
}

export const NewAssetForm: React.FC<NewAssetFormProps> = ({ onSubmit, initialData, onCancel }) => {
    const [ticker, setTicker] = useState('');
    const [name, setName] = useState('');
    const [type, setType] = useState<AssetType>(AssetType.STOCK);
    const [currency, setCurrency] = useState<Currency>('USD');
    
    // CDT Specifics
    const [cdtTerm, setCdtTerm] = useState<number>(0);
    const [cdtRate, setCdtRate] = useState<number>(0);

    // Sync with initialData for Edit Mode
    useEffect(() => {
        if (initialData) {
            setTicker(initialData.ticker);
            setName(initialData.name);
            setType(initialData.type);
            setCurrency(initialData.currency);
            setCdtTerm(initialData.cdtTerm || 0);
            setCdtRate(initialData.cdtRate || 0);
        } else {
            // Reset to defaults if switching back to create mode
            setTicker('');
            setName('');
            setType(AssetType.STOCK);
            setCurrency('USD');
            setCdtTerm(0);
            setCdtRate(0);
        }
    }, [initialData]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        const newAssetData: any = { ticker: ticker.toUpperCase(), name, type, currency };
        
        if (type === AssetType.FIXED_INCOME) {
            newAssetData.cdtTerm = cdtTerm;
            newAssetData.cdtRate = cdtRate;
        }

        onSubmit(newAssetData);
        
        if (!initialData) {
            // Only reset if creating new. If editing, we might want to keep values or the parent will handle closing.
            setTicker('');
            setName('');
            setCdtTerm(0);
            setCdtRate(0);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 relative">
             <div className="flex justify-between items-center border-b border-slate-700 pb-2 mb-4">
                <h3 className="text-lg font-medium text-emerald-400">
                    {initialData ? 'Editar Activo' : '1. Crear Nuevo Activo'}
                </h3>
                {initialData && onCancel && (
                    <button type="button" onClick={onCancel} className="text-xs text-slate-400 hover:text-white underline">
                        Cancelar
                    </button>
                )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Ticker / Símbolo</label>
                    <input required type="text" value={ticker} onChange={e => setTicker(e.target.value)} 
                        placeholder="Ej: AAPL, CDT-01, VOO"
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-1 focus:ring-emerald-500 outline-none" />
                </div>
                <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Nombre Descriptivo</label>
                    <input required type="text" value={name} onChange={e => setName(e.target.value)} 
                        placeholder="Ej: Apple Inc, S&P 500 ETF"
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-1 focus:ring-emerald-500 outline-none" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Tipo de Activo</label>
                    <select value={type} onChange={e => setType(e.target.value as AssetType)}
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-1 focus:ring-emerald-500 outline-none appearance-none">
                        {Object.values(AssetType).map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Moneda Base</label>
                    <div className="flex space-x-2">
                        {(['USD', 'COP'] as Currency[]).map((c) => (
                            <button key={c} type="button" onClick={() => setCurrency(c)}
                                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${currency === c ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-400 hover:bg-slate-600'}`}>
                                {c}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* CDT Specific Fields */}
            {type === AssetType.FIXED_INCOME && (
                 <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700/50 grid grid-cols-2 gap-4 animate-fade-in">
                    <div>
                        <label className="block text-xs font-medium text-emerald-400 mb-1">Plazo (Meses)</label>
                        <input type="number" min="1" required value={cdtTerm || ''} onChange={e => setCdtTerm(parseFloat(e.target.value))}
                            placeholder="Ej: 12"
                            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-1 focus:ring-emerald-500 outline-none font-mono" />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-emerald-400 mb-1">Tasa E.A. (%)</label>
                        <input type="number" min="0" step="0.01" required value={cdtRate || ''} onChange={e => setCdtRate(parseFloat(e.target.value))}
                            placeholder="Ej: 11.5"
                            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-1 focus:ring-emerald-500 outline-none font-mono" />
                    </div>
                 </div>
            )}
            
            <button type="submit" className={`w-full text-white font-bold py-2.5 rounded-lg transition-colors mt-4 shadow-lg ${initialData ? 'bg-orange-600 hover:bg-orange-500 shadow-orange-900/20' : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20'}`}>
                {initialData ? 'Actualizar Activo' : 'Guardar Activo'}
            </button>
        </form>
    );
};


// --- Form B: Register Transaction ---
interface TransactionFormProps {
    assets: Asset[];
    onSubmit: (tx: Omit<Transaction, 'id' | 'totalCOP' | 'assetId'>, assetId: string) => void;
    initialData?: Transaction | null;
    onCancel?: () => void;
}

export const TransactionForm: React.FC<TransactionFormProps> = ({ assets, onSubmit, initialData, onCancel }) => {
    const [selectedAssetId, setSelectedAssetId] = useState<string>(assets[0]?.id || '');
    const [txType, setTxType] = useState<'BUY' | 'SELL'>('BUY');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [quantity, setQuantity] = useState<number>(0);
    const [price, setPrice] = useState<number>(0);
    const [trm, setTrm] = useState<number>(1);
    const [platform, setPlatform] = useState<string>('');

    // Pre-fill on Edit Mode
    useEffect(() => {
        if (initialData) {
            setSelectedAssetId(initialData.assetId);
            setTxType(initialData.type);
            setDate(initialData.date);
            setQuantity(initialData.quantity);
            setPrice(initialData.pricePerUnit);
            setTrm(initialData.trm);
            setPlatform(initialData.platform);
        } else {
            // Defaults
            setQuantity(0);
            setPrice(0);
            // Don't reset date to today necessarily
            if (assets.length > 0 && !selectedAssetId) setSelectedAssetId(assets[0].id);
        }
    }, [initialData, assets]);

    const selectedAsset = assets.find(a => a.id === selectedAssetId);

    // Reset or Set TRM logic
    useEffect(() => {
        if (selectedAsset) {
            if (selectedAsset.currency === 'COP') {
                setTrm(1);
            } else if (!initialData) {
                 // Only set default TRM if creating new, not editing
                setTrm(4000); 
            }
        }
    }, [selectedAssetId, assets, initialData]); 

    useEffect(() => {
        if (!selectedAssetId && assets.length > 0) {
            setSelectedAssetId(assets[0].id);
        }
    }, [assets]);

    const estimatedTotal = quantity * price * trm;
    
    // CDT Profit Calculation
    const cdtProjectedValue = (selectedAsset?.type === AssetType.FIXED_INCOME && selectedAsset.cdtRate && selectedAsset.cdtTerm && quantity > 0 && price > 0)
        ? calculateCDTReturn(quantity * price, selectedAsset.cdtRate, selectedAsset.cdtTerm)
        : null;
    
    const cdtProjectedProfit = cdtProjectedValue ? cdtProjectedValue - (quantity * price) : 0;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!selectedAssetId) return;

        onSubmit({
            type: txType,
            date,
            quantity,
            pricePerUnit: price,
            trm,
            platform: platform || 'N/A'
        }, selectedAssetId);

        if (!initialData) {
             // Reset fields only if creating
            setQuantity(0);
            setPrice(0);
            setPlatform('');
        }
    };

    if (assets.length === 0) {
        return <div className="p-4 bg-slate-900 rounded-lg text-slate-500 text-center text-sm border border-slate-700 border-dashed">Registra un activo arriba para empezar a operar.</div>;
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4 relative">
             <div className="flex justify-between items-center border-b border-slate-700 pb-2 mb-4">
                <h3 className="text-lg font-medium text-blue-400">
                    {initialData ? 'Editar Transacción' : '2. Registrar Transacción'}
                </h3>
                {initialData && onCancel && (
                    <button type="button" onClick={onCancel} className="text-xs text-slate-400 hover:text-white underline">
                        Cancelar
                    </button>
                )}
             </div>

             <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Seleccionar Activo</label>
                <select 
                    value={selectedAssetId} 
                    onChange={e => setSelectedAssetId(e.target.value)}
                    disabled={!!initialData} // Lock asset on edit mode to prevent confusion
                    className={`w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-1 focus:ring-blue-500 outline-none ${initialData ? 'opacity-50 cursor-not-allowed' : ''}`}>
                     {assets.map(a => (
                         <option key={a.id} value={a.id}>{a.ticker} - {a.name} ({a.currency})</option>
                     ))}
                </select>
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div>
                     <label className="block text-xs font-medium text-slate-400 mb-1">Operación</label>
                     <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-600">
                         <button type="button" onClick={() => setTxType('BUY')} className={`flex-1 py-1 text-xs font-bold rounded ${txType === 'BUY' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}>COMPRA</button>
                         <button type="button" onClick={() => setTxType('SELL')} className={`flex-1 py-1 text-xs font-bold rounded ${txType === 'SELL' ? 'bg-red-600 text-white' : 'text-slate-400'}`}>VENTA</button>
                     </div>
                </div>
                <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Fecha</label>
                    <input type="date" required value={date} onChange={e => setDate(e.target.value)}
                         className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-1 focus:ring-blue-500 outline-none text-sm" />
                </div>
             </div>
             
             <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Plataforma / App</label>
                <input type="text" value={platform} onChange={e => setPlatform(e.target.value)}
                    placeholder="Ej: Trii, Tyba, Bancolombia, Hapi"
                    className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-1 focus:ring-blue-500 outline-none" />
             </div>

             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Cantidad</label>
                    <input type="number" required min="0.000001" step="any" value={quantity || ''} onChange={e => setQuantity(parseFloat(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white font-mono focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Precio Unitario ({selectedAsset?.currency})</label>
                    <input type="number" required min="0" step="any" value={price || ''} onChange={e => setPrice(parseFloat(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white font-mono focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
                <div className={`${selectedAsset?.currency === 'COP' ? 'opacity-50' : ''}`}>
                    <label className="block text-xs font-medium text-slate-400 mb-1">TRM (COP/USD)</label>
                    <input type="number" required min="1" step="any" value={trm} onChange={e => setTrm(parseFloat(e.target.value))}
                        disabled={selectedAsset?.currency === 'COP'}
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white font-mono focus:ring-1 focus:ring-blue-500 outline-none disabled:cursor-not-allowed" />
                </div>
             </div>

            {/* CDT Feedback Card */}
            {cdtProjectedValue !== null && selectedAsset && (
                 <div className="bg-emerald-900/20 border border-emerald-800/50 p-3 rounded-lg flex flex-col space-y-1">
                    <span className="text-xs text-emerald-400 font-semibold uppercase tracking-wide">Proyección CDT ({selectedAsset.cdtTerm} meses @ {selectedAsset.cdtRate}% E.A.)</span>
                    <div className="flex justify-between items-end">
                        <span className="text-slate-400 text-xs">Rentabilidad Estimada:</span>
                        <span className="text-emerald-400 font-bold font-mono text-sm">+{formatCurrency(cdtProjectedProfit, selectedAsset.currency)}</span>
                    </div>
                    <div className="flex justify-between items-end">
                        <span className="text-slate-400 text-xs">Total al Vencimiento:</span>
                        <span className="text-white font-bold font-mono text-sm">{formatCurrency(cdtProjectedValue, selectedAsset.currency)}</span>
                    </div>
                 </div>
            )}

            {/* Realtime Feedback */}
             <div className="bg-slate-900 p-3 rounded-lg border border-slate-700 flex justify-between items-center">
                <span className="text-xs text-slate-400">Total Operación (Estimado):</span>
                <span className="text-lg font-bold text-white font-mono">{formatCurrency(estimatedTotal, 'COP')}</span>
             </div>

             <button type="submit" className={`w-full text-white font-bold py-2.5 rounded-lg transition-colors mt-2 shadow-lg ${initialData ? 'bg-orange-600 hover:bg-orange-500 shadow-orange-900/20' : 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/20'}`}>
                {initialData ? 'Actualizar Transacción' : 'Registrar Movimiento'}
            </button>
        </form>
    );
};