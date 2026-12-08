// Items module: create, edit, search, and deactivate inventory items.
// Storage goes through js/store.js; messages through js/ui.js.

const ITEM_CATEGORIES = ['General', 'Electronics', 'Clothing', 'Food', 'Stationery', 'Hardware', 'Other'];
const ITEM_UNITS = ['pcs', 'kg', 'g', 'litre', 'ml', 'box', 'pack', 'metre'];

let editingId = null;   // id of the item being edited, or null when creating
let saving = false;     // guards against double submit

// Builds one labelled form field with a linked error slot.
function field(id, label, control, hint) {
  const hintHtml = hint ? `<small class="hint" id="${id}Hint">${hint}</small>` : '';
  return `
    <div class="field">
      <label for="${id}">${label}</label>
      ${control}
      ${hintHtml}
      <small class="error" id="${id}Err" aria-live="polite"></small>
    </div>`;
}

// Renders the items page into #pageRoot and wires the events.
function renderItems() {
  const root = document.getElementById('pageRoot');
  const catOptions = ITEM_CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('');
  const unitOptions = ITEM_UNITS.map(u => `<option value="${u}">${u}</option>`).join('');

  root.innerHTML = `
    <div class="page-head">
      <h1>Items</h1>
    </div>

    <section class="card" aria-labelledby="itemFormTitle">
      <h2 id="itemFormTitle">Add item</h2>
      <p class="hint">Fields marked <span aria-hidden="true">*</span> are required. SKU must be unique.</p>

      <form id="itemForm" class="form-grid" novalidate>
        ${field('itemSku', 'SKU <span aria-hidden="true">*</span>',
          '<input id="itemSku" type="text" maxlength="30" autocomplete="off" required>',
          'Unique code, for example ELC-001.')}
        ${field('itemName', 'Name <span aria-hidden="true">*</span>',
          '<input id="itemName" type="text" maxlength="80" autocomplete="off" required>',
          '2 to 80 characters.')}
        ${field('itemCategory', 'Category',
          `<select id="itemCategory">${catOptions}</select>`)}
        ${field('itemUnit', 'Unit',
          `<select id="itemUnit">${unitOptions}</select>`)}
        ${field('itemCost', 'Unit cost',
          '<input id="itemCost" type="number" min="0" step="0.01" inputmode="decimal">',
          'Optional. 0 or more.')}
        ${field('itemPrice', 'Selling price',
          '<input id="itemPrice" type="number" min="0" step="0.01" inputmode="decimal">',
          'Optional. 0 or more.')}
        ${field('itemReorder', 'Reorder level',
          '<input id="itemReorder" type="number" min="0" step="1" inputmode="numeric">',
          'Alert when stock falls to this level or below.')}
        ${field('itemDesc', 'Description',
          '<textarea id="itemDesc" rows="2" maxlength="300"></textarea>')}
        <div class="actions" style="grid-column:1/-1">
          <button type="submit" class="btn btn-primary" id="itemSave">Save item</button>
          <button type="button" class="btn btn-ghost" id="itemCancel" hidden>Cancel edit</button>
        </div>
        <p id="itemResult" class="result" role="status" aria-live="polite"></p>
      </form>
    </section>

    <section class="card" aria-labelledby="itemListTitle">
      <div class="toolbar">
        <h2 id="itemListTitle">All items</h2>
        <label class="sr-only" for="itemSearch">Search items</label>
        <input id="itemSearch" type="search" placeholder="Search by SKU, name or category">
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>SKU</th><th>Name</th><th>Category</th><th>Unit</th><th>Cost</th><th>Price</th><th>Reorder</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody id="itemRows"></tbody>
        </table>
      </div>
    </section>`;

  document.getElementById('itemForm').addEventListener('submit', save);
  document.getElementById('itemCancel').addEventListener('click', cancelEdit);
  document.getElementById('itemSearch').addEventListener('input', drawRows);
  drawRows();
}

// Clears the error message under one field.
function setFieldError(id, message) {
  const input = document.getElementById(id);
  const err = document.getElementById(id + 'Err');
  if (err) err.textContent = message || '';
  if (input) {
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
}

// Shows a status message (success or error) in the form's live region.
function setResult(message, type) {
  const el = document.getElementById('itemResult');
  if (!el) return;
  el.textContent = message || '';
  el.className = 'result' + (type ? ' ' + type : '');
}

// Validates the form. Returns the cleaned data, or null when invalid.
function chk() {
  const sku = document.getElementById('itemSku').value.trim().toUpperCase();
  const name = document.getElementById('itemName').value.trim();
  const category = document.getElementById('itemCategory').value;
  const unit = document.getElementById('itemUnit').value;
  const costRaw = document.getElementById('itemCost').value.trim();
  const priceRaw = document.getElementById('itemPrice').value.trim();
  const reorderRaw = document.getElementById('itemReorder').value.trim();
  const description = document.getElementById('itemDesc').value.trim();

  const errors = {};
  if (!sku) errors.itemSku = 'SKU is required.';
  else if (!/^[A-Z0-9][A-Z0-9-_]{1,29}$/.test(sku)) errors.itemSku = 'Use 2 to 30 letters, numbers, dashes or underscores.';
  else {
    const dup = store.load('items').some(i =>
      i.active !== false && i.id !== editingId && String(i.sku || '').toUpperCase() === sku);
    if (dup) errors.itemSku = 'This code already exists.';
  }

  if (!name) errors.itemName = 'Name is required.';
  else if (name.length < 2 || name.length > 80) errors.itemName = 'Name must be 2 to 80 characters.';

  const cost = costRaw === '' ? 0 : Number(costRaw);
  if (!Number.isFinite(cost) || cost < 0) errors.itemCost = 'Enter a number, 0 or more.';
  else if (/\.\d{3,}$/.test(costRaw)) errors.itemCost = 'Use at most 2 decimal places.';

  const price = priceRaw === '' ? 0 : Number(priceRaw);
  if (!Number.isFinite(price) || price < 0) errors.itemPrice = 'Enter a number, 0 or more.';
  else if (/\.\d{3,}$/.test(priceRaw)) errors.itemPrice = 'Use at most 2 decimal places.';

  const reorder = reorderRaw === '' ? 0 : Number(reorderRaw);
  if (!Number.isInteger(reorder) || reorder < 0) errors.itemReorder = 'Enter a whole number, 0 or more.';

  // Clear old messages first, then show the new ones.
  ['itemSku', 'itemName', 'itemCost', 'itemPrice', 'itemReorder'].forEach(id => setFieldError(id, errors[id]));

  const firstInvalid = Object.keys(errors)[0];
  if (firstInvalid) {
    document.getElementById(firstInvalid).focus();
    setResult('Please fix the highlighted fields.', 'bad');
    return null;
  }

  return { sku, name, category, unit, cost, price, reorder, description };
}

// Resets the form to the "add" state.
function clearForm() {
  const form = document.getElementById('itemForm');
  if (!form) return;
  form.reset();
  ['itemSku', 'itemName', 'itemCost', 'itemPrice', 'itemReorder'].forEach(id => setFieldError(id, ''));
  document.getElementById('itemDesc').value = '';
  document.getElementById('itemFormTitle').textContent = 'Add item';
  document.getElementById('itemSave').textContent = 'Save item';
  document.getElementById('itemCancel').hidden = true;
}

// Leaves edit mode and clears the form.
function cancelEdit() {
  editingId = null;
  clearForm();
  setResult('', '');
}

// Fills the form with an existing item so it can be edited.
function startEdit(id) {
  const item = store.load('items').find(i => i.id === id);
  if (!item) {
    ui.toast('Item not found.', 'bad');
    return;
  }
  editingId = id;
  clearForm();
  document.getElementById('itemSku').value = item.sku || '';
  document.getElementById('itemName').value = item.name || '';
  document.getElementById('itemCategory').value = item.category || 'General';
  document.getElementById('itemUnit').value = item.unit || 'pcs';
  document.getElementById('itemCost').value = item.cost ?? '';
  document.getElementById('itemPrice').value = item.price ?? '';
  document.getElementById('itemReorder').value = item.reorder ?? '';
  document.getElementById('itemDesc').value = item.description || '';
  document.getElementById('itemFormTitle').textContent = 'Edit item';
  document.getElementById('itemSave').textContent = 'Update item';
  document.getElementById('itemCancel').hidden = false;
  document.getElementById('itemSku').focus();
  setResult('', '');
}

// Saves a new item or updates the one being edited.
function save(e) {
  e.preventDefault();
  if (saving) return; // ignore repeated submits
  const data = chk();
  if (!data) return;

  saving = true;
  const btn = document.getElementById('itemSave');
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  btn.textContent = editingId ? 'Updating...' : 'Saving...';

  try {
    if (editingId) {
      store.update('items', editingId, data);
      ui.toast('Item updated.', 'ok');
    } else {
      store.add('items', { ...data, active: true });
      ui.toast('Item saved.', 'ok');
    }
    editingId = null;
    clearForm();
    setResult('Item saved successfully.', 'ok');
    drawRows();
    if (typeof render === 'function') render(); // refresh dashboard, alerts and badge
  } catch (err) {
    console.error(err);
    setResult('Could not save the item. Your data is still in the form. Try again.', 'bad');
    ui.toast('Save failed.', 'bad');
  } finally {
    saving = false;
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    btn.textContent = editingId ? 'Update item' : 'Save item';
  }
}

// Soft delete: marks the item inactive so stock history stays intact.
function deactivate(id) {
  ui.confirmBox('Deactivate this item? It will be hidden but its history is kept.', () => {
    store.update('items', id, { active: false });
    ui.toast('Item deactivated.', 'ok');
    drawRows();
    if (typeof render === 'function') render();
  });
}

// Draws the item table, filtered by the search box.
function drawRows() {
  const tbody = document.getElementById('itemRows');
  if (!tbody) return;
  const q = document.getElementById('itemSearch').value.trim().toLowerCase();
  const items = store.load('items').filter(i => {
    if (!q) return true;
    return [i.sku, i.name, i.category].some(v => String(v || '').toLowerCase().includes(q));
  });

  if (!items.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="empty">${q ? 'No items match your search.' : 'No items yet. Add your first item above.'}</td></tr>`;
    return;
  }

  tbody.innerHTML = items.map(i => `
    <tr>
      <td>${ui.esc(i.sku)}</td>
      <td>${ui.esc(i.name)}</td>
      <td>${ui.esc(i.category || '')}</td>
      <td>${ui.esc(i.unit || '')}</td>
      <td>${Number(i.cost || 0).toFixed(2)}</td>
      <td>${Number(i.price || 0).toFixed(2)}</td>
      <td>${Number(i.reorder || 0)}</td>
      <td><span class="pill ${i.active === false ? 'off' : 'on'}">${i.active === false ? 'Inactive' : 'Active'}</span></td>
      <td class="row-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-edit="${ui.esc(i.id)}">Edit</button>
        ${i.active === false ? '' : `<button type="button" class="btn btn-danger btn-sm" data-del="${ui.esc(i.id)}">Deactivate</button>`}
      </td>
    </tr>`).join('');

  tbody.querySelectorAll('[data-edit]').forEach(b =>
    b.addEventListener('click', () => startEdit(b.dataset.edit)));
  tbody.querySelectorAll('[data-del]').forEach(b =>
    b.addEventListener('click', () => deactivate(b.dataset.del)));
}