// Demo authentication with localStorage. Not secure: a real app must use server-side auth.
var Auth = (function () {
  function getDb() { return Store.load(); }
  function saveDb(db) { Store.save(db); }

  function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
  function strongPassword(p) { return p.length >= 8 && /[A-Za-z]/.test(p) && /[0-9]/.test(p); }

  return {
    validEmail: validEmail,
    strongPassword: strongPassword,
    signup: function (data) {
      var db = getDb();
      if (db.users.some(function (u) { return u.email === data.email; })) {
        return { ok: false, error: 'This email is already registered.' };
      }
      var tenantId = Store.uid();
      var user = {
        id: Store.uid(), tenantId: tenantId, businessName: data.businessName,
        ownerName: data.ownerName, email: data.email, password: data.password,
        role: 'manager'
      };
      db.users.push(user);
      saveDb(db);
      return { ok: true, user: user };
    },
    login: function (email, password) {
      var db = getDb();
      var user = db.users.find(function (u) { return u.email === email && u.password === password; });
      if (!user) return { ok: false, error: 'Wrong email or password.' };
      db.session = { userId: user.id };
      saveDb(db);
      return { ok: true, user: user };
    },
    logout: function () {
      var db = getDb();
      db.session = null;
      saveDb(db);
    },
    current: function () {
      var db = getDb();
      if (!db.session) return null;
      return db.users.find(function (u) { return u.id === db.session.userId; }) || null;
    }
  };
})();