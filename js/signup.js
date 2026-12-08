// Sign-up form with inline validation
(function () {
  var form = document.getElementById('signupForm');
  if (!form) return;
  var result = document.getElementById('signupResult');

  function setErr(id, msg) { document.getElementById(id).textContent = msg || ''; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var biz = document.getElementById('bizName').value.trim();
    var owner = document.getElementById('ownerName').value.trim();
    var email = document.getElementById('email').value.trim();
    var pass = document.getElementById('password').value;
    var ok = true;

    setErr('bizNameErr', biz ? '' : 'Business name is required.'); if (!biz) ok = false;
    setErr('ownerNameErr', owner ? '' : 'Owner name is required.'); if (!owner) ok = false;
    setErr('emailErr', Auth.validEmail(email) ? '' : 'Enter a valid email.'); if (!Auth.validEmail(email)) ok = false;
    setErr('passwordErr', Auth.strongPassword(pass) ? '' : 'Password must be 8+ characters with a letter and a number.'); if (!Auth.strongPassword(pass)) ok = false;
    if (!ok) return;

    var res = Auth.signup({ businessName: biz, ownerName: owner, email: email, password: pass });
    if (!res.ok) {
      result.textContent = res.error;
      result.className = 'result bad';
      return;
    }
    Auth.login(email, pass);
    result.textContent = 'Account created. Opening your app…';
    result.className = 'result ok';
    setTimeout(function () { window.location.href = 'app.html'; }, 600);
  });
})();