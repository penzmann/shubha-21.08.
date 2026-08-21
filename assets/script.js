/* =========================================================================
   Praxis Shubha Stumptner — Interaktion
   Kein externes Framework, keine Tracker, keine Tracking-Cookies.
   Einstellungen (z. B. Karten-Zustimmung) liegen ausschließlich lokal
   im Browser der Besucherin oder des Besuchers.
   ========================================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function store(key, value) {
    try {
      if (value === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  function removeStored(key) {
    try { window.localStorage.removeItem(key); } catch (e) { /* nichts zu tun */ }
  }

  var MAP_CONSENT_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;

  function readMapConsent() {
    var raw = store('mapConsent');
    if (!raw) return null;
    try {
      var parsed = JSON.parse(raw);
      var changed = parsed && typeof parsed.changedAt === 'string' ? Date.parse(parsed.changedAt) : NaN;
      var age = Date.now() - changed;
      if (!parsed || typeof parsed !== 'object' || parsed.granted !== true
          || !Number.isFinite(changed) || age < 0 || age > MAP_CONSENT_MAX_AGE_MS) {
        removeStored('mapConsent');
        return null;
      }
      return parsed;
    } catch (e) {
      removeStored('mapConsent');
      return null;
    }
  }

  function writeMapConsent(granted, version) {
    if (!granted) {
      removeStored('mapConsent');
      return;
    }
    store('mapConsent', JSON.stringify({
      granted: true,
      version: version || '',
      changedAt: new Date().toISOString()
    }));
  }

  /* ------------------------------------------------ Navigation */
  var toggle = $('.nav-toggle');
  var nav = $('#mainnav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    });
    nav.addEventListener('click', function (ev) {
      if (ev.target.tagName === 'A') {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  /* ------------------------------------------------ Kopfzeile / Nach oben */
  var head = $('#siteHead');
  var toTop = $('.to-top');
  var bar = $('.reading-bar');
  var article = $('#articleBody');

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (head) head.classList.toggle('is-stuck', y > 8);
    if (toTop) {
      var showTop = y > 600;
      toTop.hidden = !showTop;
      toTop.classList.toggle('is-visible', showTop);
    }
    if (bar && article) {
      var rect = article.getBoundingClientRect();
      var total = rect.height - window.innerHeight;
      var done = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      bar.style.width = (done * 100).toFixed(1) + '%';
    }
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { onScroll(); ticking = false; });
  }, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ------------------------------------------------ Karte (Zwei-Klick-Lösung) */
  var mapBtn = $('#mapLoad');
  var mapVersion = mapBtn ? (mapBtn.getAttribute('data-consent-version') || '') : '';
  // Auf jeder Seite lesen, damit ein abgelaufener Eintrag auch ohne sichtbare
  // Karte entfernt wird.
  var savedMapConsent = readMapConsent();
  function insertMap(src, title) {
    var shell = $('#mapShell');
    var consent = $('#mapConsent');
    if (!shell) return;
    var frame = document.createElement('iframe');
    frame.className = 'map-frame';
    frame.src = src;
    frame.title = title || 'Karte';
    frame.loading = 'lazy';
    frame.referrerPolicy = 'no-referrer';
    frame.setAttribute('allowfullscreen', '');
    if (consent) consent.remove();
    shell.appendChild(frame);

    var undo = document.createElement('p');
    undo.className = 'muted';
    undo.style.padding = '.7rem 1rem';
    undo.innerHTML = 'Karte wird von Google geladen. <button type="button" class="btn btn-ghost btn-sm" id="mapForget">Zustimmung zurücknehmen</button>';
    shell.appendChild(undo);
    var forget = $('#mapForget');
    if (forget) {
      forget.addEventListener('click', function () {
        writeMapConsent(false, mapVersion);
        window.location.reload();
      });
    }
  }
  if (mapBtn) {
    if (savedMapConsent && savedMapConsent.granted === true && savedMapConsent.version === mapVersion) {
      insertMap(mapBtn.getAttribute('data-src'), mapBtn.getAttribute('data-title'));
    } else if (savedMapConsent && savedMapConsent.version !== mapVersion) {
      removeStored('mapConsent');
    }
    mapBtn.addEventListener('click', function () {
      writeMapConsent(true, mapVersion);
      insertMap(mapBtn.getAttribute('data-src'), mapBtn.getAttribute('data-title'));
    });
  }
  var privacyBtn = $('#privacySettings');
  if (privacyBtn) {
    privacyBtn.addEventListener('click', function () {
      var priorConsent = readMapConsent();
      var hadConsent = Boolean(priorConsent && priorConsent.granted === true);
      writeMapConsent(false, mapVersion || (priorConsent && priorConsent.version) || '');
      if (hadConsent) window.location.reload();
      else window.alert('Externe Medien sind bereits deaktiviert. Google Maps wird nur nach deinem ausdrücklichen Klick geladen.');
    });
  }

  /* ------------------------------------------------ Hinweisbausteine */
  function noteHtml(type, text) {
    var cls = type === 'ok' ? 'note-ok' : (type === 'warn' ? 'note-warn' : 'note-error');
    var div = document.createElement('div');
    div.className = 'note ' + cls;
    div.textContent = text;
    return div;
  }

  /* ------------------------------------------------ Kontaktformular */
  var cForm = $('#contactForm');
  if (cForm) {
    var fallbackPhone = cForm.getAttribute('data-fallback-phone') || '';
    cForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var out = $('#contactResult');
      var btn = $('#contactSubmit');
      out.innerHTML = '';

      var missing = [];
      ['name', 'message'].forEach(function (n) {
        var el = cForm.elements[n];
        if (el && !el.value.trim()) missing.push(el);
      });
      var mail = cForm.elements['email'];
      if (mail && mail.value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail.value.trim())) missing.push(mail);
      var phone = cForm.elements['phone'];
      if ((!mail || !mail.value.trim()) && (!phone || !phone.value.trim())) missing.push(mail || phone);
      var privacyChoice = cForm.querySelector('input[name="special_data_choice"]:checked');
      if (!privacyChoice) missing.push(cForm.querySelector('input[name="special_data_choice"]'));
      if (missing.length) {
        out.appendChild(noteHtml('error', 'Bitte fülle die markierten Felder vollständig aus.'));
        missing[0].focus();
        return;
      }

      btn.disabled = true;
      var original = btn.innerHTML;
      btn.textContent = 'Wird gesendet …';

      fetch(cForm.action, { method: 'POST', body: new FormData(cForm), headers: { 'X-Requested-With': 'fetch' } })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data && data.ok) {
            cForm.innerHTML = '';
            cForm.appendChild(noteHtml('ok', data.message || 'Danke, deine Nachricht ist angekommen.'));
          } else {
            out.appendChild(noteHtml('error', (data && data.message) || 'Das hat leider nicht geklappt. Bitte versuche es später erneut.'));
            btn.disabled = false;
            btn.innerHTML = original;
          }
        })
        .catch(function () {
          out.appendChild(noteHtml('error', 'Verbindung fehlgeschlagen. Bitte ruf kurz' + (fallbackPhone ? ' unter ' + fallbackPhone : '') + ' an.'));
          btn.disabled = false;
          btn.innerHTML = original;
        });
    });
  }

  /* ------------------------------------------------ Aktiver Navigationspunkt */
  var sections = $$('section[id]');
  if (sections.length && 'IntersectionObserver' in window) {
    var links = {};
    $$('.nav a[href*="#"]').forEach(function (a) {
      var id = a.getAttribute('href').split('#')[1];
      if (id) links[id] = a;
    });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var a = links[en.target.id];
        if (!a) return;
        if (en.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove('is-active'); });
          a.classList.add('is-active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { obs.observe(s); });
  }
})();

/* =========================================================================
   Nachtrag: Reiter zum Erkunden und der mehrstufige Fragebogen.
   Beides funktioniert auch ohne JavaScript – dann werden alle Abschnitte
   einfach untereinander angezeigt.
   ========================================================================= */
(function () {
  'use strict';

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------ Reiter */
  var explore = $('#explore');
  if (explore) {
    var tabs = $$('[role="tab"]', explore);
    var panels = $$('[role="tabpanel"]', explore);

    // Die Überschrift je Abschnitt braucht es nur ohne JavaScript
    panels.forEach(function (p) {
      var h = p.querySelector(':scope > h3');
      if (h) h.hidden = true;
    });

    function select(index, focus) {
      tabs.forEach(function (t, i) {
        var on = i === index;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.setAttribute('tabindex', on ? '0' : '-1');
        if (on && focus) t.focus();
      });
      panels.forEach(function (p, i) { p.hidden = i !== index; });
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, false); });
      t.addEventListener('keydown', function (ev) {
        var last = tabs.length - 1, next = null;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') next = i === last ? 0 : i + 1;
        else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') next = i === 0 ? last : i - 1;
        else if (ev.key === 'Home') next = 0;
        else if (ev.key === 'End') next = last;
        if (next !== null) { ev.preventDefault(); select(next, true); }
      });
    });

    if (tabs.length) select(0, false);
  }

  /* ------------------------------------------------ Fragebogen */
  var wizard = $('#wizard');
  if (!wizard) return;

  var steps = $$('.wizard-step', wizard);
  var segs = $$('.wizard-progress .seg', wizard);
  var btnBack = $('#wizBack');
  var btnNext = $('#wizNext');
  var btnSend = $('#wizSend');
  var counter = $('#wizCount');
  var current = 0;
  var firstRender = true;

  function noteHtml(text) {
    var d = document.createElement('div');
    d.className = 'note note-error';
    d.textContent = text;
    return d;
  }

  function invalidFields(scope) {
    return $$('[required]', scope).filter(function (el) {
      if (el.type === 'radio') {
        var group = scope.querySelectorAll('input[name="' + el.name + '"]');
        return !Array.prototype.some.call(group, function (r) { return r.checked; });
      }
      if (el.type === 'checkbox') return !el.checked;
      return !el.value.trim();
    });
  }

  function render() {
    steps.forEach(function (s, i) { s.classList.toggle('is-active', i === current); });
    segs.forEach(function (s, i) {
      s.classList.toggle('done', i < current);
      s.classList.toggle('current', i === current);
    });
    if (btnBack) btnBack.style.visibility = current === 0 ? 'hidden' : 'visible';
    var last = current === steps.length - 1;
    if (btnNext) btnNext.hidden = last;
    if (btnSend) btnSend.hidden = !last;
    if (counter) counter.textContent = 'Schritt ' + (current + 1) + ' von ' + steps.length;

    if (firstRender) { firstRender = false; return; }
    var h = steps[current].querySelector('h2');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    var top = wizard.getBoundingClientRect().top + window.pageYOffset - 100;
    window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  if (btnNext) {
    btnNext.addEventListener('click', function () {
      var out = $('.step-error', steps[current]);
      if (out) out.innerHTML = '';
      var bad = invalidFields(steps[current]);
      if (bad.length) {
        if (out) out.appendChild(noteHtml('Bitte fülle die Pflichtfelder in diesem Abschnitt aus.'));
        bad[0].focus();
        return;
      }
      if (current < steps.length - 1) { current++; render(); }
    });
  }
  if (btnBack) btnBack.addEventListener('click', function () { if (current > 0) { current--; render(); } });

  var form = $('#questionnaire');
  if (form) {
    form.addEventListener('submit', function (ev) {
      var bad = invalidFields(form);
      if (bad.length) {
        ev.preventDefault();
        var idx = steps.findIndex(function (s) { return s.contains(bad[0]); });
        if (idx > -1) { current = idx; render(); }
        bad[0].focus();
        var out = $('.step-error', steps[current]);
        if (out) { out.innerHTML = ''; out.appendChild(noteHtml('Bitte fülle die Pflichtfelder aus, bevor du absendest.')); }
        return;
      }
      if (btnSend) { btnSend.disabled = true; btnSend.textContent = 'Wird übermittelt …'; }
    });
  }

  render();
})();

/* =========================================================================
   Sanftes Einblenden beim Scrollen. Läuft nur, wenn JavaScript und
   IntersectionObserver vorhanden sind – sonst bleibt alles sichtbar.
   ========================================================================= */
(function () {
  'use strict';
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var targets = Array.prototype.slice.call(
    document.querySelectorAll('.card, .theme-item, .step, .impulse-card, .reco-list li, .explore-table-wrap')
  );
  if (!targets.length) return;

  document.documentElement.classList.add('js-reveal');
  targets.forEach(function (el, i) {
    el.classList.add('reveal');
    el.style.transitionDelay = (Math.min(i % 6, 5) * 45) + 'ms';
  });

  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('is-in'); obs.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

  targets.forEach(function (el) { obs.observe(el); });

  // Sicherheitsnetz: falls etwas schiefgeht, nach 3 Sekunden alles zeigen
  window.setTimeout(function () {
    targets.forEach(function (el) { el.classList.add('is-in'); });
  }, 3000);
})();

/* =========================================================================
   Thema aus der Reiter-Übersicht in die Anfrage übernehmen.
   Ohne JavaScript bleibt der Verweis ein gewöhnlicher Sprung zum Kontakt.
   ========================================================================= */
(function () {
  'use strict';
  var picks = Array.prototype.slice.call(document.querySelectorAll('.explore-pick'));
  if (!picks.length) return;
  var field = document.getElementById('k_message');
  if (!field) return;

  picks.forEach(function (a) {
    a.addEventListener('click', function () {
      var topic = a.getAttribute('data-topic') || '';
      var prefix = 'Mein Thema: ' + topic;
      var current = field.value.trim();
      if (current.indexOf('Mein Thema:') === 0) {
        field.value = prefix + current.slice(current.indexOf('\n') === -1 ? current.length : current.indexOf('\n'));
      } else {
        field.value = prefix + (current ? '\n\n' + current : '\n\n');
      }
      var box = document.getElementById('explorePicked');
      if (!box) {
        box = document.createElement('p');
        box.className = 'explore-picked';
        box.id = 'explorePicked';
        box.setAttribute('role', 'status');
        field.closest('form').insertBefore(box, field.closest('form').firstChild);
      }
      box.textContent = 'Übernommen: ' + topic + ' – du kannst den Text unten jederzeit ändern.';
      window.setTimeout(function () { field.focus({ preventScroll: true }); }, 400);
    });
  });
})();
