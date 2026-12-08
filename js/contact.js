// Contact form: client validation, honeypot check, and a simulated AJAX submit
(function () {
  var form = document.getElementById('contactForm');
  if (!form) return;
  var btn = document.getElementById('contactBtn');
  var result = document.getElementById('contactResult');

  function setErr(id, msg) { document.getElementById(id).textContent = msg || ''; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (form.website.value) { return; } // bot filled honeypot: silently stop

    var name = form.name.value.trim();
    var email = form.email.value.trim();
    var phone = form.phone.value.trim();
    var subject = form.subject.value.trim();
    var message = form.message.value.trim();
    var ok = true;

    setErr('cNameErr', name ? '' : 'Name is required.'); if (!name) ok = false;
    setErr('cEmailErr', Auth.validEmail(email) ? '' : 'Enter a valid email.'); if (!Auth.validEmail(email)) ok = false;
    setErr('cPhoneErr', !phone || /^[0-9+\-\s]{7,20}$/.test(phone) ? '' : 'Enter a valid phone number.');
    if (phone && !/^[0-9+\-\s]{7,20}$/.test(phone)) ok = false;
    setErr('cSubjectErr', subject ? '' : 'Subject is required.'); if (!subject) ok = false;
    setErr('cMessageErr', message.length >= 10 ? '' : 'Message must be at least 10 characters.'); if (message.length < 10) ok = false;
    if (!ok) return;

    btn.classList.add('loading');
    btn.disabled = true;
    btn.textContent = 'Sending…';
    // Demo: save the submission locally instead of a server
    setTimeout(function () {
      var db = Store.load();
      db.contacts.push({ id: Store.uid(), name: name, email: email, phone: phone, subject: subject, message: message, createdAt: new Date().toISOString() });
      Store.save(db);
      form.reset();
      result.textContent = 'Thank you. We have received your message.';
      result.className = 'result ok';
      btn.classList.remove('loading');
      btn.disabled = false;
      btn.textContent = 'Send message';
    }, 500);
  });
})();