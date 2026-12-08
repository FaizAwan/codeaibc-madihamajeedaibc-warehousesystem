// Items screen: add, edit, deactivate, and search items.
// Form field ids match the markup below (fixes the "missing id" problem).
function renderItems() {
  const root = document.getElementById("pageRoot");
  root.innerHTML = `
    <section class="card form-panel" aria-labelledby="itemFormTitle">
      <h2 id="itemFormTitle">Add item</h2>
      <p class="hint">Reorder level is the stock count that triggers a low-stock alert.</p>
      <form id="itemForm" novalidate>
        <div class="form-grid">
          ${field("itemSku", "SKU", "text")}
          ${field("itemName", "Name", "text")}
          ${field("itemCategory", "Category", "text")}
          ${field("itemUnit", "Unit of measure", "text", "e.g. pcs, kg, box")}
          ${field("itemCost", "Unit cost (PKR)", "number")}
          ${field("itemPrice", "Selling price (PKR)", "number")}
          ${field("itemReorder", "Reorder level", "number")}
        </div>
        <div class="actions">
          <button type="submit" class="btn btn-primary" id="itemSave">Save item</button>
          <button type="button" class="btn btn-ghost" id="itemCancel" hidden>Cancel edit</button>
        </div>
      </form>
    </section>

    <section class="card" aria-labelledby="itemListTitle">
      <div class="toolbar">
        <h2 id="itemListTitle">Items</h2>
        <input type="search" id="itemSearch" placeholder="Search by SKU, name or category" aria-label="Search items">
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>SKU</th><th>Name</th><th>Category</th><th>Reorder</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead>
          <tbody id="itemRows"></tbody>
        </table>
      </div>
    </section>`;

  document.getElementById("itemForm").addEventListener("submit", save);
  document.getElementById("itemCancel").addEventListener("click", () => {
    document.getElementById("itemForm").reset();
    document.getElementById("itemForm").dataset.editId = "";
    document.getElementById("itemFormTitle").textContent = "Add item";
    document.getElementById("itemSave").textContent = "Save item";
    document.getElementById("itemCancel").hidden = true;
  });
  document.getElementById("itemSearch").addEventListener("input", drawRows);
  drawRows();
}

// Build a labelled input with an error slot linked by aria-describedby.
function field(id, label, type, placeholder = "") {
  return `
    <div class="field">
      <label for="${id}">${label}</label>
      <input id="${id}" type="${type}" placeholder="${placeholder}" ${type === "number" ? 'min="0" step="any"' : ""}>
      <p class="error" id="${id}Err" aria-live="polite"></p>
    </div>`;
}

// Draw the items table, filtered by the search box.
function drawRows() {
  const q = document.getElementById("itemSearch").value.trim().toLowerCase();
  const rows = load().items.filter((i) =>
    !q || [i.sku, i.name, i.category].some((v) => (v || "").toLowerCase().includes(q))
  );
  const tbody = document.getElementById("itemRows");
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty">No items found. Add your first item above.</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map((i) => `
    <tr>
      <td>${esc(i.sku)}</td>
      <td>${esc(i.name)}</td>
      <td>${esc(i.category || "")}</td>
      <td>${i.reorder ?? 0}</td>
      <td><span class="pill ${i.active === false ? "pill-off" : "pill-on"}">${i.active === false ? "Inactive" : "Active"}</span></td>
      <td class="row-actions">
        <button class="btn btn-ghost btn-sm" data-edit="${i.id}">Edit</button>
        ${i.active === false ? "" : `<button class="btn btn-danger btn-sm" data-del="${i.id}">Deactivate</button>`}
      </td>
    </tr>`).join("");

  tbody.querySelectorAll("[data-edit]").forEach((b) =>
    b.addEventListener("click", () => startEdit(b.dataset.edit)));
  tbody.querySelectorAll("[data-del]").forEach((b) =>
    b.addEventListener("click", () => deactivate(b.dataset.del)));
}

// Load a record into the form for editing.
function startEdit(id) {
  const item = load().items.find((i) => i.id === id);
  if (!item) return;
  document.getElementById("itemSku").value = item.sku || "";
  document.getElementById("itemName").value = item.name || "";
  document.getElementById("itemCategory").value = item.category || "";
  document.getElementById("itemUnit").value = item.unit || "";
  document.getElementById("itemCost").value = item.cost ?? "";
  document.getElementById("itemPrice").value = item.price ?? "";
  document.getElementById("itemReorder").value = item.reorder ?? "";
  document.getElementById("itemForm").dataset.editId = id;
  document.getElementById("itemFormTitle").textContent = "Edit item";
  document.getElementById("itemSave").textContent = "Update item";
  document.getElementById("itemCancel").hidden = false;
  document.getElementById("itemSku").focus();
}

// Validate and save a new or edited item.
function save(e) {
  e.preventDefault();
  const data = {
    sku: document.getElementById("itemSku").value.trim(),
    name: document.getElementById("itemName").value.trim(),
    category: document.getElementById("itemCategory").value.trim(),
    unit: document.getElementById("itemUnit").value.trim(),
    cost: Number(document.getElementById("itemCost").value || 0),
    price: Number(document.getElementById("itemPrice").value || 0),
    reorder: Number(document.getElementById("itemReorder").value || 0)
  };
  const ok = [
    chk("itemSku", data.sku.length >= 1, "Enter a SKU."),
    chk("itemName", data.name.length >= 2, "Enter an item name."),
    chk("itemCost", data.cost >= 0, "Cost cannot be negative."),
    chk("itemPrice", data.price >= 0, "Price cannot be negative."),
    chk("itemReorder", data.reorder >= 0, "Reorder level cannot be negative.")
  ].every(Boolean);
  if (!ok) return;

  const editId = e.target.dataset.editId;
  if (editId) {
    update("items", editId, { ...data, active: true });
    toast("Item updated.");
  } else {
    add("items", { ...data, active: true });
    toast("Item added.");
  }
  render();
}

// Show or clear a field error. Returns true when the field is valid.
function chk(id, valid, msg) {
  const input = document.getElementById(id);
  const err = document.getElementById(id + "Err");
  err.textContent = valid ? "" : msg;
  input.setAttribute("aria-invalid", valid ? "false" : "true");
  return valid;
}

// Soft delete: mark inactive after the user confirms.
function deactivate(id) {
  const item = load().items.find((i) => i.id === id);
  if (!item) return;
  confirmBox({
    title: "Deactivate item?",
    text: `"${item.name}" will be hidden from new stock movements. Past history is kept.`,
    okText: "Deactivate",
    onOk: () => {
      deactivate("items", id);
      toast("Item deactivated.");
      drawRows();
    }
  });
}