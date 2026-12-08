// Login page logic. Works with auth.js and the form in login.html.
document.addEventListener("DOMContentLoaded", () => {
  // If already logged in, go straight to the app.
  if (auth.isLoggedIn()) {
    window.location.replace("app.html");
    return;
  }

  const form = document.getElementById("loginForm");
  const emailInput = document.getElementById("loginEmail");
  const passInput = document.getElementById("loginPassword");
  const emailErr = document.getElementById("loginEmailErr");
  const passErr = document.getElementById("loginPasswordErr");
  const result = document.getElementById("loginResult");
  const btn = form.querySelector("button[type='submit']");

  // Show or clear a field error and link it to the input for screen readers.
  function setErr(input, errEl, msg) {
    errEl.textContent = msg || "";
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (msg) input.setAttribute("aria-describedby", errEl.id);
    else input.removeAttribute("aria-describedby");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = passInput.value;

    setErr(emailInput, emailErr, validEmail(email) ? "" : "Enter a valid email address.");
    setErr(passInput, passErr, password ? "" : "Enter your password.");
    if (!validEmail(email) || !password) {
      result.textContent = "Please fix the highlighted fields.";
      result.className = "result bad";
      result.setAttribute("role", "alert");
      return;
    }

    // Loading state: disable the button to prevent double submission.
    btn.disabled = true;
    btn.classList.add("loading");
    btn.textContent = "Signing in…";

    const res = login(email, password);

    if (res.ok) {
      result.textContent = "Signed in. Redirecting…";
      result.className = "result ok";
      window.location.href = "app.html";
      return;
    }

    // Failed: one clear, non-revealing message.
    result.textContent = res.error;
    result.className = "result bad";
    result.setAttribute("role", "alert");
    passInput.value = "";
    passInput.focus();
    btn.disabled = false;
    btn.classList.remove("loading");
    btn.textContent = "Log in";
  });
});