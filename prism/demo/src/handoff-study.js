const limitMs = 5 * 60 * 1000;

export function mountHandoffStudy(mode) {
  const params = new URLSearchParams(location.search);
  const code = params.get('participant') ?? '';
  const participant = /^[a-zA-Z0-9_-]{1,24}$/.test(code) ? code : 'pilot';
  const round = params.get('round') === '2' ? 2 : 1;
  const storageKey = `prism-handoff-study:${participant}:${round}:${mode}`;
  let running, result, timeout;
  const dialog = document.querySelector('#dialog');
  const errors = new WeakMap();
  const panel = document.createElement('details');
  panel.className = 'handoff-study';
  panel.dir = 'rtl';
  panel.lang = 'he';
  panel.open = true;
  panel.innerHTML = `<summary>משימת העברת חקירה</summary>
    <div class="handoff-study-panel">
      <section data-study-setup>
        <h2>משימת העברת חקירה</h2>
        <p>קיבלת קובץ העברת חקירה מאנליסט אחר. פתח אותו בממשק והשתמש במידע שמופיע בו כדי לתאר במילים שלך את הראיה, את המקור שלה ואת הצעד הבא. אפשר לבקש עזרה אם נתקעים.</p>
        <p>הבדיקה מתעדת מקומית את משך המשימה, הפעולות, בקשות העזרה והתשובות. השתמשו בנתוני הדמו בלבד.</p>
        <label class="inline"><input type="checkbox" data-study-consent> אני מסכים לתיעוד המקומי לצורך הבדיקה</label>
        <button type="button" data-study="start" class="primary" disabled>התחלת משימה</button>
      </section>
      <form data-study-answers hidden>
        <p>אפשר לסגור את כרטיס המשימה בזמן העיון ולפתוח אותו שוב כדי להשיב.</p>
        <label>איזו ראיה נרשמה ומה היא הראתה?<textarea name="evidence" rows="2" maxlength="1500" required></textarea></label>
        <label>מה מקור הראיה?<textarea name="source" rows="2" maxlength="1500" required></textarea></label>
        <label>מה הצעד הבא שנרשם בחבילה?<textarea name="nextStep" rows="2" maxlength="1500" required></textarea></label>
        <div class="inline">
          <button type="submit" class="primary">הגשת תשובות</button>
          <button type="button" data-study="help">בקשת עזרה</button>
          <button type="button" data-study="stop">עצירת משימה</button>
        </div>
        <p role="status" data-study-hint></p>
      </form>
      <section data-study-done hidden>
        <p role="status" data-study-status></p>
        <button type="button" data-study="download">הורדת תוצאת המדידה</button>
      </section>
    </div>`;
  document.body.append(panel);

  const setup = panel.querySelector('[data-study-setup]');
  const form = panel.querySelector('[data-study-answers]');
  const done = panel.querySelector('[data-study-done]');
  const consent = panel.querySelector('[data-study-consent]');
  const start = panel.querySelector('[data-study="start"]');

  function showResult() {
    setup.hidden = form.hidden = true;
    done.hidden = false;
    panel.open = true;
    panel.querySelector('[data-study-status]').textContent = result.status === 'submitted'
      ? 'התשובות נשמרו. אפשר להוריד את תוצאת המדידה.'
      : 'המשימה הסתיימה לפני הגשה מלאה. התשובות החלקיות והפעולות נשמרו.';
  }
  try {
    const previous = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    if (previous?.participant === participant && previous?.round === round &&
      ['submitted', 'stopped', 'timed-out', 'abandoned'].includes(previous.status)) {
      result = previous;
      showResult();
    }
  } catch { /* The test can run without session storage. */ }

  function elapsed() { return Math.round(performance.now() - running.start); }
  function log(action, detail) {
    running.events.push({ action, elapsedMs: elapsed(), ...(detail ? { detail } : {}) });
  }
  function finish(status) {
    if (!running) return;
    clearTimeout(timeout);
    const answers = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    result = {
      study: 'PRISM T4 handoff receiver', participant, round, interface: mode === 'workspace' ? 'prism' : 'conventional',
      status, startedAt: running.startedAt, durationMs: elapsed(), answers,
      actions: running.events.filter(e => e.action === 'interaction').length,
      helpRequests: running.events.filter(e => e.action === 'help').length, events: running.events
    };
    running = undefined;
    try { sessionStorage.setItem(storageKey, JSON.stringify(result)); } catch { /* Download remains available. */ }
    showResult();
  }
  function exportResult() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `PRISM-T4-${participant}-${round}-${result.interface}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  consent.onchange = () => { start.disabled = !consent.checked; };
  panel.addEventListener('click', event => {
    switch (event.target.closest('button')?.dataset.study) {
      case 'start':
        if (running || result || !consent.checked) break;
        document.dispatchEvent(new Event('prism-benchmark-reset'));
        running = { start: performance.now(), startedAt: new Date().toISOString(), events: [] };
        setup.hidden = true;
        form.hidden = false;
        panel.open = false;
        timeout = setTimeout(() => finish('timed-out'), limitMs);
        break;
      case 'help': {
        if (!running) break;
        const reading = Boolean(dialog.querySelector('.handoff-summary'));
        const stage = reading ? 'read-summary' : dialog.querySelector('[data-form="import-handoff"]') ? 'open-file' : 'find-entry';
        log('help', stage);
        panel.querySelector('[data-study-hint]').textContent = reading
          ? 'חפש בתצוגה את האזורים שמסומנים כראיה וכצעד הבא.'
          : stage === 'open-file' ? 'בחר את הקובץ שקיבלת ופתח אותו לקריאה.'
            : 'חפש בממשק את האפשרות להעברת חקירה.';
        break;
      }
      case 'stop': finish('stopped'); break;
      case 'download': if (result) exportResult(); break;
    }
  });
  form.onsubmit = event => {
    event.preventDefault();
    if ([...new FormData(form).values()].every(value => value.trim())) finish('submitted');
    else panel.querySelector('[data-study-hint]').textContent = 'מלא תשובה בכל אחד משלושת השדות.';
  };

  document.addEventListener('click', event => {
    if (!running || panel.contains(event.target)) return;
    const target = event.target.closest('button,a,tr[data-asset]');
    if (target) {
      const command = target.dataset.action || target.id || target.getAttribute('aria-label') ||
        target.closest('form')?.dataset.form || target.tagName;
      const selected = target.dataset.value || target.dataset.asset;
      log('interaction', /^(?:PR-\d+|asset-[a-z0-9-]+)$/.test(selected ?? '') ? `${command}:${selected}` : command);
    }
  }, true);
  document.addEventListener('change', event => {
    if (!running || panel.contains(event.target)) return;
    if (event.target.matches('input[type="file"], select')) log('interaction', event.target.type === 'file' ? 'choose-file' : event.target.id || 'change-selection');
  }, true);
  document.addEventListener('cancel', event => {
    if (running && event.target.matches?.('input[type="file"]')) log('interaction', 'cancel-file-picker');
  }, true);
  document.addEventListener('keydown', event => {
    if (running && !panel.contains(event.target) && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') log('interaction', 'keyboard-search');
  }, true);

  // Keep the task controls usable while the handoff modal makes the page behind it inert.
  new MutationObserver(() => {
    const parent = dialog.open ? dialog : document.body;
    if (panel.parentElement !== parent) parent.append(panel);
    if (!running) return;
    if (!running.openedHandoff && dialog.open && dialog.querySelector('.handoff-summary')) {
      running.openedHandoff = true;
      log('view', 'handoff-summary');
    }
    for (const alert of dialog.querySelectorAll('[data-handoff-error]')) {
      const message = alert.textContent.trim();
      if (message && message !== errors.get(alert)) log('ui-error', message);
      errors.set(alert, message);
    }
  }).observe(dialog, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
  window.addEventListener('pagehide', () => finish('abandoned'));
}
