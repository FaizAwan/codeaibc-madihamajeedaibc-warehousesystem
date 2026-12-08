var SuppliersPage = (function () {
  function render(root, user) {
    root.innerHTML =
      '<h1>Suppliers</h1>' +
      '<div class="form-panel"><h2>Add supplier</h2>' +
        '<form id="supForm" novalidate><div class="form-grid">' +
          '<div class="field"><label for="supName">Name *</label><input id="supName" type="text"><p class="error" id="supNameErr" role="alert"></p></div>' +
          '<div class="field"><label for="supContact">Contact person</label><input id="supContact" type="text"></div>' +
          '<div class="field"><label for="supPhone">Phone</label><input id="supPhone" type="tel"></div>' +
          '<div class="field"><label for="supEmail">Email</label><input id="supEmail" type="email"><p class="error" id="supEmailErr" role="alert"></p></div>' +
        '</div><div class="actions"><button type="submit" class="btn btn-primary">Add supplier</button></div></form></div>' +
      '<div class="toolbar"><input type="search" id="supSearch" placeholder="Search suppliers" aria-label="Search suppliers"></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Name</th><th>Contact</th><th>Phone</th><th>Email</th><th>Status</th><th>Actions</th></tr></thead><tbody id="supRows"></tbody></table></div>';

    document.getElementById('supForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('supName').value.trim();
      var email = document.getElementById('supEmail').value.trim();
      document.getElementById('supNameErr').textContent = name ? '' : 'Name is required.';
      document.getElementById('supEmailErr').textContent = !email || Auth.validEmail(email) ? '' : 'Enter a valid email.';
      if (!name || (email && !Auth.validEmail(email))) return;
      Store.add('suppliers', {
        tenantId: user.tenantId, active: true, name: name,
        contact: document.getElementById('supContact').value.trim(),
        phone: document.getElementById('supPhone').value.trim(),
        email: email
      });
      UI.toast('Supplier added.', 'ok');
      render(root, user);
    });
    document.getElementById('supSearch').addEventListener('input', function () { drawRows(user, this.value); });
    drawRows(user, '');
  }

  function drawRows(user, q) {
    var s = (q || '').toLowerCase();
    var list = Store.list('suppliers', user.tenantId).filter(function (x) {
      return !s || x.name.toLowerCase().indexOf(s) !== -1;
    });
    var tbody = document.getElementById('supRows');
    if (!list.length) { tbody.innerHTML = '<tr><td colspan="6" class="empty">No suppliers yet.</td></tr>'; return; }
    tbody.innerHTML = list.map(function (x) {
      return '<tr><td>' + UI.esc(x.name) + '</td><td>' + UI.esc(x.contact) + '</td><td>' + UI.esc(x.phone) + '</td><td>' + UI.esc(x.email) + '</td>' +
        '<td><span class="pill ' + (x.active ? '' : 'inactive') + '">' + (x.active ? 'Active' : 'Inactive') + '</span></td>' +
        '<td>' + (x.active ? '<button class="btn btn-danger btn-sm" data-id="' + x.id + '">Deactivate</button>' : '') + '</td></tr>';
    }).join('');
    tbody.querySelectorAll('[data-id]').forEach(function (b) {
      b.onclick = function () {
        UI.confirm('Deactivate supplier?', 'Past receipts from this supplier stay in history.').then(function (yes) {
          if (!yes) return;
          Store.deactivate('suppliers', b.getAttribute('data-id'), user.tenantId);
          UI.toast('Supplier deactivated.', 'ok');
          drawRows(user, document.getElementById('supSearch').value);
        });
      };
    });
  }

  return { render: render };
})();