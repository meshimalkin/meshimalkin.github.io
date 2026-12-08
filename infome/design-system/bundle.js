/* @ds-bundle: {"format":4,"namespace":"Infome","components":[{"name":"Button"},{"name":"TextLink"},{"name":"AskButton"},{"name":"AIBadge"},{"name":"PathStepper"},{"name":"Proposal"},{"name":"EvidenceRow"},{"name":"LevelBars"},{"name":"MentorAnswer"},{"name":"EditableNote"},{"name":"Callout"},{"name":"Toast"}]} */
(function () {
  var R = window.React, h = R.createElement;
  var cx = function () { return Array.prototype.filter.call(arguments, Boolean).join(' '); };
  var STEP = { blue: 'var(--blue)', coral: 'var(--coral)', yellow: 'var(--yellow)', green: 'var(--green)', orange: 'var(--orange)' };

  function Button(p) {
    var variant = p.variant || 'quiet', rest = Object.assign({}, p);
    delete rest.variant; delete rest.children;
    return h('button', Object.assign({ type: 'button' }, rest, { className: cx('if-btn', variant !== 'quiet' && 'if-btn-' + variant, p.className) }), p.children);
  }
  function TextLink(p) {
    return h('button', { type: 'button', className: cx('if-tl', p.muted && 'if-tl-mute'), onClick: p.onClick }, p.children);
  }
  function AskButton(p) {
    return h('button', { type: 'button', className: 'if-ask', 'aria-pressed': !!p.open, onClick: p.onClick },
      h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', 'aria-hidden': true },
        h('path', { d: 'M12 2.5c.7 4.6 2.9 6.8 7.5 7.5-4.6.7-6.8 2.9-7.5 7.5-.7-4.6-2.9-6.8-7.5-7.5 4.6-.7 6.8-2.9 7.5-7.5z', fill: 'currentColor' })),
      p.children || 'Ask infome');
  }
  function AIBadge(p) {
    var k = p.kind || 'simulated';
    var label = p.children || (k === 'live' ? 'live' : k === 'recorded' ? 'Recorded from a live session' : 'Simulated AI');
    return h('span', { className: cx('if-badge', k !== 'simulated' && 'if-badge-' + k) }, label);
  }
  function PathStepper(p) {
    var steps = p.steps || [];
    return h('div', { className: 'if-path', style: { '--n': steps.length } }, steps.map(function (s, i) {
      var st = s.state || 'todo';
      return h('div', { key: i, className: cx('if-step', st), style: { '--c': STEP[s.color] || 'var(--green)' } },
        h('i', null, st === 'done' ? '✓' : st === 'new' ? '+' : ''),
        h('b', null, s.title), s.note ? h('small', null, s.note) : null);
    }));
  }
  function Proposal(p) {
    return h('div', { className: 'if-prop' },
      h('p', { className: 'if-k' }, 'infome proposes a change ', h(AIBadge, null)),
      h('h3', null, p.title),
      p.reason ? h('p', { className: 'if-why' }, p.reason) : null,
      p.steps ? h(PathStepper, { steps: p.steps }) : null,
      h('div', { className: 'if-row' },
        h(Button, { variant: 'primary', onClick: p.onApprove }, 'Approve'),
        h(Button, { onClick: p.onEdit }, 'Edit'),
        h(TextLink, { muted: true, onClick: p.onDecline }, 'Decline'),
        p.cost ? h('span', { className: 'if-cost' }, p.cost) : null));
  }
  var EVL = { seen: 'Seen', partly: 'Partly', gap: 'Gap', none: 'Not observed', unclear: 'Unclear' };
  function EvidenceRow(p) {
    var st = p.state || 'none';
    return h('div', { className: cx('if-ev', st) },
      h('span', { className: 'if-evn' }, p.skill),
      h('span', { className: 'if-evs' }, EVL[st] || st),
      p.note ? h('small', null, p.note) : null);
  }
  function LevelBars(p) {
    var lv = p.levels || [];
    return h('div', { className: 'if-lv', style: { '--n': lv.length } }, lv.map(function (l, i) {
      return h('div', { key: i },
        h('div', { className: 'if-bar' }, h('i', { style: { '--h': (l.value || 0) + '%', '--c': STEP[l.color] || 'var(--coral)' } })),
        h('small', null, l.when), h('b', null, l.word), l.quote ? h('p', null, '"' + l.quote + '"') : null);
    }));
  }
  function MentorAnswer(p) {
    var held = !!p.held;
    return h('div', { className: 'if-chat' },
      p.question ? h('div', { className: 'if-me' }, p.question) : null,
      h('div', { className: 'if-bot' },
        p.tag ? h('p', { className: 'if-tag' }, p.tag) : null,
        held ? h('p', null, "I found an answer, but I couldn't match it to an approved source, so I won't guess. Ari can help.") : (p.answer || []).map(function (t, i) { return h('p', { key: i }, t); }),
        held ? null : h('div', null, (p.sources || []).map(function (s, i) { return h('span', { key: i, className: 'if-src' }, s); })),
        held ? h('div', { className: 'if-held' }, 'A message to your mentor is drafted below. Edit it, then send it yourself.') : null,
        h('details', { className: 'if-how' }, h('summary', null, 'How I answered'),
          h('ul', null, (p.how || []).map(function (x, i) { return h('li', { key: i, className: x.bad ? 'bad' : null }, x.text); })))));
  }
  var PERSON = /(anxi|nervous|shy|stress|introvert|extrovert|confiden|personality|culture fit|young|attitude|lazy|arrogant|timid)/i;
  function EditableNote(p) {
    var s = R.useState(false), editing = s[0], setEditing = s[1];
    var t = R.useState(p.text || ''), text = t[0], setText = t[1];
    var d = R.useState(text), draft = d[0], setDraft = d[1];
    var bad = p.checkPerson !== false && PERSON.test(draft);
    if (!editing) return h('div', { className: 'if-note' }, h('p', null, text ? '"' + text + '"' : h('span', { style: { color: 'var(--ink-3)' } }, 'Nothing written yet.')),
      h('span', { className: 'if-by' }, (p.by ? p.by + ' · ' : ''), h('button', { type: 'button', onClick: function () { setDraft(text); setEditing(true); } }, text ? 'Edit' : 'Write')));
    return h('div', { className: 'if-note' },
      h('textarea', { rows: 3, value: draft, 'aria-label': p.label || 'Note', onChange: function (e) { setDraft(e.target.value); } }),
      bad ? h('p', { className: 'if-warn' }, 'This describes the person, not the work. Write what you saw.') : null,
      h('div', { className: 'if-row' },
        h(Button, { variant: 'primary', 'aria-disabled': bad || !draft.trim(), onClick: function () { if (bad || !draft.trim()) return; setText(draft.trim()); setEditing(false); if (p.onSave) p.onSave(draft.trim()); } }, 'Save'),
        h(TextLink, { muted: true, onClick: function () { setEditing(false); } }, 'Cancel')));
  }
  function Callout(p) {
    return h('div', { className: cx('if-call', p.tone && p.tone !== 'note' && 'if-call-' + p.tone) }, h('span', null, p.title ? h('b', null, p.title + ' ') : null, p.children));
  }
  function Toast(p) {
    return h('div', { className: 'if-toast', role: 'status' }, h('span', null, p.children), p.onUndo ? h('button', { type: 'button', onClick: p.onUndo }, 'Undo') : null);
  }

  window.Infome = Object.assign(window.Infome || {}, {
    Button: Button, TextLink: TextLink, AskButton: AskButton, AIBadge: AIBadge, PathStepper: PathStepper, Proposal: Proposal,
    EvidenceRow: EvidenceRow, LevelBars: LevelBars, MentorAnswer: MentorAnswer, EditableNote: EditableNote, Callout: Callout, Toast: Toast
  });
})();
