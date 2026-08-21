/* =========================================================================
   Verwaltungsbereich — Bedienhilfen
   ========================================================================= */
(function () {
  'use strict';

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* ------------------------------------------------ Seitenmenü */
  var toggle = $('.side-toggle');
  var side = $('.side');
  if (toggle && side) {
    var mobile = window.matchMedia('(max-width: 980px)');
    function sideState(open) {
      side.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
      if (mobile.matches) {
        side.inert = !open;
        side.setAttribute('aria-hidden', open ? 'false' : 'true');
      } else {
        side.inert = false;
        side.removeAttribute('aria-hidden');
      }
    }
    sideState(false);
    toggle.addEventListener('click', function () {
      var open = !side.classList.contains('is-open');
      sideState(open);
      if (open) { var first = $('a,button', side); if (first) first.focus(); }
    });
    document.addEventListener('click', function (ev) {
      if (!side.classList.contains('is-open')) return;
      if (side.contains(ev.target) || toggle.contains(ev.target)) return;
      sideState(false);
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && side.classList.contains('is-open')) { sideState(false); toggle.focus(); } });
    mobile.addEventListener ? mobile.addEventListener('change', function(){sideState(false);}) : mobile.addListener(function(){sideState(false);});
  }

  /* ------------------------------------------------ Visueller Artikel-Editor */
  var editor = $('#visualEditor');
  var source = $('#f_content');
  if (editor && source) {
    function syncSource() { source.value = editor.innerHTML; markDirty(); }
    $$('[data-editor-command]').forEach(function (btn) {
      btn.addEventListener('click', function () { editor.focus(); document.execCommand(btn.getAttribute('data-editor-command'), false, null); syncSource(); });
    });
    $$('[data-editor-block]').forEach(function (btn) {
      btn.addEventListener('click', function () { editor.focus(); document.execCommand('formatBlock', false, '<' + btn.getAttribute('data-editor-block') + '>'); syncSource(); });
    });
    $$('[data-editor-link]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var url = window.prompt('Adresse des Links (https://…, /seite, #abschnitt, mailto:… oder tel:…)');
        if (!url || !/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(url) || /^\/\//.test(url)) return;
        editor.focus(); document.execCommand('createLink', false, url); syncSource();
      });
    });
    editor.addEventListener('input', syncSource);
    source.addEventListener('input', function () { if (document.activeElement === source) editor.innerHTML = source.value; });
    var editorForm = editor.closest('form');
    if (editorForm) editorForm.addEventListener('submit', function () { source.value = editor.innerHTML; });
  }

  /* ------------------------------------------------ Listen-Editor */
  function reindex(rep) {
    var name = rep.getAttribute('data-name');
    var safe = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    $$('.rep-rows > .rep-row', rep).forEach(function (row, i) {
      $$('[name]', row).forEach(function (el) {
        el.name = el.name.replace(new RegExp('^' + safe + '\\[[^\\]]*\\]'), name + '[' + i + ']');
      });
      // Kennungen mitziehen, sonst zeigen Beschriftungen auf falsche oder
      // doppelte Felder, sobald Zeilen hinzugefügt oder entfernt werden.
      var slug = name.replace(/[^a-z0-9]+/gi, '_');
      $$('[id]', row).forEach(function (el) {
        var m = el.id.match(/^r_(.*)_([a-z0-9]+)$/i);
        if (!m) return;
        var key = m[2];
        var fresh = 'r_' + slug + '_' + i + '_' + key;
        var lab = row.querySelector('label[for="' + el.id.replace(/"/g, '') + '"]');
        el.id = fresh;
        if (lab) lab.setAttribute('for', fresh);
      });
    });
  }

  $$('.repeater').forEach(function (rep) {
    var rows = $('.rep-rows', rep);
    var tpl = $('.rep-template', rep);
    var name = rep.getAttribute('data-name');

    var add = $('.rep-add', rep);
    if (add && tpl) {
      add.addEventListener('click', function () {
        var html = tpl.innerHTML.split('__I__').join(String(rows.children.length));
        var wrap = document.createElement('div');
        wrap.innerHTML = html;
        var row = wrap.firstElementChild;
        rows.appendChild(row);
        reindex(rep);
        var first = $('input, textarea, select', row);
        if (first) first.focus();
        markDirty();
      });
    }

    rep.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button');
      if (!btn) return;
      var row = ev.target.closest('.rep-row');
      if (!row || !rows.contains(row)) return;

      if (btn.classList.contains('rep-del')) {
        if (!window.confirm('Diesen Eintrag wirklich entfernen?')) return;
        row.remove();
        reindex(rep);
        markDirty();
      } else if (btn.classList.contains('rep-up') && row.previousElementSibling) {
        rows.insertBefore(row, row.previousElementSibling);
        reindex(rep);
        markDirty();
      } else if (btn.classList.contains('rep-down') && row.nextElementSibling) {
        rows.insertBefore(row.nextElementSibling, row);
        reindex(rep);
        markDirty();
      }
    });
  });

  /* ------------------------------------------------ Schutz vor Datenverlust */
  var dirty = false;
  function markDirty() { dirty = true; }
  $$('form[data-guard]').forEach(function (form) {
    form.addEventListener('input', markDirty);
    form.addEventListener('change', markDirty);
    form.addEventListener('submit', function () { dirty = false; });
  });
  window.addEventListener('beforeunload', function (ev) {
    if (!dirty) return;
    ev.preventDefault();
    ev.returnValue = '';
  });

  /* ------------------------------------------------ Speichern per Tastenkürzel */
  document.addEventListener('keydown', function (ev) {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === 's') {
      var form = $('form[data-guard]');
      if (form) { ev.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.submit(); }
    }
  });

  /* ------------------------------------------------ Sicherheitsabfragen */
  $$('[data-confirm]').forEach(function (el) {
    el.addEventListener('click', function (ev) {
      if (!window.confirm(el.getAttribute('data-confirm'))) ev.preventDefault();
    });
  });

  /* ------------------------------------------------ Auswahl sofort übernehmen */
  $$('[data-autosubmit]').forEach(function (el) {
    el.addEventListener('change', function () {
      var form = el.closest('form');
      if (form) { form.requestSubmit ? form.requestSubmit() : form.submit(); }
    });
  });

  /* ------------------------------------------------ Kopieren */
  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.getAttribute('data-copy'));
      if (!target) return;
      target.select();
      target.setSelectionRange(0, 99999);
      try {
        document.execCommand('copy');
        var old = btn.textContent;
        btn.textContent = 'Kopiert';
        setTimeout(function () { btn.textContent = old; }, 1600);
      } catch (e) { /* Auswahl bleibt bestehen */ }
    });
  });

  /* ------------------------------------------------ Textfelder mitwachsen lassen */
  $$('textarea').forEach(function (ta) {
    if (ta.classList.contains('code')) return;
    function grow() {
      if (ta.scrollHeight > ta.clientHeight) {
        ta.style.height = 'auto';
        ta.style.height = (ta.scrollHeight + 4) + 'px';
      }
    }
    ta.addEventListener('input', grow);
    grow();
  });
})();
