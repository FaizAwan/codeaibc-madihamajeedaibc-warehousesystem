// Stock calculations and the rule that stock can never go below zero.
var Stock = (function () {
  // Current quantity of an item in a warehouse, computed from all movements
  function qty(tenantId, itemId, warehouseId) {
    return Store.list('movements', tenantId).reduce(function (sum, m) {
      if (m.itemId !== itemId) return sum;
      if (m.warehouseId === warehouseId) sum += m.signedQty;
      return sum;
    }, 0);
  }
  // Total quantity of an item across all warehouses
  function totalQty(tenantId, itemId) {
    return Store.list('movements', tenantId).reduce(function (sum, m) {
      return m.itemId === itemId ? sum + m.signedQty : sum;
    }, 0);
  }
  function lowStockItems(tenantId) {
    return Store.list('items', tenantId).filter(function (i) {
      return i.active && totalQty(tenantId, i.id) <= i.reorderLevel;
    });
  }
  return { qty: qty, totalQty: totalQty, lowStockItems: lowStockItems };
})();