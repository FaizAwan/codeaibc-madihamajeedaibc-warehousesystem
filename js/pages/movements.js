var MovementsPage = (function () {
  function render(root, user) {
    var items = Store.list('items', user.tenantId).filter(function (i) { return i.active; });
    var warehouses = Store.list('warehouses', user.tenantId).filter(function (w) { return w.active; });
    var suppliers = Store.list('suppliers', user.tenantId).filter(function (s) { return s.active; });

    var itemOpts = items.map(function (i) { return '<option value="' + i.id + '">' + UI.esc(i.sku + ' – ' + i.name) + '</option>'; }).join('');
    var whOpts = warehouses.map(function (w) { return '<option value="' + w.id + '">' + UI.esc(w.name) + '</option>'; }).join('');
    var supOpts = suppliers.map(function (s) { return '<option value="' + s.id + '">' + UI.esc(s.name) + '</option>'; }).join('');

    root.innerHTML =
      '<h1>Stock in and out</h1>' +
      '<p class="hint">Movements are permanent. To correct a mistake, record a new movement.</p>' +
      '<div class="form-panel"><h2>New movement</h2>' +
        '<form id="mvForm" novalidate><div class="form-grid">' +
          '<div class="field"><label for="mvType">Type *</label><select id="mvType"><option value="in">Stock in (from supplier)</option><option value="out">Stock out (issue)</option></select></div>' +
          '<div class="field"><label for="mvItem">Item *</label><select id="mvItem"><option value="">Choose item</option>' + itemOpts + '</select><p class="error" id="mvItemErr" role="alert"></p></div>' +
          '<div class="field"><label for="mvWh">Warehouse *</label><select id="mvWh"><option value="">Choose warehouse</option>' + whOpts + '</select><p class="error" id="mvWhErr" role="alert"></p></div>' +
          '<div class="field" id="supField"><label for="mvSup">Supplier</label><select id="mvSup"><option value="">None</option>' + supOpts + '</select></div>' +
          '<div class="field"><label for="mvQty">Quantity *</label><input id="mvQty" type="number" min="1" step="1"><p class="error" id="mvQtyErr" role="alert"></p></div>' +
          '<div class="field"><label for="mvDate">Date *</label><input id="mvDate" type="date"></div>' +
          '<div class="field"><label for="mvRef">Reference</label><input id="mvRef" type="text"></div>' +
        '</div><div class="actions"><button type="submit" class="btn btn-primary">Record movement</button></div></form></div>' +
      '<h2>History</h2>' +
      '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Type</th><th>Item</th><th>Warehouse</th><th>Qty</th><th>Reference</th></tr></thead><tbody id="mvRows"></tbody></table></div>';

    document.getElementById('mvDate').value = new Date().toISOString().slice(0, 10);
    document.getElementById('mvType').addEventListener('change', function () {
      document.getElementById('supField').hidden = this.value !== 'in';
    });
    document.getElementById('mvForm').addEventListener('submit', function (e) {
      e.preventDefault();
      save(user, root);
    });
    drawHistory(user);
  }

  function drawHistory(user) {
    var tbody = document.getElementById('mvRows');
    var items = Store.list('items', user.tenantId);
    var whs = Store.list('warehouses', user.tenantId);
    var list = Store.list('movements', user.tenantId).slice().reverse();
    if (!list.length) { tbody.innerHTML = '<tr><td colspan="6" class="empty">No movements yet.</td></tr>'; return; }
    tbody.innerHTML = list.map(function (m) {
      var item = items.find(function (i) { return i.id === m.itemId; });
      var wh = whs.find(function (w) { return w.id === m.warehouseId; });
      return '<tr><td>' + UI.esc(m.date) + '</td><td>' + (m.type === 'in' ? 'Stock in' : 'Stock out') + '</td>' +
        '<td>' + UI.esc(item ? item.name : '—') + '</td><td>' + UI.esc(wh ? wh.name : '—') + '</td>' +
        '<td>' + (m.signedQty > 0 ? '+' : '') + m.signedQty + '</td><td>' + UI.esc(m.reference) + '</td></tr>';
    }).join('');
  }

  function save(user, root) {
    var type = document.getElementById('mvType').value;
    var itemId = document.getElementById('mvItem').value;
    var whId = document.getElementById('mvWh').value;
    var qty = parseInt(document.getElementById('mvQty').value, 10);
    var date = document.getElementById('mvDate').value;
    var ref = document.getElementById('mvRef').value.trim();
    var supId = document.getElementById('mvSup').value;

    document.getElementById('mvItemErr').textContent = itemId ? '' : 'Choose an item.';
    document.getElementById('mvWhErr').textContent = whId ? '' : 'Choose a warehouse.';
    document.getElementById('mvQtyErr').textContent = qty > 0 ? '' : 'Quantity must be a whole number above 0.';
    if (!itemId || !whId || !(qty > 0)) return;

    // Rule: stock out cannot take stock below zero
    if (type === 'out') {
      var available = Stock.qty(user.tenantId, itemId, whId);
      if (qty > available) {
        document.getElementById('mvQtyErr').textContent = 'Not enough stock. Available: ' + available + '.';
        return;
      }
    }

    Store.add('movements', {
      tenantId: user.tenantId, type: type, itemId: itemId, warehouseId: whId,
      supplierId: type === 'in' ? supId : '', signedQty: type === 'in' ? qty : -qty,
      date: date, reference: ref
    });
    UI.toast('Movement recorded.', 'ok');
    render(root, user);
  }

  return { render: render };
})();