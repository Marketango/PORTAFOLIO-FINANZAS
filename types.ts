export type Currency = 'COP' | 'USD';

export enum AssetType {
  STOCK = 'Acción',
  ETF = 'ETF',
  BOND = 'Bono',
  INVESTMENT_FUND = 'Fondo de Inversión',
  FIDUCIA = 'Fiducia / Fondo Voluntario',
  FIXED_INCOME = 'Renta Fija / CDT',
  REAL_ESTATE = 'Inmueble'
}

export interface Asset {
  id: string;
  ticker: string; // Or Name
  name: string;
  type: AssetType;
  currency: Currency;
  quantity: number;
  
  // Financials
  avgPriceOriginal: number; // WAC in original currency (e.g., $400 USD)
  avgPriceCOP: number;      // WAC in COP (Cost Basis in COP / Quantity)
  
  // CDT Specifics (Optional)
  cdtTerm?: number; // Months
  cdtRate?: number; // Effective Annual Rate (%)
}

export interface Transaction {
  id: string;
  assetId: string;
  type: 'BUY' | 'SELL';
  date: string;
  quantity: number;
  pricePerUnit: number; // In original currency
  trm: number;          // Exchange rate at moment of transaction
  totalCOP: number;     // Calculated total
  platform: string;     // e.g., Trii, Tyba, Bancolombia
}

export interface PortfolioSummary {
  totalInvestedCOP: number;
  totalCurrentValueCOP: number; // Estimated based on market price (mocked) + Global TRM
  roi: number;
}

export interface TransactionFilters {
  type: 'ALL' | 'BUY' | 'SELL';
  assetId: string;
  platform: string;
}