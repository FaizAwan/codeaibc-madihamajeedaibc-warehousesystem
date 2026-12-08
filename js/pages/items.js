var ItemsPage = (function () {
  var editingId = null;

  function render(root, user) {
    editingId = null;
    root.innerHTML =
      '<h1>Items</h1>' +
      '<p class="hint">Items with movements are deactivated instead of deleted, so history is kept.</p>' +
      '<div class="form-panel"><h2 id="itemFormTitle">Add item</h2>' +
        '<form id="itemForm" novalidate><div class="form-grid">' +
          field('itemSku', 'SKU *', 'text') +
          field('itemName', 'Name *', 'text') +
          field('itemCategory', 'Category', 'text') +
          field('itemUnit', 'Unit (e.g. pcs, kg) *', 'text') +
          field('itemCost', 'Unit cost *', 'number') +
          field('itemPrice', 'Selling price', 'number') +
          field('itemReorder', 'Reorder level *', 'number') +
        '</div><div class="actions">' +
          '<button type="button" class="btn btn-ghost" id="itemCancel" hidden>Cancel</button>' +
          '<button type="submit" class="btn btn-primary" id="itemSave">Add item</button>' +
        '</div></form></div>' +
      '<div class="toolbar"><input type="search" id="itemSearch" placeholder="Search items" aria-label="Search items"></div>' +
      '<div class="table-wrap"><table><thead><tr><th>SKU</th><th>Name</th><th>Category</th><th>Unit cost</th><th>Reorder</th><th>Status</th><th>Actions</th></tr></thead><tbody id="itemRows"></tbody></table></div>';

    document.getElementById('itemForm').addEventListener('submit', function (e) { e.preventDefault(); save(user); });
    document.getElementById('itemCancel').addEventListener('click', function () { render(root, user); });
    document.getElementById('itemSearch').addEventListener('input', function () { drawRows(user, this.value); });
    drawRows(user, '');
  }

  function field(id, label, type) {
    return '<div class="field"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + type + '"><p class="error" id="' + id + 'Err" role="alert"></p></div>';
  }

  function drawRows(user, q) {
    var tbody = document.getElementById('itemRows');
    var list = Store.list('items', user.tenantId).filter(function (i) {
      var s = (q || '').toLowerCase();
      return !s || i.sku.toLowerCase().indexOf(s) !== -1 || i.name.toLowerCase().indexOf(s) !== -1;
    });
    if (!list.length) { tbody.innerHTML = '<tr><td colspan="7" class="empty">No items yet. Add your first item above.</td></tr>'; return; }
    tbody.innerHTML = list.map(function (i) {
      return '<tr><td>' + UI.esc(i.sku) + '</td><td>' + UI.esc(i.name) + '</td><td>' + UI.esc(i.category) + '</td><td>PKR ' + UI.esc(i.unitCost) + '</td><td>' + UI.esc(i.reorderLevel) + '</td>' +
        '<td><span class="pill ' + (i.active ? '' : 'inactive') + '">' + (i.active ? 'Active' : 'Inactive') + '</span></td>' +
        '<td><div class="row-actions"><button class="btn btn-ghost btn-sm" data-edit="' + i.id + '">Edit</button>' +
        (i.active ? '<button class="btn btn-danger btn-sm" data-deact="' + i.id + '">Deactivate</button>' : '') + '</div></td></tr>';
    }).join('');
    tbody.querySelectorAll('[data-edit]').forEach(function (b) { b.onclick = function () { startEdit(user, b.getAttribute('data-edit')); }; });
    tbody.querySelectorAll('[data-deact]').forEach(function (b) { b.onclick = function () { deactivate(user, b.getAttribute('data-deact')); }; });
  }

  function startEdit(user, id) {
    var i = Store.list('items', user.tenantId).find(function (x) { return x.id === id; });
    if (!i) return;
    editingId = id;
    document.getElementById('itemFormTitle').textContent = 'Edit item';
    document.getElementById('itemSave').textContent = 'Save changes';
    document.getElementById('itemCancel').hidden = false;
    document.getElementById('itemSku').value = i.sku;
    document.getElementById('itemName').value = i.name;
    document.getElementById('itemCategory').value = i.category;
    document.getElementById('itemUnit').value = i.unit;
    document.getElementById('itemCost').value = i.unitCost;
    document.getElementById('itemPrice').value = i.sellingPrice;
    document.getElementById('itemReorder').value = i.reorderLevel;
    document.getElementById('itemName').focus();
  }

  function save(user) {
    var v = {
      sku: document.getElementById('itemSku').value.trim(),
      name: document.getElementById('itemName').value.trim(),
      category: document.getElementById('itemCategory').value.trim(),
      unit: document.getElementById('itemUnit').value.trim(),
      unitCost: Number(document.getElementById('itemCost').value),
      sellingPrice: Number(document.getElementById('itemPrice').value || 0),
      reorderLevel: Number(document.getElementById('itemReorder').value)
    };
    var ok = true;
    function chk(id, cond, msg) { document.getElementById(id + 'Err').textContent = cond ? '' : msg; if (!cond) ok = false; }
    chk('itemSku', v.sku, 'SKU is required.');
    chk('itemName', v.name, 'Name is required.');
    chk('itemUnit', v.unit, 'Unit is required.');
    chk('itemCost', v.unitCost >= 0 && document.getElementById('itemCost').value !== '', 'Enter a cost of 0 or more.');
    chk('itemReorder', v.reorderLevel >= 0 && document.getElementById('itemReorder').value !== '', 'Enter a reorder level of 0 or more.');
    if (!ok) return;

    if (editingId) {
      Store.update('items', editingId, user.tenantId, v);
      UI.toast('Item updated.', 'ok');
    } else {
      Store.add('items', Object.assign({ tenantId: user.tenantId, active: true }, v));
      UI.toast('Item added.', 'ok');
    }
    render(document.getElementById('pageRoot'), user);
  }

  function deactivate(user, id) {
    UI.confirm('Deactivate item?', 'The item stays in history but is hidden from new stock movements.').then(function (yes) {
      if (!yes) return;
      Store.deactivate('items', id, user.tenantId);
      UI.toast('Item deactivated.', 'ok');
      drawRows(user, document.getElementById('itemSearch').value);
    });
  }

  return { render: render };
})();