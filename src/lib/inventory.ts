export function inventoryStatus(stock: number, threshold: number) {
  return stock === 0 ? "out" : stock <= threshold ? "low" : "healthy";
}

export function validInventory(stock: number, threshold: number) {
  return Number.isInteger(stock) && stock >= 0 && Number.isInteger(threshold) && threshold >= 0;
}