// Sign-up page logic. New accounts always get the "user" role.
document.addEventListener("DOMContentLoaded", () => {
  if (auth.isLoggedIn()) {
    window.location.replace("app.html");
    return;
  }

  const form = document.getElementById("signupForm");
  const result = document.getElementById("signupResult");
  const btn = form.querySelector("button[type='submit']");

  function setErr(input, msg) {
    const errEl = document.getElementById(input.id + "Err");
    if (errEl) errEl.textContent = msg || "";
    input.setAttribute("aria-invalid", msg ? "true" : "false");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const bizName = document.getElementById("bizName");
    const ownerName = document.getElementById("ownerName");
    const email = document.getElementById("email");
    const password = document.getElementById("password");

    const checks = [
      [bizName, bizName.value.trim().length >= 2 ? "" : "Enter your business name."],
      [ownerName, ownerName.value.trim().length >= 2 ? "" : "Enter your name."],
      [email, validEmail(email.value.trim()) ? "" : "Enter a valid email address."],
      [password, strongPassword(password.value) ? "" : "Use 8+ characters with a letter and a number."]
    ];
    let valid = true;
    checks.forEach(([input, msg]) => {
      setErr(input, msg);
      if (msg) valid = false;
    });
    if (!valid) {
      result.textContent = "Please fix the highlighted fields.";
      result.className = "result bad";
      return;
    }

    btn.disabled = true;
    btn.classList.add("loading");
    btn.textContent = "Creating account…";

    const res = signup({
      bizName: bizName.value,
      name: ownerName.value,
      email: email.value,
      password: password.value
    });

    if (!res.ok) {
      result.textContent = res.error;
      result.className = "result bad";
      btn.disabled = false;
      btn.classList.remove("loading");
      btn.textContent = "Create account";
      return;
    }

    // New accounts are "user" role. Sign them straight in.
    login(email.value, password.value);
    result.textContent = "Account created. Redirecting…";
    result.className = "result ok";
    window.location.href = "app.html";
  });
});