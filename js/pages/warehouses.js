var WarehousesPage = (function () {
  function render(root, user) {
    root.innerHTML =
      '<h1>Warehouses</h1>' +
      '<div class="form-panel"><h2>Add warehouse</h2>' +
        '<form id="whForm" novalidate><div class="form-grid">' +
          '<div class="field"><label for="whName">Name *</label><input id="whName" type="text"><p class="error" id="whNameErr" role="alert"></p></div>' +
          '<div class="field"><label for="whCode">Code *</label><input id="whCode" type="text"><p class="error" id="whCodeErr" role="alert"></p></div>' +
          '<div class="field"><label for="whAddress">Address</label><input id="whAddress" type="text"></div>' +
        '</div><div class="actions"><button type="submit" class="btn btn-primary">Add warehouse</button></div></form></div>' +
      '<div class="toolbar"><input type="search" id="whSearch" placeholder="Search warehouses" aria-label="Search warehouses"></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Code</th><th>Name</th><th>Address</th><th>Status</th><th>Actions</th></tr></thead><tbody id="whRows"></tbody></table></div>';

    document.getElementById('whForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('whName').value.trim();
      var code = document.getElementById('whCode').value.trim();
      document.getElementById('whNameErr').textContent = name ? '' : 'Name is required.';
      document.getElementById('whCodeErr').textContent = code ? '' : 'Code is required.';
      if (!name || !code) return;
      Store.add('warehouses', { tenantId: user.tenantId, active: true, name: name, code: code, address: document.getElementById('whAddress').value.trim() });
      UI.toast('Warehouse added.', 'ok');
      render(root, user);
    });
    document.getElementById('whSearch').addEventListener('input', function () { drawRows(user, this.value); });
    drawRows(user, '');
  }

  function drawRows(user, q) {
    var s = (q || '').toLowerCase();
    var list = Store.list('warehouses', user.tenantId).filter(function (w) {
      return !s || w.name.toLowerCase().indexOf(s) !== -1 || w.code.toLowerCase().indexOf(s) !== -1;
    });
    var tbody = document.getElementById('whRows');
    if (!list.length) { tbody.innerHTML = '<tr><td colspan="5" class="empty">No warehouses yet.</td></tr>'; return; }
    tbody.innerHTML = list.map(function (w) {
      return '<tr><td>' + UI.esc(w.code) + '</td><td>' + UI.esc(w.name) + '</td><td>' + UI.esc(w.address) + '</td>' +
        '<td><span class="pill ' + (w.active ? '' : 'inactive') + '">' + (w.active ? 'Active' : 'Inactive') + '</span></td>' +
        '<td>' + (w.active ? '<button class="btn btn-danger btn-sm" data-id="' + w.id + '">Deactivate</button>' : '') + '</td></tr>';
    }).join('');
    tbody.querySelectorAll('[data-id]').forEach(function (b) {
      b.onclick = function () {
        UI.confirm('Deactivate warehouse?', 'Its stock history is kept.').then(function (yes) {
          if (!yes) return;
          Store.deactivate('warehouses', b.getAttribute('data-id'), user.tenantId);
          UI.toast('Warehouse deactivated.', 'ok');
          drawRows(user, document.getElementById('whSearch').value);
        });
      };
    });
  }

  return { render: render };
})();