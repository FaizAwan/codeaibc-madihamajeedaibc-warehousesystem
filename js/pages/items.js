// Items page: add, edit, search and deactivate items.
// Fixes: form fields now have ids that match the save logic, and save
// validates input and shows clear success or error messages.
(function () {
  var editingId = null;

  function field(id, label, type, extra) {
    extra = extra || '';
    return (
      '<div class="field">' +
        '<label for="' + id + '">' + label + '</label>' +
        '<input id="' + id + '" type="' + (type || 'text') + '" ' + extra + '>' +
        '<small class="error" id="' + id + 'Err" aria-live="polite"></small>' +
      '</div>'
    );
  }

  function renderItems() {
    var root = document.getElementById('pageRoot');
    if (!root) return;
    root.innerHTML =
      '<div class="card">' +
        '<h2 id="itemFormTitle">Add item</h2>' +
        '<form id="itemForm" class="form-grid" novalidate>' +
          field('itemSku', 'SKU *', 'text', 'maxlength="40" required') +
          field('itemName', 'Name *', 'text', 'maxlength="120" required') +
          field('itemCategory', 'Category', 'text', 'maxlength="60"') +
          field('itemUnit', 'Unit of measure', 'text', 'maxlength="20" placeholder="pcs, kg, box"') +
          field('itemCost', 'Unit cost', 'number', 'min="0" step="0.01"') +
          field('itemPrice', 'Selling price', 'number', 'min="0" step="0.01"') +
          field('itemReorder', 'Reorder level', 'number', 'min="0" step="1"') +
          '<div class="field field-wide">' +
            '<label for="itemDesc">Description</label>' +
            '<textarea id="itemDesc" rows="2" maxlength="300"></textarea>' +
          '</div>' +
        '</form>' +
        '<p class="hint">Fields marked * are required. Items used in stock movements are deactivated, not deleted.</p>' +
        '<div class="actions">' +
          '<button class="btn btn-primary" id="itemSave" type="button">Save item</button>' +
          '<button class="btn btn-ghost" id="itemCancel" type="button" hidden>Cancel edit</button>' +
        '</div>' +
        '<p id="itemResult" class="result" role="status" aria-live="polite"></p>' +
      '</div>' +
      '<div class="card">' +
        '<div class="toolbar">' +
          '<label class="sr-only" for="itemSearch">Search items</label>' +
          '<input id="itemSearch" type="search" placeholder="Search by SKU or name">' +
        '</div>' +
        '<div class="table-wrap"><table>' +
          '<thead><tr><th>SKU</th><th>Name</th><th>Category</th><th>Cost</th><th>Price</th><th>Reorder</th><th>Status</th><th></th></tr></thead>' +
          '<tbody id="itemRows"></tbody>' +
        '</table></div>' +
      '</div>';

    document.getElementById('itemSave').addEventListener('click', save);
    document.getElementById('itemCancel').addEventListener('click', cancelEdit);
    document.getElementById('itemSearch').addEventListener('input', drawRows);
    drawRows();
  }

  function setFieldError(id, msg) {
    var input = document.getElementById(id);
    var err = document.getElementById(id + 'Err');
    if (err) err.textContent = msg || '';
    if (input) {
      if (msg) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
  }

  function setResult(msg, ok) {
    var r = document.getElementById('itemResult');
    if (!r) return;
    r.textContent = msg || '';
    r.className = 'result' + (msg ? (ok ? ' ok' : ' bad') : '');
  }

  // Validates the form. Returns the cleaned item object, or null if invalid.
  function chk() {
    var sku = document.getElementById('itemSku').value.trim();
    var name = document.getElementById('itemName').value.trim();
    var cost = document.getElementById('itemCost').value;
    var price = document.getElementById('itemPrice').value;
    var reorder = document.getElementById('itemReorder').value;
    var ok = true;

    setFieldError('itemSku', '');
    setFieldError('itemName', '');
    setFieldError('itemCost', '');
    setFieldError('itemPrice', '');
    setFieldError('itemReorder', '');

    if (!sku) { setFieldError('itemSku', 'SKU is required.'); ok = false; }
    if (!name) { setFieldError('itemName', 'Name is required.'); ok = false; }
    if (cost !== '' && (isNaN(Number(cost)) || Number(cost) < 0)) {
      setFieldError('itemCost', 'Enter a number of 0 or more.'); ok = false;
    }
    if (price !== '' && (isNaN(Number(price)) || Number(price) < 0)) {
      setFieldError('itemPrice', 'Enter a number of 0 or more.'); ok = false;
    }
    if (reorder !== '' && (isNaN(Number(reorder)) || Number(reorder) < 0)) {
      setFieldError('itemReorder', 'Enter a number of 0 or more.'); ok = false;
    }

    if (!ok) return null;

    return {
      sku: sku,
      name: name,
      category: document.getElementById('itemCategory').value.trim(),
      unit: document.getElementById('itemUnit').value.trim(),
      cost: cost === '' ? 0 : Number(cost),
      price: price === '' ? 0 : Number(price),
      reorder: reorder === '' ? 0 : Number(reorder),
      description: document.getElementById('itemDesc').value.trim(),
      active: true
    };
  }

  function clearForm() {
    ['itemSku', 'itemName', 'itemCategory', 'itemUnit', 'itemCost',
     'itemPrice', 'itemReorder', 'itemDesc'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = '';
      setFieldError(id, '');
    });
  }

  function cancelEdit() {
    editingId = null;
    clearForm();
    document.getElementById('itemFormTitle').textContent = 'Add item';
    document.getElementById('itemSave').textContent = 'Save item';
    document.getElementById('itemCancel').hidden = true;
    setResult('', true);
  }

  function startEdit(id) {
    var item = store.load('items').find(function (x) { return x.id === id; });
    if (!item) return;
    editingId = id;
    document.getElementById('itemSku').value = item.sku || '';
    document.getElementById('itemName').value = item.name || '';
    document.getElementById('itemCategory').value = item.category || '';
    document.getElementById('itemUnit').value = item.unit || '';
    document.getElementById('itemCost').value = item.cost != null ? item.cost : '';
    document.getElementById('itemPrice').value = item.price != null ? item.price : '';
    document.getElementById('itemReorder').value = item.reorder != null ? item.reorder : '';
    document.getElementById('itemDesc').value = item.description || '';
    document.getElementById('itemFormTitle').textContent = 'Edit item';
    document.getElementById('itemSave').textContent = 'Update item';
    document.getElementById('itemCancel').hidden = false;
    document.getElementById('itemSku').focus();
  }

  function save() {
    var btn = document.getElementById('itemSave');
    var data = chk();
    if (!data) {
      setResult('Please fix the highlighted fields.', false);
      return;
    }

    // Prevent duplicate SKUs among active items.
    var dup = store.load('items').find(function (x) {
      return x.active !== false && x.sku.toLowerCase() === data.sku.toLowerCase() && x.id !== editingId;
    });
    if (dup) {
      setFieldError('itemSku', 'This SKU already exists.');
      setResult('SKU must be unique.', false);
      return;
    }

    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    try {
      if (editingId) {
        store.update('items', editingId, data);
        ui.toast('Item updated.');
        setResult('Item updated successfully.', true);
      } else {
        store.add('items', data);
        ui.toast('Item saved.');
        setResult('Item saved successfully.', true);
      }
      cancelEdit();
      setResult('Item saved successfully.', true);
      drawRows();
      if (window.app && typeof app.render === 'function') app.render();
    } catch (e) {
      setResult('Could not save the item. Please try again.', false);
    } finally {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
    }
  }

  function deactivate(id) {
    ui.confirmBox('Deactivate this item? It will stay in history but be hidden from new movements.', function () {
      store.update('items', id, { active: false });
      ui.toast('Item deactivated.');
      drawRows();
    });
  }

  function drawRows() {
    var body = document.getElementById('itemRows');
    if (!body) return;
    var q = (document.getElementById('itemSearch').value || '').toLowerCase().trim();
    var items = store.load('items').filter(function (x) {
      return !q || x.sku.toLowerCase().indexOf(q) > -1 || x.name.toLowerCase().indexOf(q) > -1;
    });

    if (!items.length) {
      body.innerHTML = '<tr><td colspan="8" class="empty">No items yet. Add your first item above.</td></tr>';
      return;
    }

    body.innerHTML = items.map(function (x) {
      var status = x.active === false
        ? '<span class="pill">Inactive</span>'
        : '<span class="pill">Active</span>';
      return '<tr>' +
        '<td>' + ui.esc(x.sku) + '</td>' +
        '<td>' + ui.esc(x.name) + '</td>' +
        '<td>' + ui.esc(x.category || '') + '</td>' +
        '<td>' + Number(x.cost || 0).toFixed(2) + '</td>' +
        '<td>' + Number(x.price || 0).toFixed(2) + '</td>' +
        '<td>' + Number(x.reorder || 0) + '</td>' +
        '<td>' + status + '</td>' +
        '<td class="row-actions">' +
          '<button class="btn btn-ghost btn-sm" type="button" data-edit="' + x.id + '">Edit</button> ' +
          (x.active === false ? '' :
            '<button class="btn btn-danger btn-sm" type="button" data-del="' + x.id + '">Deactivate</button>') +
        '</td>' +
      '</tr>';
    }).join('');

    body.querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () { startEdit(b.getAttribute('data-edit')); });
    });
    body.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () { deactivate(b.getAttribute('data-del')); });
    });
  }

  window.renderItems = renderItems;
  window.itemsPage = { renderItems: renderItems, field: field, drawRows: drawRows, startEdit: startEdit, save: save, chk: chk, deactivate: deactivate };
})();