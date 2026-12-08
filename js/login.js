// Login form with inline validation
(function () {
  var form = document.getElementById('loginForm');
  if (!form) return;
  var result = document.getElementById('loginResult');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = document.getElementById('loginEmail').value.trim();
    var pass = document.getElementById('loginPassword').value;
    var emailErr = document.getElementById('loginEmailErr');
    var passErr = document.getElementById('loginPasswordErr');
    emailErr.textContent = Auth.validEmail(email) ? '' : 'Enter a valid email.';
    passErr.textContent = pass ? '' : 'Password is required.';
    if (!Auth.validEmail(email) || !pass) return;

    var res = Auth.login(email, pass);
    if (!res.ok) {
      result.textContent = res.error;
      result.className = 'result bad';
      return;
    }
    window.location.href = 'app.html';
  });
})();