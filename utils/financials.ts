import { Asset, Transaction } from '../types';

/**
 * Calculates the new Weighted Average Cost (WAC) for an asset after a BUY transaction.
 * Handles double volatility (Original Currency Avg & COP Avg).
 */
export const calculateNewWAC = (
  currentAsset: Asset,
  purchaseQty: number,
  purchasePrice: number, // In original currency
  purchaseTRM: number
): { newAvgOriginal: number; newAvgCOP: number } => {
  
  const oldQty = currentAsset.quantity;
  const newQty = oldQty + purchaseQty;

  // 1. Calculate new Average in Original Currency
  // Formula: ((OldQty * OldAvg) + (NewQty * NewPrice)) / TotalQty
  const totalCostOriginal = (oldQty * currentAsset.avgPriceOriginal) + (purchaseQty * purchasePrice);
  const newAvgOriginal = totalCostOriginal / newQty;

  // 2. Calculate new Average in COP (Cost Basis)
  // Formula: ((OldQty * OldAvgCOP) + (NewQty * NewPrice * TRM)) / TotalQty
  const totalCostCOP = (oldQty * currentAsset.avgPriceCOP) + (purchaseQty * purchasePrice * purchaseTRM);
  const newAvgCOP = totalCostCOP / newQty;

  return {
    newAvgOriginal,
    newAvgCOP
  };
};

/**
 * Recalculates Asset Quantity and WAC from scratch based on transaction history.
 * Essential when editing past transactions to ensure data integrity.
 */
export const recalculateAssetFromHistory = (
  currentAsset: Asset,
  history: Transaction[]
): { quantity: number; avgPriceOriginal: number; avgPriceCOP: number } => {
  
  // Sort transactions by date ascending
  const sortedHistory = [...history].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let quantity = 0;
  let totalCostOriginal = 0; // Total accumulated cost in original currency
  let totalCostCOP = 0;      // Total accumulated cost in COP

  for (const tx of sortedHistory) {
    if (tx.type === 'BUY') {
      quantity += tx.quantity;
      totalCostOriginal += (tx.quantity * tx.pricePerUnit);
      totalCostCOP += (tx.quantity * tx.pricePerUnit * tx.trm);
    } else if (tx.type === 'SELL') {
      // On Sell, we remove the proportional cost. WAC does not change on Sell.
      // Avoid division by zero
      if (quantity > 0) {
        const avgOrig = totalCostOriginal / quantity;
        const avgCOP = totalCostCOP / quantity;
        
        totalCostOriginal -= (tx.quantity * avgOrig);
        totalCostCOP -= (tx.quantity * avgCOP);
      }
      quantity -= tx.quantity;
    }
  }

  // Prevent negative zeros or infinites
  if (quantity <= 0) {
    return { quantity: 0, avgPriceOriginal: 0, avgPriceCOP: 0 };
  }

  return {
    quantity,
    avgPriceOriginal: totalCostOriginal / quantity,
    avgPriceCOP: totalCostCOP / quantity
  };
};

/**
 * Calculates the estimated final value of a CDT.
 * Formula: Principal * (1 + Rate_EA)^(Months/12)
 */
export const calculateCDTReturn = (principal: number, rateEA: number, months: number): number => {
    if (!principal || !rateEA || !months) return 0;
    const rateDecimal = rateEA / 100;
    const timeInYears = months / 12;
    // Compound interest formula commonly used for EA rates
    return principal * Math.pow(1 + rateDecimal, timeInYears);
};

export const formatCurrency = (value: number, currency: 'COP' | 'USD') => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: currency,
    maximumFractionDigits: currency === 'COP' ? 0 : 2,
    minimumFractionDigits: currency === 'COP' ? 0 : 2,
  }).format(value);
};