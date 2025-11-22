// src/utils/pricing.ts

export const BASE_PRICE = 499; // ₹499
export const INCLUDED_COUNT = 20;
export const EXTRA_PRICE = 10; // ₹10
export const GST_RATE = 0.18; // 18%

export const calculatePricing = (selectedCount: number) => {
  // 1. Calculate Total (Inclusive)
  const extraCount = Math.max(0, selectedCount - INCLUDED_COUNT);
  const totalParams = BASE_PRICE + (extraCount * EXTRA_PRICE);
  
  // 2. Back-calculate GST
  // Formula: Total = Net * (1 + Rate)  =>  Net = Total / (1 + Rate)
  const netAmount = totalParams / (1 + GST_RATE);
  const taxAmount = totalParams - netAmount;

  return {
    total: totalParams,
    net: netAmount,
    tax: taxAmount,
    extraCount,
    itemCount: selectedCount
  };
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(amount);
};