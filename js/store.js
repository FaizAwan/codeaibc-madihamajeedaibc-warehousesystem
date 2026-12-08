// Simple data layer. All tenant data is kept in localStorage (demo only).
// Each record is scoped by tenantId so tenants cannot see each other's data.
var Store = (function () {
  var KEY = 'stockflow_db';

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || { users: [], session: null, items: [], warehouses: [], suppliers: [], movements: [], contacts: [] };
    } catch (e) {
      return { users: [], session: null, items: [], warehouses: [], suppliers: [], movements: [], contacts: [] };
    }
  }
  function save(db) { localStorage.setItem(KEY, JSON.stringify(db)); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  return {
    load: load,
    save: save,
    uid: uid,
    // Table helpers: list, add, update, deactivate (soft delete)
    list: function (table, tenantId) {
      return load()[table].filter(function (r) { return r.tenantId === tenantId; });
    },
    add: function (table, record) {
      var db = load();
      record.id = uid();
      db[table].push(record);
      save(db);
      return record;
    },
    update: function (table, id, tenantId, patch) {
      var db = load();
      var rec = db[table].find(function (r) { return r.id === id && r.tenantId === tenantId; });
      if (!rec) return null; // foreign or missing records look "not found"
      Object.assign(rec, patch);
      save(db);
      return rec;
    },
    deactivate: function (table, id, tenantId) {
      return this.update(table, id, tenantId, { active: false });
    }
  };
})();