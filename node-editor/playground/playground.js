/* Node Editor · sandbox for the portfolio.
   Built on the real editor's look (editor.css) and rules (03_Rules): one grey line, left = in / right = out,
   a line means "the next step starts when this one ends", lines out of one node play together, a node with
   lines in waits for all of them, a sound plays a delay after its step starts, a new step starts free.
   The game (Chest Rush) is made up. No company code or data. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); };

  // ---------------------------------------------------------------- the game's parts (made up)
  var KIND = {
    moment: {name: "Trigger", bg: "#6366f1", cap: "cap-moment"},
    wait: {name: "Wait", bg: "#9ca3af", cap: "cap-wait"},
    e2: {name: "2D entity", bg: "#06b6d4", cap: "cap-e2"},
    e2c: {name: "2D entity · driven by code", bg: "#3b82f6", cap: "cap-e2c"},
    e3: {name: "3D entity", bg: "#f97316", cap: "cap-e3"},
    e3c: {name: "3D entity · driven by code", bg: "#f97316", cap: "cap-e3"},
    sound: {name: "Sound", bg: "#ec4899", cap: "cap-sound"},
    note: {name: "Note", bg: "#eab308", cap: "cap-note"}
  };
  var W3D = {chest: ["idle", "shake", "open", "close"], key: ["spin", "unlock"]};
  var S2D = {win_callout: ["big_win", "nice", "jackpot"], coin_burst: ["burst"], sparkles: ["ring"], confetti: ["fall"]};
  var EFFECTS = ["coin_burst", "sparkles", "confetti"];
  var SOUNDS = ["chest_open", "coins_rain", "win_fanfare", "key_jingle"];
  var DUR = {idle: .4, shake: .6, open: .8, close: .5, spin: .8, unlock: .6, big_win: 1.1, nice: 1.1, jackpot: 1.1,
    burst: 1.0, ring: .8, fall: 1.2, coin_burst: 1.0, sparkles: .8, confetti: 1.2,
    chest_open: .5, coins_rain: .9, win_fanfare: 1.0, key_jingle: .5};
  var CALL = {big_win: "BIG WIN!", nice: "NICE!", jackpot: "JACKPOT!"};
  var BLOCKS = {
    entity3d: {name: "3D entity", kind: "e3", group: "3D", def: {entity: "chest", state: "open", drive: "animation"}, also: "3d model unity animator chest key state"},
    entity2d: {name: "2D entity", kind: "e2", group: "2D", def: {entity: "win_callout", state: "big_win", drive: "animation"}, also: "2d animate scene state"},
    callout: {name: "Win callout", kind: "e2", group: "2D", preset: true, def: {state: "big_win"}, also: "callout text win big nice jackpot"},
    effect: {name: "Coin effect", kind: "e2c", group: "2D", preset: true, def: {effect: "coin_burst"}, also: "effect particles coins sparkles confetti burst"},
    sound: {name: "Sound", kind: "sound", group: "Sound", def: {sound: "chest_open", delay: 0, until: "the sound ends"}, also: "audio sfx music play"},
    wait: {name: "Wait", kind: "wait", group: "Flow", def: {seconds: 0.3}, also: "pause delay hold"},
    note: {name: "Note", kind: "note", group: "Notes", def: {text: ""}, also: "comment explain remark"}
  };
  var LABEL = {entity: "Entity", state: "State", effect: "Effect", sound: "Sound", delay: "Delay", until: "Until", seconds: "Length", text: "Note"};

  // ---------------------------------------------------------------- state
  var S, base, uid, sel = null, wsel = null, view = {x: 40, y: 40, z: 1};
  var role = "animator", branch = "animator", branches = ["animator", "programmer"];
  var coachOpen = true, commits = [], commitDraft = "", played = false, page = "flow", unit = "s", bell = 0, tlOpen = true;
  var undoStack = [], redoStack = [];

  function fresh() {
    uid = 1;
    S = {nodes: [{id: "mo", block: "moment", x: 40, y: 40, p: {}}], wires: []};
    base = clone(S);
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function snap() { return JSON.stringify({S: S, uid: uid}); }
  function record() { undoStack.push(snap()); if (undoStack.length > 100) undoStack.shift(); redoStack.length = 0; }
  function restore(str) { var o = JSON.parse(str); S = o.S; uid = o.uid; sel = null; wsel = null; render(); }
  function node(id) { for (var i = 0; i < S.nodes.length; i++) if (S.nodes[i].id === id) return S.nodes[i]; return null; }
  function byCode(n) { return (n.block === "entity2d" || n.block === "entity3d") && n.p.drive === "code"; }
  function kindOf(n) { if (n.block === "moment") return "moment"; if (byCode(n)) return n.block === "entity3d" ? "e3c" : "e2c"; return BLOCKS[n.block].kind; }
  // keep the graph whole whatever happened (deletes, undo, drops): no line may point at a missing node
  function sanitize() {
    S.wires = S.wires.filter(function (w, i, all) {
      return node(w.a) && node(w.b) && w.a !== w.b && w.b !== "mo" && node(w.a).block !== "note" && node(w.b).block !== "note" &&
        all.findIndex(function (v) { return v.a === w.a && v.b === w.b; }) === i;
    });
    if (sel && !node(sel)) sel = null;
    if (wsel != null && !S.wires[wsel]) wsel = null;
  }

  // ---------------------------------------------------------------- titles
  function pretty(id) { var s = String(id).replace(/_/g, " "); return s.charAt(0).toUpperCase() + s.slice(1); }
  function title(n) {
    var p = n.p;
    switch (n.block) {
      case "moment": return "Chest tapped";
      case "entity3d": case "entity2d": return p.entity ? pretty(p.entity) : "(no entity)";
      case "callout": return "Win callout";
      case "effect": return "Coin effect";
      case "sound": return p.sound ? pretty(p.sound) : "(no sound)";
      case "wait": return "Wait " + p.seconds + "s";
      case "note": return "Note";
    }
  }
  function subtitle(n) {
    var p = n.p;
    switch (n.block) {
      case "entity3d": case "entity2d": case "callout": return p.state;
      case "effect": return p.effect;
      case "sound": return "play · " + p.delay + "s after the step starts";
    }
    return "";
  }
  function label(n) { var s = subtitle(n); return title(n) + (s && n.block !== "sound" ? " · " + s : ""); }
  // what a step does in the game: an entity and a state
  function actOf(n) {
    var p = n.p;
    if (n.block === "entity3d" || n.block === "entity2d") return {ent: p.entity, state: p.state};
    if (n.block === "callout") return {ent: "win_callout", state: p.state};
    if (n.block === "effect") return {ent: p.effect, state: (S2D[p.effect] || ["burst"])[0]};
    return null;
  }

  // ---------------------------------------------------------------- graph
  function reach() {
    var seen = {mo: true}, q = ["mo"];
    while (q.length) { var a = q.shift(); S.wires.forEach(function (w) { if (w.a === a && !seen[w.b]) { seen[w.b] = true; q.push(w.b); } }); }
    return seen;
  }
  function reaches(from, to) {
    var seen = {}, q = [from]; seen[from] = true;
    while (q.length) { var a = q.shift(); if (a === to) return true; S.wires.forEach(function (w) { if (w.a === a && !seen[w.b]) { seen[w.b] = true; q.push(w.b); } }); }
    return false;
  }
  function connect(a, b, quiet) {
    if (!node(a) || !node(b) || a === b || b === "mo") return false;
    if (node(a).block === "note" || node(b).block === "note") { if (!quiet) toast("A note sits on its node. It has no lines."); return false; }
    if (S.wires.some(function (w) { return w.a === a && w.b === b; })) return false;
    if (reaches(b, a)) { if (!quiet) toast("That line would make a loop. A flow only moves forward."); return false; }
    S.wires.push({a: a, b: b});
    return true;
  }
  function tail() {
    var r = reach(), best = node("mo");
    S.nodes.forEach(function (n) {
      if (!r[n.id] || n.block === "sound" || n.block === "note") return;
      var outs = S.wires.some(function (w) { return w.a === n.id && node(w.b).block !== "sound"; });
      if (!outs && n.x >= best.x) best = n;
    });
    return best;
  }

  // ---------------------------------------------------------------- problems: what stops the code from being written
  function num(v) { return typeof v === "number" ? v : (/^\s*\d*\.?\d+\s*$/.test(String(v)) ? parseFloat(v) : NaN); }
  function problems() {
    var r = reach(), list = [];
    S.nodes.forEach(function (n) {
      if (n.id === "mo") return;
      if (n.block === "note") return;
      if (!r[n.id]) { list.push({id: n.id, level: "warning", text: "Not connected. It won't play and it isn't in the code."}); return; }
      var p = n.p;
      if (n.block === "entity3d") {
        if (!p.entity) list.push({id: n.id, level: "blocked", text: "Pick a 3D entity."});
        else if (!W3D[p.entity]) list.push({id: n.id, level: "blocked", text: 'No 3D entity named "' + p.entity + '" in this game.'});
        else if (W3D[p.entity].indexOf(p.state) < 0) list.push({id: n.id, level: "blocked", text: p.entity + ' has no state "' + p.state + '".'});
      }
      if (n.block === "entity2d") {
        if (!p.entity) list.push({id: n.id, level: "blocked", text: "Pick a 2D entity."});
        else if (!S2D[p.entity]) list.push({id: n.id, level: "blocked", text: 'No 2D entity named "' + p.entity + '" in this game.'});
        else if (S2D[p.entity].indexOf(p.state) < 0) list.push({id: n.id, level: "blocked", text: p.entity + ' has no state "' + p.state + '".'});
      }
      if (n.block === "sound") {
        if (SOUNDS.indexOf(p.sound) < 0) list.push({id: n.id, level: "blocked", text: p.sound ? 'No sound named "' + p.sound + '".' : "Pick a sound."});
        var d = num(p.delay); if (isNaN(d) || d < 0 || d > 5) list.push({id: n.id, level: "blocked", text: "Delay must be seconds, 0 to 5."});
      }
      if (n.block === "wait") { var s = num(p.seconds); if (isNaN(s) || s < 0 || s > 5) list.push({id: n.id, level: "blocked", text: "Length must be seconds, 0 to 5."}); }
    });
    return list;
  }
  function blockedOf(id, probs) { return probs.filter(function (p) { return p.id === id && p.level === "blocked"; })[0]; }

  // ---------------------------------------------------------------- timing (Play, the timeline and the code all read this)
  function dur(n) {
    var p = n.p;
    if (n.block === "wait") { var s = num(p.seconds); return isNaN(s) ? 0 : Math.max(0, s); }
    if (n.block === "sound") return DUR[p.sound] || .5;
    var a = actOf(n); if (!a) return 0;
    return DUR[a.state] || .6;
  }
  function schedule() {
    var r = reach(), ids = Object.keys(r), indeg = {}, start = {mo: 0}, end = {mo: 0}, order = [];
    ids.forEach(function (i) { indeg[i] = S.wires.filter(function (w) { return w.b === i && r[w.a]; }).length; });
    var q = ids.filter(function (i) { return !indeg[i]; });
    while (q.length) {
      var a = q.shift(); order.push(a);
      S.wires.forEach(function (w) { if (w.a === a && r[w.b] && !--indeg[w.b]) q.push(w.b); });
    }
    order.forEach(function (id) {
      if (id === "mo") return;
      var n = node(id), ps = S.wires.filter(function (w) { return w.b === id && r[w.a]; }).map(function (w) { return node(w.a); });
      if (n.block === "sound") { var d = num(n.p.delay); start[id] = Math.max.apply(null, ps.map(function (p) { return start[p.id]; })) + (isNaN(d) ? 0 : d); }
      else start[id] = Math.max.apply(null, ps.map(function (p) { return p.block === "sound" ? start[p.id] : end[p.id]; }));
      end[id] = start[id] + dur(n);
    });
    var T = 0; order.forEach(function (id) { T = Math.max(T, end[id]); });
    return {order: order, start: start, end: end, r: r, T: T};
  }

  // ---------------------------------------------------------------- the code it writes
  function H(f, args) { return '<span class="k">' + f + "</span>(" + args.join(", ") + ")"; }
  function str(s) { return '<span class="s">"' + esc(s) + '"</span>'; }
  function nm(v) { return '<span class="nm">' + esc(v) + "</span>"; }
  function com(s) { return '<span class="c">-- ' + esc(s) + "</span>"; }
  function startLines(n) {
    var p = n.p;
    switch (n.block) {
      case "entity3d": return [p.drive === "code" ? H("playCode3D", [str(p.entity), str(p.state)]) : H("setState3D", [str(p.entity), str(p.state)])];
      case "entity2d": return [p.drive === "code" ? H("playCode2D", [str(p.entity), str(p.state)]) : H("setState2D", [str(p.entity), str(p.state)])];
      case "callout": return [H("setState2D", [str("win_callout"), str(p.state)])];
      case "effect": return [H("playEffect", [str(p.effect)])];
      case "wait": return [H("Wait", [nm(p.seconds)])];
      case "sound": return [H("playSound", [str(p.sound), "{ delay = " + nm(p.delay) + ", until = " + str(p.until) + " }"])];
    }
    return [];
  }
  function waitLines(n) {
    var a = actOf(n);
    if (!a) return [];
    return [n.block === "effect" ? H("WaitForEffectEnd", [str(a.ent)]) : byCode(n) ? H("WaitForCodeEnd", [str(a.ent)]) : H("WaitForStateEnd", [str(a.ent)])];
  }
  function code(snapshotS) {
    var keep = S; if (snapshotS) S = snapshotS;
    var L = [], add = function (t, id, ind, bad) { L.push({t: (ind ? new Array(ind + 1).join("    ") : "") + t, id: id || null, bad: !!bad}); };
    var sc = schedule(), probs = problems(), bl = probs.filter(function (p) { return p.level === "blocked"; });
    add(com("chestRush.flow · written by Node Editor from flow/" + branch));
    if (bl.length) add(com("✕ " + bl.length + " problem" + (bl.length > 1 ? "s" : "") + ": this code can't be written until " + (bl.length > 1 ? "they are" : "it is") + " fixed."), null, 0, true);
    add("");
    add('<span class="k">flow</span> ChestTappedFlow(params)', "mo");
    var soundsOf = function (id) { return S.wires.filter(function (w) { return w.a === id && sc.r[w.b] && node(w.b).block === "sound"; }).map(function (w) { return node(w.b); }); };
    var line = function (n, kind) {
      var b = blockedOf(n.id, probs);
      if (b) { if (kind === "start") add(com("✕ not written: " + b.text), n.id, 1, true); return; }
      (kind === "start" ? startLines(n) : waitLines(n)).forEach(function (t) { add(t, n.id, 1); });
    };
    var sounds = function (id) { soundsOf(id).forEach(function (s) { line(s, "start"); sounds(s.id); }); };
    sounds("mo");
    var steps = sc.order.filter(function (id) { return id !== "mo" && node(id).block !== "sound"; }), groups = [];
    steps.forEach(function (id) {
      var g = groups.filter(function (g) { return Math.abs(g.t - sc.start[id]) < 1e-6; })[0];
      if (g) g.ids.push(id); else groups.push({t: sc.start[id], ids: [id]});
    });
    groups.sort(function (a, b) { return a.t - b.t; }).forEach(function (g) {
      var ns = g.ids.map(node);
      if (ns.length > 1) add(com("these start together"), null, 1);
      ns.forEach(function (n) { line(n, "start"); sounds(n.id); });
      ns.forEach(function (n) { line(n, "wait"); });
    });
    if (!steps.length && !soundsOf("mo").length) add(com("nothing connected yet"), null, 1);
    add('<span class="k">flowend</span>', "mo");
    S = keep;
    return L;
  }
  function plain(L) { return L.map(function (l) { return l.t.replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&amp;/g, "&"); }); }

  // ---------------------------------------------------------------- changes since the last commit
  function changesList() {
    var out = [], bmap = {};
    base.nodes.forEach(function (n) { bmap[n.id] = n; });
    S.nodes.forEach(function (n) {
      if (n.id === "mo") return;
      var b = bmap[n.id];
      if (!b) {
        var ps = S.wires.filter(function (w) { return w.b === n.id; }).map(function (w) { return title(node(w.a)); });
        out.push({type: "add", id: n.id, html: "<b>+ " + esc(BLOCKS[n.block].name) + "</b> · " + esc(BLOCKS[n.block].preset ? subtitle(n) : label(n)) + "<small>" + (n.block === "note" ? "note" : ps.length ? "after " + esc(ps.join(", ")) : "not connected yet") + "</small>"});
        return;
      }
      Object.keys(n.p).forEach(function (k) {
        if (String(n.p[k]) !== String(b.p[k])) out.push({type: "value", id: n.id, key: k, old: b.p[k], html: "<b>" + esc(LABEL[k] || k) + '</b> <span class="old">' + esc(b.p[k]) + '</span> → <span class="new">' + esc(n.p[k]) + "</span><small>" + esc(title(b)) + "</small>"});
      });
    });
    base.nodes.forEach(function (b) { if (!node(b.id)) out.push({type: "remove", id: b.id, html: "<b>− " + esc(label(b)) + "</b><small>step removed</small>"}); });
    S.wires.forEach(function (w) {
      if (bmap[w.a] && bmap[w.b] && !base.wires.some(function (v) { return v.a === w.a && v.b === w.b; }))
        out.push({type: "wireadd", a: w.a, b: w.b, html: "<b>+ line</b> " + esc(title(node(w.a))) + " → " + esc(title(node(w.b)))});
    });
    base.wires.forEach(function (w) {
      if (node(w.a) && node(w.b) && !S.wires.some(function (v) { return v.a === w.a && v.b === w.b; }))
        out.push({type: "wiredel", a: w.a, b: w.b, html: "<b>− line</b> " + esc(title(node(w.a))) + " ✕ " + esc(title(node(w.b)))});
    });
    return out;
  }
  function undoChange(c) {
    record();
    if (c.type === "add") removeNode(c.id);
    else if (c.type === "value") node(c.id).p[c.key] = c.old;
    else if (c.type === "remove") {
      var b = clone(base.nodes.filter(function (n) { return n.id === c.id; })[0]); S.nodes.push(b);
      base.wires.forEach(function (w) { if ((w.a === c.id || w.b === c.id) && node(w.a) && node(w.b)) connect(w.a, w.b, true); });
    }
    else if (c.type === "wireadd") S.wires = S.wires.filter(function (w) { return !(w.a === c.a && w.b === c.b); });
    else if (c.type === "wiredel") connect(c.a, c.b, true);
    render();
  }
  function removeNode(id) {
    if (id === "mo") { toast("The machine moment comes from the programmer. It stays."); return; }
    S.wires = S.wires.filter(function (w) { return w.a !== id && w.b !== id; });
    S.nodes = S.nodes.filter(function (n) { return n.id !== id; });
    if (sel === id) sel = null;
  }

  // ---------------------------------------------------------------- render: nodes
  var nodesEl = $("nodes"), wiresEl = $("wires"), world = $("world"), canvas = $("canvas");
  function sel3(list, v, key) {
    var has = list.indexOf(v) >= 0;
    return '<select class="in" data-k="' + key + '">' + (has ? "" : '<option selected value="' + esc(v) + '">' + esc(v || "pick…") + "</option>") +
      list.map(function (o) { return "<option" + (o === v ? " selected" : "") + ">" + esc(o) + "</option>"; }).join("") + "</select>";
  }
  function row(l, input, chg, old) {
    return '<div class="row' + (chg ? " chg" : "") + '"><span class="l">' + esc(l) + '</span><span class="v">' + (chg ? '<span class="was">' + esc(old) + "</span>" : "") + input + "</span></div>";
  }
  // driven by: the animator's state, or the programmer's code
  function driveHtml(n, bnode) {
    var c = n.p.drive === "code", was = bnode && (bnode.p.drive || "animation") !== (n.p.drive || "animation");
    return '<div class="drivebar' + (was ? " chg" : "") + '"><span>Driven by</span><div class="drive" role="group" aria-label="Driven by">' +
      '<button type="button" data-drive="animation" class="animation' + (c ? "" : " on") + '" aria-pressed="' + !c + '">Animation</button>' +
      '<button type="button" data-drive="code" class="code' + (c ? " on" : "") + '" aria-pressed="' + c + '">Code</button></div></div>';
  }
  // settings of one node: shown in the inspector
  function fieldsHtml(n, bnode) {
    var p = n.p;
    var chg = function (key) { return bnode && String(bnode.p[key]) !== String(p[key]); };
    var old = function (key) { return bnode ? bnode.p[key] : ""; };
    var rows = "", drive = "";
    if (n.block === "wait") {
      rows += row("Seconds", '<input class="in' + (chg("seconds") ? " chg" : "") + '" data-k="seconds" value="' + esc(p.seconds) + '" inputmode="decimal"><span class="unit">s</span>', chg("seconds"), old("seconds"));
    } else if (n.block === "note") {
      rows += '<div class="row full"><textarea class="in" data-k="text" placeholder="Explain this part for the team">' + esc(p.text) + "</textarea></div>";
    } else if (n.block === "entity3d" || n.block === "entity2d") {
      var cat = n.block === "entity3d" ? W3D : S2D;
      drive = driveHtml(n, bnode);
      rows += row("Entity", '<input type="text" class="in ent' + (p.entity && !cat[p.entity] ? " bad" : "") + (chg("entity") ? " chg" : "") + '" data-k="entity" list="' + (n.block === "entity3d" ? "dl-3d" : "dl-2d") + '" value="' + esc(p.entity) + '" placeholder="Type a name or pick one">', chg("entity"), old("entity"));
      rows += row("State", cat[p.entity] ? sel3(cat[p.entity], p.state, "state") : '<span class="muted">' + (p.entity ? "no such entity" : "pick the entity first") + "</span>", chg("state"), old("state"));
    } else if (n.block === "callout") {
      rows += row("Entity", "<b>win_callout</b>");
      rows += row("State", sel3(S2D.win_callout, p.state, "state"), chg("state"), old("state"));
    } else if (n.block === "effect") {
      drive = '<div class="drivebar"><span>Driven by</span><div class="drive"><button type="button" disabled tabindex="-1">Animation</button><button type="button" class="on code" tabindex="-1">Code</button></div></div>';
      rows += row("Effect", sel3(EFFECTS, p.effect, "effect"), chg("effect"), old("effect"));
    } else if (n.block === "sound") {
      rows += row("Sound", '<input type="text" class="in ent' + (SOUNDS.indexOf(p.sound) < 0 ? " bad" : "") + '" data-k="sound" list="dl-sound" value="' + esc(p.sound) + '" placeholder="Type a name or pick one">', chg("sound"), old("sound"));
      rows += row("Delay", '<input class="in" data-k="delay" value="' + esc(p.delay) + '" inputmode="decimal"><span class="unit">s</span>', chg("delay"), old("delay"));
      rows += row("Until", sel3(["the sound ends", "the flow ends"], p.until, "until"), chg("until"), old("until"));
    }
    return {drive: drive, rows: rows};
  }
  // one short line under the title of a compact node
  function brief(n) {
    var p = n.p;
    switch (n.block) {
      case "entity3d": case "entity2d": return (p.entity || "?") + " · " + (p.state || "no state");
      case "callout": return (p.state || "") + " · animation";
      case "effect": return (p.effect || "") + " · code";
      case "sound": return (p.sound || "?") + " · " + (num(p.delay) ? p.delay + "s later" : (p.until === "the flow ends" ? "until the flow ends" : "until it ends"));
      case "wait": return "then continue";
      case "note": return String(p.text || "Empty note").slice(0, 34) + (String(p.text || "").length > 34 ? "…" : "");
    }
    return "";
  }
  function nodeHtml(n, probs, bnode) {
    var k = kindOf(n), b = blockedOf(n.id, probs);
    var ports = '<span class="port in"></span><span class="port out"></span>';
    var badge = b ? '<span class="badge blocked" title="' + esc(b.text) + '">!</span>' : "";
    var codeLine = role === "programmer" && n.block !== "note" ? plain([{t: (startLines(n)[0] || "")}])[0] : "";
    if (n.block === "moment")
      return '<div class="caption cap-moment">Trigger</div><div class="pill moment"><span class="label">Chest tapped</span><span class="sub">chest_tapped · from the game</span></div><span class="port out"></span><button type="button" class="quickadd" data-quick aria-label="Add a step after Chest tapped" title="Add the next step">+</button>';
    var tag = bnode ? "" : '<em class="newtag">new</em>';
    if (n.block === "entity2d" || n.block === "entity3d") tag += '<div class="minidrive"><button type="button" class="on" data-drive="' + (byCode(n) ? "animation" : "code") + '" title="Driven by ' + (byCode(n) ? "code. Click for animation" : "animation. Click for code") + '">' + (byCode(n) ? "Code" : "Animation") + "</button></div>";
    var quick = n.block === "note" ? "" : '<button type="button" class="quickadd" data-quick aria-label="Add a step after ' + esc(title(n)) + '" title="Add the next step">+</button>';
    return quick + '<div class="card compact k-' + k + '"><div class="head"><b>' + esc(title(n)) + "</b>" + (codeLine ? '<span class="codeline">' + esc(codeLine) + "</span>" : "<span>" + esc(brief(n)) + "</span>") + tag + "</div></div>" +
      (n.block === "note" ? "" : ports) + badge;
  }
  function renderNodes() {
    var probs = problems(), r = reach(), keep = {}, bmap = {};
    base.nodes.forEach(function (n) { bmap[n.id] = n; });
    S.nodes.forEach(function (n) {
      keep[n.id] = true;
      var el = nodesEl.querySelector('[data-id="' + n.id + '"]');
      if (!el) { el = document.createElement("div"); el.className = "node"; el.dataset.id = n.id; nodesEl.appendChild(el); if (n.born) el.classList.add("born"); delete n.born; }
      var bn = bmap[n.id];
      var sig = JSON.stringify([n.p, role, page, blockedOf(n.id, probs) || 0, bn ? bn.p : 0]);
      if (el.dataset.sig !== sig) { el.dataset.sig = sig; el.innerHTML = nodeHtml(n, probs, bn); }
      el.style.left = n.x + "px"; el.style.top = n.y + "px";
      el.classList.toggle("sel", sel === n.id);
      el.classList.toggle("loose", !r[n.id] && n.block !== "note");
      el.classList.toggle("err", !!blockedOf(n.id, probs));
      el.classList.toggle("added", !bn && n.id !== "mo");
      el.classList.toggle("changed", !!bn && JSON.stringify(bn.p) !== JSON.stringify(n.p));
    });
    Array.prototype.slice.call(nodesEl.children).forEach(function (el) { if (!keep[el.dataset.id]) el.remove(); });
    document.body.classList.toggle("has-sel", !!sel);
    renderInspector();
  }
  // ---------------------------------------------------------------- inspector: the selected node's settings
  var rtab = "node", lastSel = null;
  function renderInspector() {
    if (sel && sel !== lastSel) rtab = "node";
    lastSel = sel;
    var el = $("inspector"), n = sel && node(sel), cnt = changesList().length;
    $("chgCount").textContent = cnt || ""; $("chgCount").hidden = !cnt;
    $("rtNode").classList.toggle("on", rtab === "node"); $("rtChanges").classList.toggle("on", rtab === "changes");
    document.body.classList.toggle("show-changes", rtab === "changes");
    el.hidden = rtab !== "node"; $("changes").hidden = rtab !== "changes";
    if (rtab !== "node") return;
    if (n && el.dataset.id === n.id && el.contains(document.activeElement) && document.activeElement !== el) return;
    var foot = '<div class="insp-foot"><button type="button" class="btn wide" data-go-changes' + (cnt ? "" : " disabled") + ">" + (cnt ? "Your changes (" + cnt + ") · commit" : "No changes yet") + "</button></div>";
    if (!n) {
      var sc0 = schedule(), probs0 = problems();
      el.dataset.id = "";
      var steps = sc0.order.filter(function (id) { return id !== "mo"; }).map(node);
      var loose = S.nodes.filter(function (x) { return x.id !== "mo" && !sc0.r[x.id]; });
      var rowOf = function (x, t) { var kk = kindOf(x); return '<button type="button" class="outline-row" data-pick="' + x.id + '"><span class="sw tile-s k-' + kk + '"></span><span class="o-t"><b>' + esc(title(x)) + "</b><small>" + esc(brief(x)) + '</small></span><span class="o-time">' + t + "</span></button>"; };
      el.innerHTML = '<div class="insp-body"><div class="insp-empty"><div class="insp-title"><b>chestRush</b><span>Scene: Treasure room · Trigger: Chest tapped</span></div>' +
        '<dl class="insp-stats"><div><dt>Steps</dt><dd>' + (S.nodes.length - 1) + '</dd></div><div><dt>Length</dt><dd>' + sc0.T.toFixed(2) + 's</dd></div><div><dt>Changes</dt><dd>' + cnt + "</dd></div></dl></div>" +
        '<section class="insp-sec"><h5>In order</h5>' + (steps.length ? '<div class="outline">' + steps.map(function (x) { return rowOf(x, sc0.start[x.id].toFixed(2) + "s"); }).join("") + "</div>" : '<p class="muted">Nothing after the trigger yet.</p>') +
        (loose.length ? '<h5 class="o-loose">Not connected</h5><div class="outline">' + loose.map(function (x) { return rowOf(x, "–"); }).join("") + "</div>" : "") + "</section>" +
        (probs0.length ? '<section class="insp-sec"><h5>Problems</h5>' + probs0.map(function (p) { return '<button type="button" class="insp-err as-row" data-pick="' + p.id + '">' + esc(label(node(p.id))) + " · " + esc(p.text) + "</button>"; }).join("") + "</section>" : "") +
        '<p class="muted insp-hint">Select a node to change its settings.</p></div>' + foot;
      return;
    }
    var probs = problems(), b = blockedOf(n.id, probs), bn = null, k = kindOf(n), sc = schedule();
    base.nodes.forEach(function (x) { if (x.id === n.id) bn = x; });
    el.dataset.id = n.id;
    var kindName = n.block === "moment" ? "Trigger · from the game" : KIND[k].name + (BLOCKS[n.block] && BLOCKS[n.block].preset ? " · " + BLOCKS[n.block].name : "");
    var h = '<div class="insp-head k-' + k + '"><span class="tile"></span><div><b>' + esc(title(n)) + "</b><span>" + esc(kindName) + '</span></div><button type="button" class="insp-x" data-close aria-label="Close">×</button></div>';
    if (n.block === "moment") {
      h += '<section class="insp-sec"><h5>About</h5><p class="muted">The game fires <code>chest_tapped</code> when the player taps the chest. The programmer owns this hook, so it stays.</p></section>';
    } else {
      var f = fieldsHtml(n, bn);
      h += '<section class="insp-sec card k-' + k + '"><h5>Settings</h5>' + f.drive + '<div class="rows">' + f.rows + "</div></section>";
    }
    if (b) h += '<div class="insp-err">✕ ' + esc(b.text) + "</div>";
    if (n.block !== "note") {
      var on = sc.r[n.id];
      h += '<section class="insp-sec"><h5>Timing</h5>' + (on ? '<dl class="insp-dl"><div><dt>Starts</dt><dd>' + sc.start[n.id].toFixed(2) + 's</dd></div><div><dt>Ends</dt><dd>' + sc.end[n.id].toFixed(2) + 's</dd></div><div><dt>Length</dt><dd>' + (sc.end[n.id] - sc.start[n.id]).toFixed(2) + "s</dd></div></dl>" : '<p class="muted">Not connected yet. Draw a line into it to place it in time.</p>') + "</section>";
      var L = n.block === "moment" ? ['<span class="k">flow</span> ChestTappedFlow(params)'] : startLines(n);
      if (L.length) h += '<section class="insp-sec"><h5>Code it writes</h5><div class="insp-code">' + L.map(function (t) { return "<div>" + t + "</div>"; }).join("") + "</div></section>";
    }
    if (n.block !== "moment") h += '<div class="insp-actions"><button type="button" class="btn ghost danger" data-delete>Delete node</button></div>';
    el.innerHTML = '<div class="insp-body">' + h + "</div>" + foot;
  }
  function anchor(id, side) {
    var el = nodesEl.querySelector('[data-id="' + id + '"]'); if (!el) return [0, 0];
    var box = el.querySelector(".card,.pill") || el;
    return [el.offsetLeft + box.offsetLeft + (side === "out" ? box.offsetWidth : 0), el.offsetTop + box.offsetTop + box.offsetHeight / 2];
  }
  function curve(a, b) { var dx = Math.max(40, Math.abs(b[0] - a[0]) * .5); return "M" + a[0] + "," + a[1] + " C" + (a[0] + dx) + "," + a[1] + " " + (b[0] - dx) + "," + b[1] + " " + b[0] + "," + b[1]; }
  var temp = null;
  function drawWires() {
    var h = "";
    S.wires.forEach(function (w, i) {
      var d = curve(anchor(w.a, "out"), anchor(w.b, "in"));
      h += '<path d="' + d + '" class="' + (wsel === i ? "sel " : "") + (w.lit ? "lit" : "") + '"/><path d="' + d + '" class="hit" data-w="' + i + '"/>';
    });
    if (temp) h += '<path class="temp" d="' + curve(temp.a, temp.b) + '"/>';
    wiresEl.innerHTML = h;
  }
  // ports sit on the card/pill middle, not on the caption
  function placePorts() {
    Array.prototype.slice.call(nodesEl.children).forEach(function (el) {
      var box = el.querySelector(".card,.pill"); if (!box) return;
      var y = box.offsetTop + box.offsetHeight / 2 - 5;
      var i = el.querySelector(".port.in"), o = el.querySelector(".port.out");
      if (i) { i.style.left = (box.offsetLeft - 5) + "px"; i.style.right = "auto"; i.style.top = y + "px"; }
      if (o) { o.style.left = (box.offsetLeft + box.offsetWidth - 5) + "px"; o.style.right = "auto"; o.style.top = y + "px"; }
    });
  }

  // ---------------------------------------------------------------- render: panels
  function renderBlocks() {
    var groups = ["Flow", "2D", "3D", "Sound", "Notes"], h = "";
    groups.forEach(function (g) {
      Object.keys(BLOCKS).forEach(function (id) {
        var b = BLOCKS[id]; if (b.group !== g || b.preset) return;
        h += '<button type="button" class="blk' + (b.preset ? " preset" : "") + '" data-block="' + id + '"><span class="sw tile-s k-' + b.kind + '"></span>' + esc(b.name) + "</button>";
      });
    });
    $("blocks").innerHTML = h;
  }
  function renderLegend() {
    $("legend").innerHTML = ["moment", "wait", "e2", "e2c", "e3", "sound", "note"].map(function (k) {
      return '<span><i style="background:' + KIND[k].bg + (k === "wait" ? ";border:1px solid #c9cbf5" : "") + '"></i>' + esc(KIND[k].name) + "</span>";
    }).join("") + "<span>Left = in · right = out · a line: the next step starts when this one ends · several lines out start together · several lines in wait for all</span>";
  }
  function renderTop() {
    $("viewAnimator").classList.toggle("on", role === "animator");
    $("viewProgrammer").classList.toggle("on", role === "programmer");
    document.body.classList.toggle("programmer-view", role === "programmer");
    $("tabFlow").classList.toggle("on", page === "flow");
    $("tabReview").classList.toggle("on", page === "review");
    var waiting = commits.filter(function (c) { return c.status === "waiting"; }).length;
    $("reviewCount").hidden = !waiting; $("reviewCount").textContent = waiting;
    $("bellCount").hidden = !bell; $("bellCount").textContent = bell;
    $("branchSel").innerHTML = branches.map(function (b) { return "<option" + (b === branch ? " selected" : "") + ' value="' + b + '">flow/' + b + "</option>"; }).join("") + '<option value="__new">+ New branch…</option>';
    $("undoBtn").disabled = !undoStack.length; $("redoBtn").disabled = !redoStack.length;
    $("emptyHint").hidden = !(page === "flow" && role === "animator" && S.nodes.length === 1 && !document.body.classList.contains("live"));
    $("me").innerHTML = role === "programmer" ? "<b>You</b> · Developer" : "<b>You</b> · 3D Animator";
    $("stageWrap").hidden = page !== "flow"; $("review").hidden = page !== "review"; $("timeline").hidden = page !== "flow";
    $("codepane").hidden = role !== "programmer";
  }
  function renderWho() {
    $("who").innerHTML = "<b>You</b> · " + (role === "programmer" ? "Developer" : "3D Animator") + '<div class="muted">' +
      (role === "programmer" ? "Reviews the animators' branches and commits the final code." : "Commits go to <code>flow/" + esc(branch) + "</code>. The programmer makes the final commit.") + "</div>";
  }
  function renderInbox() {
    var waiting = commits.filter(function (c) { return c.status === "waiting"; });
    $("inbox").innerHTML = '<section class="sec"><button type="button" class="sechead static"><span>To review</span><i>▾</i></button><div class="secbody">' +
      (waiting.length ? waiting.map(function (c) { return '<button type="button" class="inboxitem" data-open="' + c.id + '"><b>' + esc(c.author) + "</b> · flow/" + esc(c.branch) + '<span class="msg">' + esc(c.message) + '</span><span class="counts"><span>' + c.changes.length + " changes</span></span></button>"; }).join("")
        : '<div class="muted">Nothing waits for you. ✓</div>') + "</div></section>";
  }
  function renderChanges() {
    var list = changesList(), probs = problems(), bl = probs.filter(function (p) { return p.level === "blocked"; });
    var h = "<h4>Your changes</h4>";
    if (!list.length) h += '<div class="empty">Add a step after the selected node, or change a value inside a node.</div>';
    h += list.map(function (c, i) { return '<div class="chg-item"><div class="t">' + c.html + '</div><button type="button" data-undo="' + i + '" aria-label="Undo">×</button></div>'; }).join("");
    if (probs.length) h += '<div class="problems">' + probs.map(function (p) {
      return '<div class="warn ' + p.level + '" data-go="' + p.id + '"><b>' + esc(label(node(p.id))) + "</b> · " + esc(p.text) + "</div>";
    }).join("") + "</div>";
    var target = "Commit to flow/" + esc(branch);
    if (bl.length) target = "Fix " + bl.length + " problem" + (bl.length > 1 ? "s" : "") + " to commit";
    h += '<textarea id="commitMsg" placeholder="What did you change and why?">' + esc(commitDraft) + "</textarea>";
    h += '<button type="button" class="btn primary wide" id="commitBtn"' + (list.length && !bl.length ? "" : " disabled") + ">" + target + "</button>";
    if (list.length) {
      var L = code();
      h += '<details class="gen"' + (genOpen ? " open" : "") + ' id="genBox"><summary>Code it writes</summary><div class="codebody" style="max-height:220px;margin-top:8px;border-radius:8px;background:#141418">' + L.map(function (l) { return '<div class="ln' + (l.bad ? " bad" : "") + '">' + l.t + "</div>"; }).join("") + "</div></details>";
    }
    var last = commits[commits.length - 1];
    if (last && last.mine === role) h += '<div class="done-note">' + (last.status === "approved" ? "✓ " + esc(last.id) + " was approved. The final code is " + esc(last.final) + " on main." : last.status === "returned" ? "↩ " + esc(last.id) + " came back from the programmer." : "Committed " + esc(last.id) + " to flow/" + esc(last.branch) + ". The programmer got a message.") + "</div>";
    $("changes").innerHTML = h;
  }
  var genOpen = false;
  function renderTask() {
    var r = reach(), has = function (f) { return S.nodes.some(function (n) { return r[n.id] && n.id !== "mo" && f(n); }); };
    var probs = problems(), clean = !probs.some(function (p) { return p.level === "blocked"; });
    var ok = {
      state: has(function (n) { return n.block === "entity3d"; }),
      effect: has(function (n) { return n.block === "effect" || (n.block === "entity2d" && EFFECTS.indexOf(n.p.entity) >= 0); }),
      callout: has(function (n) { return n.block === "callout" || (n.block === "entity2d" && n.p.entity === "win_callout"); }),
      sound: has(function (n) { return n.block === "sound"; }),
      play: played,
      commit: commits.length > 0,
      review: commits.some(function (c) { return c.status === "approved"; })
    };
    var items = [
      ["state", 'Add a <b class="cap-e3">3D entity</b> state after <b class="cap-moment">Chest tapped</b>'],
      ["effect", 'Add a <b class="cap-e2c">coin effect</b>'],
      ["callout", 'Add a <b class="cap-e2">win callout</b>'],
      ["sound", 'Add a <b class="cap-sound">sound</b>'],
      ["play", "Press <b>▶ Play</b> and watch the game"],
      ["commit", "Commit to <code>flow/animator</code>"],
      ["review", 'View as <b style="color:#c9baff">Programmer</b>: review, approve']
    ];
    var next = null, done = items.filter(function (it) { return ok[it[0]]; }).length;
    var list = items.map(function (it) { var cls = ok[it[0]] ? "ok" : (!next ? (next = it[0], "next") : ""); return '<li class="' + cls + '"><i></i><span>' + it[1] + "</span></li>"; }).join("");
    var nextText = next ? items.filter(function (it) { return it[0] === next; })[0][1] : "All done";
    $("task").classList.toggle("open", coachOpen);
    $("task").innerHTML = '<button type="button" class="coach-head" id="coachToggle" aria-expanded="' + coachOpen + '"><span class="coach-count">' + done + "/" + items.length + '</span><span class="coach-next">' + (coachOpen ? "Try it" : "Next: " + nextText) + '</span><i>' + (coachOpen ? "▴" : "▾") + "</i></button>" +
      (coachOpen ? '<div class="coach-body"><ol>' + list + "</ol>" + (!clean ? '<div class="muted" style="margin-top:6px;font-size:11px">Something is wrong in the flow: see the red marks.</div>' : "") +
      '<div class="coach-actions"><button type="button" id="showMe">Build it for me</button><button type="button" id="startOver">Start from empty</button></div></div>' : "");
    $("coachToggle").addEventListener("click", function () { coachOpen = !coachOpen; renderTask(); setTimeout(fit, 30); });
    if (coachOpen) { $("showMe").addEventListener("click", showMe); $("startOver").addEventListener("click", startOver); }
  }
  function renderCode() {
    if (role !== "programmer") return;
    var L = code(), first = null;
    $("codeWhere").textContent = "· the code for flow/" + branch + " · click a line to find its node";
    $("codeBody").innerHTML = L.map(function (l, i) {
      var hl = sel && l.id === sel;
      var ln = l.id && l.id !== "mo" && node(l.id);
      return '<div class="ln' + (ln ? " linked k-" + kindOf(ln) : "") + (hl ? " hl" : "") + (l.bad ? " bad" : "") + '" data-id="' + (l.id || "") + '"><span class="n">' + (i + 1) + "</span>" + l.t + "</div>";
    }).join("");
    var h = $("codeBody").querySelector(".ln.hl"); if (h) h.scrollIntoView({block: "nearest"});
  }
  function renderTimeline() {
    var sc = schedule(), rows = [];
    sc.order.forEach(function (id) {
      if (id === "mo") return; var n = node(id);
      rows.push({n: n, start: sc.start[id], d: dur(n)});
    });
    var T = Math.max(1, Math.ceil((sc.T + .2) * 2) / 2);
    $("timelineSub").textContent = "0 = Chest tapped · Treasure room " + sc.T.toFixed(2) + "s";
    $("timelineBody").hidden = !tlOpen;
    $("timelineTab").querySelector(".chev").textContent = tlOpen ? "▾" : "▸";
    if (!tlOpen) return;
    var pct = function (s) { return (s / T * 100) + "%"; };
    var ruler = '<div class="ruler">';
    for (var s = 0; s <= T + 1e-9; s += .5) {
      var major = Math.abs(s - Math.round(s)) < 1e-9;
      ruler += '<i style="left:' + pct(s) + ";height:" + (major ? 8 : 4) + 'px"></i>';
      if (major) ruler += '<span style="left:' + pct(s) + '">' + (unit === "s" ? s + "s" : "f" + Math.round(s * 24)) + "</span>";
    }
    ruler += "</div>";
    var bmap = {}; base.nodes.forEach(function (n) { bmap[n.id] = n; });
    $("timelineRows").innerHTML = rows.length ? ruler + rows.map(function (r) {
      var n = r.n, len = unit === "s" ? (+r.d.toFixed(2)) + "s" : Math.round(r.d * 24) + "f";
      var k = kindOf(n), cls = "tlbar2 k-" + k + (n.id === sel ? " sel" : "") + (!bmap[n.id] || JSON.stringify(bmap[n.id].p) !== JSON.stringify(n.p) ? " chg" : "");
      return '<div class="tlrow"><div class="nm">' + esc(title(n)) + " <span>· " + esc(n.block === "sound" ? "sound" : subtitle(n) || BLOCKS[n.block].name) + '</span></div><div class="tr"><div class="' + cls + '" data-reveal="' + n.id + '" style="left:' + pct(r.start) + ";width:" + Math.max(1.2, r.d / T * 100) + '%">' + len + "</div></div></div>";
    }).join("") : '<div class="muted" style="padding:6px 0;color:#6b6b75">Nothing connected after Chest tapped yet.</div>';
  }
  function renderReview() {
    var list = commits.slice().reverse();
    var h = '<h2>Review</h2><div class="lead">' + (role === "programmer" ? "Check what the animators changed and the code it writes, then commit the final code or send it back." : "Your commits and what the programmer decided.") + "</div>";
    if (!list.length) h += '<div class="muted">Nothing committed yet. Build a flow, then commit it from the right panel.</div>';
    list.forEach(function (c) {
      var status = {waiting: "Waiting for review", approved: "Approved · final", returned: "Returned"}[c.status];
      h += '<div class="rv"><div class="hd"><span class="st ' + c.status + '">' + status + "</span><b>" + esc(c.author) + '</b><span class="muted">flow/' + esc(c.branch) + " · " + esc(c.id) + '</span><span class="msg">' + esc(c.message) + '</span><span class="spacer"></span><span class="muted">' + c.changes.length + " changes</span></div>";
      h += '<div class="bd"><h4>Changes</h4>' + c.changes.map(function (x) { return '<div class="chg-item"><div class="t">' + x + "</div></div>"; }).join("");
      h += "<h4>Code it writes</h4><pre>" + diff(c.prev, c.code).map(function (d) { return '<span class="' + d[0] + '">' + (d[0] === "add" ? "+ " : d[0] === "del" ? "− " : "  ") + esc(d[1]) + "</span>"; }).join("") + "</pre>";
      if (role === "programmer" && c.status === "waiting") h += '<div class="acts"><button type="button" class="btn good" data-approve="' + c.id + '">Approve · commit final code</button><button type="button" class="btn bad" data-return="' + c.id + '">Send back</button></div>';
      if (c.status === "approved") h += '<div class="done-note">Final code committed as <b>' + esc(c.final) + "</b> on main: code and art together, one message.</div>";
      h += "</div></div>";
    });
    $("review").innerHTML = h;
  }
  // a small line diff (longest common subsequence) for the review
  function diff(a, b) {
    var m = a.length, n = b.length, t = [], i, j;
    for (i = 0; i <= m; i++) { t.push(new Array(n + 1).fill(0)); }
    for (i = m - 1; i >= 0; i--) for (j = n - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    var out = []; i = 0; j = 0;
    while (i < m && j < n) { if (a[i] === b[j]) { out.push(["", a[i]]); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) out.push(["del", a[i++]]); else out.push(["add", b[j++]]); }
    while (i < m) out.push(["del", a[i++]]); while (j < n) out.push(["add", b[j++]]);
    return out;
  }
  function render() {
    sanitize();
    renderTop(); renderNodes(); placePorts(); drawWires(); renderWho(); renderInbox(); renderChanges(); renderTask(); renderCode(); renderTimeline();
    if (page === "review") renderReview();
  }
  function applyView() { world.style.transform = "translate(" + view.x + "px," + view.y + "px) scale(" + view.z + ")"; }

  // ---------------------------------------------------------------- adding steps
  function free(x, y) { return !S.nodes.some(function (n) { return Math.abs(n.x - x) < 250 && Math.abs(n.y - y) < 80; }); }
  function place(x, y) {
    var tries = [[0, 0], [0, 92], [0, -92], [0, 184], [0, -184], [0, 276]];
    for (var i = 0; i < tries.length; i++) { var a = Math.max(0, x + tries[i][0]), b = Math.max(0, y + tries[i][1]); if (free(a, b)) return [a, b]; }
    return [Math.max(0, x), Math.max(0, y)];
  }
  function makeNode(block, x, y, preset) {
    var p = clone(BLOCKS[block].def); if (preset) Object.keys(preset).forEach(function (k) { p[k] = preset[k]; });
    var n = {id: "n" + (uid++), block: block, x: Math.round(x), y: Math.round(y), p: p, born: true};
    S.nodes.push(n); return n;
  }
  function addAfter(block, parentId, preset) {
    record();
    if (!building) coachOpen = false;
    var par = node(parentId) || node("mo");
    var pos = block === "sound" ? place(par.x + 276, par.y + 92) : block === "note" ? place(par.x, par.y - 110) : place(par.x + 276, par.y);
    var n = makeNode(block, pos[0], pos[1], preset);
    if (block !== "note") connect(par.id, n.id, true);
    if (block === "sound") toast("The sound plays with " + title(par) + ", " + n.p.delay + "s after it starts.");
    sel = block === "sound" ? par.id : n.id; wsel = null;
    render(); if (!building) keepInView(n); return n;
  }
  function addAt(block, wx, wy, preset, from) {
    record();
    if (!building) coachOpen = false;
    var n = makeNode(block, wx, wy, preset);
    if (from) connect(from, n.id); sel = n.id; wsel = null;
    if (!from && block !== "note") toast("A new step starts free. Drag from its right side to connect it, or drop it on the step it comes after.");
    render(); return n;
  }

  // ---------------------------------------------------------------- pointer
  function toWorld(cx, cy) { var r = canvas.getBoundingClientRect(); return [(cx - r.left - view.x) / view.z, (cy - r.top - view.y) / view.z]; }
  function overNode(cx, cy, exceptId) {
    var els = document.elementsFromPoint(cx, cy);
    for (var i = 0; i < els.length; i++) { var n = els[i].closest && els[i].closest(".node"); if (n && n.dataset.id !== exceptId) return n; }
    return null;
  }
  var drag = null, lastMouse = [0, 0], embedded = window.top !== window, engaged = false, hinted = false;
  document.addEventListener("pointerdown", function () { engaged = true; }, true);
  canvas.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    if (e.target.closest(".search,.ctxmenu,.gamewin,.zoom,.groupbtns,.livebar")) return;
    closeMenus();
    if (document.body.classList.contains("live")) return;
    var el = e.target.closest(".node"), port = e.target.closest(".port");
    if (e.target.closest("input,select,textarea,button")) { if (el && sel !== el.dataset.id) { sel = el.dataset.id; wsel = null; renderNodes(); renderCode(); } return; }
    e.preventDefault(); canvas.focus();
    if (port && el) {
      if (port.classList.contains("out")) { drag = {type: "wire", a: el.dataset.id}; temp = {a: anchor(el.dataset.id, "out"), b: toWorld(e.clientX, e.clientY)}; drawWires(); }
      else {
        var i = S.wires.map(function (w) { return w.b; }).lastIndexOf(el.dataset.id);
        if (i >= 0) { record(); var a = S.wires[i].a; S.wires.splice(i, 1); drag = {type: "wire", a: a, pulled: true}; temp = {a: anchor(a, "out"), b: toWorld(e.clientX, e.clientY)}; render(); }
      }
      return;
    }
    if (el) {
      sel = el.dataset.id; wsel = null;
      var n = node(sel), w = toWorld(e.clientX, e.clientY);
      drag = {type: "move", n: n, dx: w[0] - n.x, dy: w[1] - n.y, moved: false, before: snap()};
      el.classList.add("drag"); renderNodes(); drawWires(); renderCode(); renderTimeline();
      return;
    }
    if (e.target.dataset && e.target.dataset.w != null) { wsel = +e.target.dataset.w; sel = null; renderNodes(); drawWires(); return; }
    drag = {type: "pan", x0: e.clientX, y0: e.clientY, vx: view.x, vy: view.y, moved: false};
    canvas.classList.add("panning");
  });
  window.addEventListener("pointermove", function (e) {
    lastMouse = [e.clientX, e.clientY];
    if (pdrag) movePalette(e);
    if (!drag) return;
    if (drag.type === "pan") {
      var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      view.x = drag.vx + dx; view.y = drag.vy + dy; applyView();
    } else if (drag.type === "move") {
      var w = toWorld(e.clientX, e.clientY);
      drag.n.x = Math.max(0, Math.round(w[0] - drag.dx)); drag.n.y = Math.max(0, Math.round(w[1] - drag.dy)); drag.moved = true;
      var el = nodesEl.querySelector('[data-id="' + drag.n.id + '"]'); el.style.left = drag.n.x + "px"; el.style.top = drag.n.y + "px";
      markTarget(drag.n.id !== "mo" && !S.wires.some(function (x) { return x.b === drag.n.id; }) ? overNode(e.clientX, e.clientY, drag.n.id) : null);
      drawWires();
    } else if (drag.type === "wire") {
      temp.b = toWorld(e.clientX, e.clientY); drawWires();
      var t = overNode(e.clientX, e.clientY, drag.a); markTarget(t && t.dataset.id !== "mo" ? t : null);
    }
  });
  function markTarget(t) { nodesEl.querySelectorAll(".target").forEach(function (n) { n.classList.remove("target"); }); if (t) t.classList.add("target"); }
  window.addEventListener("pointerup", function (e) {
    if (pdrag) endPalette(e);
    if (!drag) return;
    var d = drag; drag = null; canvas.classList.remove("panning"); markTarget(null);
    if (d.type === "pan") { if (!d.moved) { sel = null; wsel = null; renderNodes(); drawWires(); renderCode(); renderTimeline(); } return; }
    if (d.type === "move") {
      nodesEl.querySelector('[data-id="' + d.n.id + '"]').classList.remove("drag");
      if (!d.moved) return;
      undoStack.push(d.before); redoStack.length = 0;
      // a free step dropped on another step comes after it
      var t = d.n.id !== "mo" && !S.wires.some(function (x) { return x.b === d.n.id; }) ? overNode(e.clientX, e.clientY, d.n.id) : null;
      if (t && connect(t.dataset.id, d.n.id)) { var p = node(t.dataset.id), pos = place(p.x + 300, p.y); d.n.x = pos[0]; d.n.y = pos[1]; toast(title(d.n) + " now starts when " + title(p) + " ends."); }
      render(); return;
    }
    if (d.type === "wire") {
      temp = null;
      var t2 = overNode(e.clientX, e.clientY, d.a);
      if (t2) {
        if (!d.pulled) record();
        if (connect(d.a, t2.dataset.id)) {
          var b = node(t2.dataset.id);
          if (b.block === "sound") toast(b.p.sound + " plays with " + title(node(d.a)) + ", " + b.p.delay + "s after it starts.");
          else if (S.wires.filter(function (w) { return w.a === d.a && node(w.b).block !== "sound"; }).length > 1) toast("Two lines out of one node: those steps start together.");
          else if (S.wires.filter(function (w) { return w.b === b.id; }).length > 1) toast("Two lines in: this step waits for both.");
        }
        render();
      } else if (e.target.closest && e.target.closest("#canvas")) {
        // dropped in empty space: search for the step that comes next, like the real editor
        render(); var r = canvas.getBoundingClientRect();
        openSearch(e.clientX - r.left, e.clientY - r.top, {from: d.a, at: toWorld(e.clientX, e.clientY)});
      } else render();
    }
  });
  // wheel zooms around the cursor
  canvas.addEventListener("wheel", function (e) {
    if (e.target.closest(".search,.ctxmenu,.gamewin,select")) return;
    // inside the portfolio page the wheel scrolls the page until the visitor clicks into the editor
    if (embedded && !engaged) { if (!hinted) { hinted = true; toast("Click the canvas first, then the wheel zooms."); } return; }
    e.preventDefault();
    var r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    var z = Math.max(.3, Math.min(2.2, view.z * Math.exp(-e.deltaY * .0015)));
    view.x = mx - (mx - view.x) * z / view.z; view.y = my - (my - view.y) * z / view.z; view.z = z; applyView();
  }, {passive: false});
  function zoomBy(f) { var r = canvas.getBoundingClientRect(), mx = r.width / 2, my = r.height / 2, z = Math.max(.3, Math.min(2.2, view.z * f)); view.x = mx - (mx - view.x) * z / view.z; view.y = my - (my - view.y) * z / view.z; view.z = z; applyView(); }
  function fit() {
    var minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    Array.prototype.slice.call(nodesEl.children).forEach(function (el) { minx = Math.min(minx, el.offsetLeft); miny = Math.min(miny, el.offsetTop - 24); maxx = Math.max(maxx, el.offsetLeft + el.offsetWidth); maxy = Math.max(maxy, el.offsetTop + el.offsetHeight); });
    var W = canvas.clientWidth, Hh = canvas.clientHeight, pad = 24;
    var t = $("task"), top = t && t.offsetParent && !document.body.classList.contains("live") ? t.offsetTop + t.offsetHeight + 24 : 60;
    var availH = Hh - top - 50, availW = W - pad * 2;
    var z = Math.max(.35, Math.min(1.05, availW / (maxx - minx), availH / (maxy - miny)));
    view.z = z; view.x = (W - (maxx - minx) * z) / 2 - minx * z; view.y = top + (availH - (maxy - miny) * z) / 2 - miny * z; applyView();
  }
  function keepInView(n) {
    var W = canvas.clientWidth, Hh = canvas.clientHeight, sx = view.x + n.x * view.z, sy = view.y + n.y * view.z;
    if (sx < 20 || sy < 60 || sx + 240 * view.z > W - 20 || sy + 70 * view.z > Hh - 20) setTimeout(fit, 30);
  }
  function reveal(id) {
    var n = node(id); if (!n) return; sel = id; page = "flow";
    var W = canvas.clientWidth, Hh = canvas.clientHeight;
    view.x = W / 2 - (n.x + 120) * view.z; view.y = Hh / 2 - (n.y + 60) * view.z; applyView(); render();
  }
  $("zoomIn").addEventListener("click", function () { zoomBy(1.2); });
  $("zoomOut").addEventListener("click", function () { zoomBy(1 / 1.2); });
  $("zoomFit").addEventListener("click", fit);

  // values inside nodes
  function onValueChange(e) {
    var k = e.target.dataset.k, el = e.target.closest("[data-id]"); if (!k || !el) return;
    var n = node(el.dataset.id); if (!n) return;
    record();
    var v = e.target.value.trim();
    if (k === "delay" || k === "seconds") v = isNaN(num(v)) ? v : num(v);
    n.p[k] = v;
    if (k === "entity") { var cat = n.block === "entity3d" ? W3D : S2D; if (cat[v]) n.p.state = cat[v][n.block === "entity3d" && v === "chest" ? 2 : 0]; }
    $("inspector").dataset.id = "";
    render();
  }
  function onValueInput(e) {
    if (e.target.dataset.k === "text") { var n = node(e.target.closest("[data-id]").dataset.id); n.p.text = e.target.value; renderNodes(); renderChanges(); }
    if (e.target.classList.contains("ent")) {
      var el = e.target.closest("[data-id]"), nn = node(el.dataset.id), list = e.target.dataset.k === "sound" ? SOUNDS : nn.block === "entity3d" ? Object.keys(W3D) : Object.keys(S2D);
      e.target.classList.toggle("bad", list.indexOf(e.target.value.trim()) < 0);
    }
  }
  function onValueKey(e) { if (e.key === "Enter" && e.target.tagName === "INPUT") e.target.blur(); }
  function onDrive(e) {
    var b = e.target.closest("[data-drive]"); if (!b) return false;
    var n = node(b.closest("[data-id]").dataset.id); if (!n || n.p.drive === b.dataset.drive || (!n.p.drive && b.dataset.drive === "animation")) return true;
    record(); n.p.drive = b.dataset.drive; sel = n.id; $("inspector").dataset.id = ""; render(); return true;
  }
  nodesEl.addEventListener("click", function (e) {
    if (onDrive(e)) { e.stopPropagation(); return; }
    var q = e.target.closest("[data-quick]");
    if (q) { e.stopPropagation(); var el = q.closest(".node"); sel = el.dataset.id; wsel = null; renderNodes(); openAdd(el); }
  }, true);
  nodesEl.addEventListener("pointerdown", function (e) { if (e.target.closest("[data-quick],[data-drive]")) e.stopPropagation(); }, true);
  // open the step menu next to a node (or the canvas centre)
  function openAdd(el) {
    var r = canvas.getBoundingClientRect(), b = el ? el.getBoundingClientRect() : null;
    openSearch(b ? b.right - r.left + 14 : r.width / 2 - 180, b ? b.top - r.top : r.height / 2 - 140, {});
  }
  [nodesEl, $("inspector")].forEach(function (host) {
    host.addEventListener("change", onValueChange);
    host.addEventListener("input", onValueInput);
    host.addEventListener("keydown", onValueKey);
  });
  $("inspector").addEventListener("click", function (e) {
    if (onDrive(e)) return;
    if (e.target.closest("[data-close]")) { sel = null; renderNodes(); drawWires(); renderCode(); renderTimeline(); }
    else if (e.target.closest("[data-delete]")) { record(); removeNode(sel); render(); }
    else if (e.target.closest("[data-go-changes]")) { rtab = "changes"; renderInspector(); }
    else if (e.target.closest("[data-pick]")) { var pid = e.target.closest("[data-pick]").dataset.pick; if (node(pid)) { sel = pid; wsel = null; renderNodes(); drawWires(); renderCode(); renderTimeline(); } }
  });
  $("rtNode").addEventListener("click", function () { rtab = "node"; $("inspector").dataset.id = ""; renderInspector(); });
  $("rtChanges").addEventListener("click", function () { rtab = "changes"; renderInspector(); });

  // ---------------------------------------------------------------- palette: click adds after the selected node, drag places it
  var pdrag = null;
  $("blocks").addEventListener("pointerdown", function (e) {
    var b = e.target.closest(".blk"); if (!b || e.button !== 0) return;
    e.preventDefault(); pdrag = {block: b.dataset.block, x0: e.clientX, y0: e.clientY, ghost: null};
  });
  function movePalette(e) {
    if (!pdrag.ghost && Math.hypot(e.clientX - pdrag.x0, e.clientY - pdrag.y0) > 6) {
      var b = BLOCKS[pdrag.block], g = document.createElement("div");
      g.style.cssText = "position:fixed;pointer-events:none;z-index:60;opacity:.9;padding:7px 12px;border-radius:9px;font-weight:700;font-size:12px;box-shadow:0 6px 20px rgba(0,0,0,.4);background:" + KIND[b.kind].bg + ";color:#fff";
      g.textContent = b.name; document.body.appendChild(g); pdrag.ghost = g;
    }
    if (pdrag.ghost) { pdrag.ghost.style.left = e.clientX + 8 + "px"; pdrag.ghost.style.top = e.clientY + 8 + "px"; }
  }
  function endPalette(e) {
    var d = pdrag; pdrag = null;
    if (!d.ghost) { var from = sel && node(sel) && node(sel).block !== "note" ? sel : tail().id; addAfter(d.block, from); return; }
    d.ghost.remove();
    var r = canvas.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom || page !== "flow") return;
    var w = toWorld(e.clientX, e.clientY), t = overNode(e.clientX, e.clientY);
    var hit = document.elementsFromPoint(e.clientX, e.clientY).filter(function (x) { return x.dataset && x.dataset.w != null; })[0];
    if (t && d.block !== "note") { addAfter(d.block, t.dataset.id); return; }
    var n = addAt(d.block, w[0] - 110, w[1] - 30);
    if (hit && d.block !== "sound" && d.block !== "note") {
      var wire = S.wires[+hit.dataset.w];
      if (wire) { S.wires.splice(+hit.dataset.w, 1); connect(wire.a, n.id, true); connect(n.id, wire.b, true); toast("Dropped on a line: it goes in the middle."); render(); }
    }
  }

  // ---------------------------------------------------------------- search (right-click or Tab) and menus
  var results = [], cursor = 0, sctx = null;
  function openSearch(px, py, ctx) {
    var box = $("search"); sctx = ctx || {};
    box.hidden = false;
    box.style.left = Math.max(8, Math.min(px, canvas.clientWidth - 370)) + "px";
    box.style.top = Math.max(8, Math.min(py, canvas.clientHeight - 300)) + "px";
    $("searchInput").value = ""; runSearch(""); $("searchInput").focus();
  }
  function closeMenus() { $("search").hidden = true; $("ctxmenu").hidden = true; }
  function runSearch(q) {
    var words = q.toLowerCase().split(/\s+/).filter(Boolean);
    var match = function (t) { t = t.toLowerCase(); return words.every(function (w) { return t.indexOf(w) >= 0; }); };
    var anchorId = sctx.from || (sel && node(sel) && node(sel).block !== "note" ? sel : null);
    var grp = anchorId ? "Add next to " + title(node(anchorId)) : "Add a step here";
    results = [];
    if (page === "flow") {
      Object.keys(BLOCKS).forEach(function (id) {
        var b = BLOCKS[id];
        if (!b.preset && match(b.name + " " + b.group + " " + b.also)) results.push({add: id, label: b.name, kind: b.kind, grp: grp});
      });
      if (words.length) {
        Object.keys(W3D).forEach(function (e) { W3D[e].forEach(function (s) { if (match(e + " " + s + " 3d")) results.push({add: "entity3d", preset: {entity: e, state: s}, label: pretty(e) + " · " + s, kind: "e3", grp: "3D entity and state"}); }); });
        Object.keys(S2D).forEach(function (e) { S2D[e].forEach(function (s) {
          if (!match(e + " " + s + " 2d")) return;
          var code = e !== "win_callout";
          results.push({add: "entity2d", preset: {entity: e, state: s, drive: code ? "code" : "animation"}, label: pretty(e) + " · " + s + (code ? " · driven by code" : ""), kind: code ? "e2c" : "e2", grp: "2D entity and state"});
        }); });
        SOUNDS.forEach(function (s) { if (match(s + " sound")) results.push({add: "sound", preset: {sound: s}, label: pretty(s), kind: "sound", grp: "Sound"}); });
        S.nodes.forEach(function (n) { if (match(label(n) + " " + (KIND[kindOf(n)] || {}).name)) results.push({go: n.id, label: label(n), kind: kindOf(n), grp: "Go to"}); });
      }
    }
    cursor = 0;
    var html = "", last = null;
    results.slice(0, 40).forEach(function (r, i) {
      if (r.grp !== last) { html += '<li class="grp">' + esc(r.grp) + "</li>"; last = r.grp; }
      html += '<li data-i="' + i + '" class="' + (i === 0 ? "on" : "") + '"><span class="sw tile-s k-' + r.kind + '"></span>' + esc(r.label) + "</li>";
    });
    $("searchResults").innerHTML = html || '<li class="grp">Nothing found</li>';
  }
  function pick(i) {
    var r = results[i]; if (!r) return;
    var ctx = sctx; closeMenus();
    if (r.go) { reveal(r.go); return; }
    if (ctx.from) { var n = addAt(r.add, ctx.at[0], ctx.at[1] - 30, r.preset, ctx.from); toast(title(n) + " starts when " + title(node(ctx.from)) + " ends."); return; }
    var anchorId = sel && node(sel) && node(sel).block !== "note" ? sel : null;
    if (ctx.at && !anchorId) addAt(r.add, ctx.at[0], ctx.at[1], r.preset);
    else if (ctx.at && anchorId) { var m = addAt(r.add, ctx.at[0], ctx.at[1], r.preset, anchorId); if (r.add === "note") {} }
    else addAfter(r.add, anchorId || tail().id, r.preset);
  }
  $("searchInput").addEventListener("input", function () { runSearch(this.value); });
  $("searchInput").addEventListener("keydown", function (e) {
    var lis = $("searchResults").querySelectorAll("[data-i]");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); cursor = Math.max(0, Math.min(lis.length - 1, cursor + (e.key === "ArrowDown" ? 1 : -1))); lis.forEach(function (l, i) { l.classList.toggle("on", i === cursor); }); if (lis[cursor]) lis[cursor].scrollIntoView({block: "nearest"}); }
    else if (e.key === "Enter") { e.preventDefault(); pick(cursor); }
    else if (e.key === "Escape") { closeMenus(); canvas.focus(); }
  });
  $("searchResults").addEventListener("mousedown", function (e) { var li = e.target.closest("[data-i]"); if (li) { e.preventDefault(); pick(+li.dataset.i); } });
  function openMenu(items, px, py) {
    var m = $("ctxmenu");
    m.innerHTML = items.map(function (it, i) { return it === "-" ? '<div class="sep"></div>' : '<button type="button" data-i="' + i + '"' + (it.off ? " disabled" : "") + ' class="' + (it.danger ? "danger" : "") + '"><span>' + esc(it.label) + "</span>" + (it.key ? "<kbd>" + esc(it.key) + "</kbd>" : "") + (it.off ? "<small>" + esc(it.off) + "</small>" : "") + "</button>"; }).join("");
    m.hidden = false;
    m.style.left = Math.max(8, Math.min(px, canvas.clientWidth - 240)) + "px"; m.style.top = Math.max(8, Math.min(py, canvas.clientHeight - 30 * items.length - 20)) + "px";
    m.onclick = function (e) { var b = e.target.closest("[data-i]"); if (!b || b.disabled) return; closeMenus(); items[+b.dataset.i].run(); };
  }
  canvas.addEventListener("contextmenu", function (e) {
    e.preventDefault();
    if (page !== "flow" || document.body.classList.contains("live")) return;
    closeMenus();
    var r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, el = e.target.closest(".node");
    if (el) {
      var id = el.dataset.id; sel = id; wsel = null; renderNodes(); renderCode();
      openMenu([
        {label: "Add a step after this…", key: "Tab", off: node(id).block === "note" ? "a note has no lines" : null, run: function () { openSearch(px, py, {from: id, at: [node(id).x + 300, node(id).y]}); }},
        {label: "Unhook its lines", run: function () { record(); S.wires = S.wires.filter(function (w) { return w.a !== id && w.b !== id; }); render(); }},
        "-",
        {label: "Delete", key: "⌫", danger: true, off: id === "mo" ? "the programmer's moment" : null, run: function () { record(); removeNode(id); render(); }}
      ], px, py);
      return;
    }
    if (e.target.dataset && e.target.dataset.w != null) {
      var wi = +e.target.dataset.w; wsel = wi; sel = null; drawWires();
      var w = S.wires[wi];
      openMenu([{label: "Delete this line", key: "⌫", danger: true, run: function () { record(); S.wires.splice(wi, 1); wsel = null; render(); }},
        {label: "Add a step in the middle…", run: function () { openSearch(px, py, {from: w.a, at: toWorld(e.clientX, e.clientY), mid: w.b}); }}], px, py);
      return;
    }
    openSearch(px, py, {at: toWorld(e.clientX, e.clientY)});
  });
  // inserting in the middle of a line: the new step takes the line's place
  var _addAt = addAt;
  addAt = function (block, wx, wy, preset, from) {
    var mid = sctx && sctx.mid, n = _addAt(block, wx, wy, preset, from);
    if (mid && from && block !== "sound") { S.wires = S.wires.filter(function (w) { return !(w.a === from && w.b === mid); }); connect(n.id, mid, true); sctx.mid = null; render(); }
    return n;
  };

  function undo() { if (undoStack.length) { redoStack.push(snap()); restore(undoStack.pop()); } }
  function redo() { if (redoStack.length) { undoStack.push(snap()); restore(redoStack.pop()); } }
  $("undoBtn").addEventListener("click", undo);
  $("redoBtn").addEventListener("click", redo);
  $("addFab").addEventListener("click", function () { var t = sel && node(sel) && node(sel).block !== "note" ? sel : tail().id; sel = t; renderNodes(); openAdd(nodesEl.querySelector('[data-id="' + t + '"]')); });
  $("emptyAdd").addEventListener("click", function () { sel = "mo"; renderNodes(); openAdd(nodesEl.querySelector('[data-id="mo"]')); });
  // keyboard
  document.addEventListener("keydown", function (e) {
    var typing = e.target.closest && e.target.closest("input,select,textarea");
    var m = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
    if (e.key === "Escape") { closeMenus(); if (document.body.classList.contains("live")) stopLive(); return; }
    if (typing) return;
    if (e.key === "Tab" && page === "flow" && !document.body.classList.contains("live")) {
      e.preventDefault(); var r = canvas.getBoundingClientRect();
      var px = lastMouse[0] - r.left, py = lastMouse[1] - r.top;
      if (px < 0 || py < 0 || px > r.width || py > r.height) { px = r.width / 2 - 180; py = r.height / 2 - 120; }
      openSearch(px, py, {at: toWorld(r.left + px, r.top + py)}); return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && (sel || wsel != null)) {
      e.preventDefault(); record();
      if (wsel != null) { S.wires.splice(wsel, 1); wsel = null; } else removeNode(sel);
      render(); return;
    }
    if (m && k === "z" && !e.shiftKey) { e.preventDefault(); undo(); return; }
    if (m && (k === "r" || k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); redo(); }
  });

  // ---------------------------------------------------------------- tidy: columns by order, sounds under their step
  function tidy() {
    record();
    var sc = schedule(), depth = {mo: 0}, col = {};
    sc.order.forEach(function (id) {
      if (id === "mo") return;
      var ps = S.wires.filter(function (w) { return w.b === id && sc.r[w.a]; }).map(function (w) { return w.a; });
      depth[id] = Math.max.apply(null, ps.map(function (p) { return depth[p] + (node(id).block === "sound" ? 0 : 1); }));
    });
    var y0 = 40;
    sc.order.forEach(function (id) {
      var n = node(id), d = depth[id] || 0; col[d] = col[d] || 0;
      if (n.block === "sound") { var par = S.wires.filter(function (w) { return w.b === id; })[0]; var pn = node(par.a); n.x = pn.x + 276; n.y = pn.y + 92 * (1 + (col["s" + par.a] || 0)); col["s" + par.a] = (col["s" + par.a] || 0) + 1; return; }
      n.x = 40 + d * 276; n.y = y0 + col[d] * 184; col[d]++;
    });
    var ly = 640; S.nodes.forEach(function (n) { if (!sc.r[n.id]) { n.x = 40 + ((ly - 640) / 1) % 900; n.y = 760; ly += 300; } });
    render(); setTimeout(fit, 30);
  }
  $("tidy").addEventListener("click", tidy);
  $("helpBtn").addEventListener("click", function () { var p = $("helpPop"); p.hidden = !p.hidden; this.setAttribute("aria-expanded", String(!p.hidden)); });

  // ---------------------------------------------------------------- the game
  var chest = $("chest"), keyEl = $("key"), fx = $("fx"), calloutEl = $("callout");
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function resetGame() { chest.className = "chest"; keyEl.className = "key"; calloutEl.className = "callout"; fx.innerHTML = ""; $("gerr").hidden = true; $("greport").innerHTML = ""; }
  function burst(kind) {
    var st = $("gstage").getBoundingClientRect(), cx = st.width / 2, cy = st.height - 82, open = chest.classList.contains("open");
    var n = kind === "confetti" ? 34 : kind === "sparkles" ? 16 : 22;
    for (var i = 0; i < n; i++) {
      var s = document.createElement("i"), kf, d; fx.appendChild(s);
      if (kind === "coin_burst") {
        s.style.background = i % 3 ? "#f2c94c" : "#ffe08a"; s.style.left = cx + "px"; s.style.top = (open ? cy : cy + 30) + "px";
        var a = -Math.PI / 2 + (Math.random() - .5) * (open ? 1.9 : 3.2), v = (open ? 90 : 60) + Math.random() * 90, dx = Math.cos(a) * v, dy = Math.sin(a) * v;
        kf = [{transform: "translate(0,0)", opacity: 1}, {transform: "translate(" + dx + "px," + dy + "px) rotate(180deg)", opacity: 1, offset: .5}, {transform: "translate(" + dx * 1.4 + "px," + (dy + 140) + "px) rotate(360deg)", opacity: 0}];
        d = 1000;
      } else if (kind === "sparkles") {
        s.style.background = "#c2ff60"; s.style.left = cx + "px"; s.style.top = cy - 10 + "px";
        var a2 = i / n * Math.PI * 2, v2 = 70 + (i % 2) * 30;
        kf = [{transform: "translate(0,0) scale(.3)", opacity: 1}, {transform: "translate(" + Math.cos(a2) * v2 + "px," + Math.sin(a2) * v2 * .7 + "px) scale(1)", opacity: 0}];
        d = 800;
      } else {
        var c = ["#c2ff60", "#c9baff", "#5fd3c6", "#f2c94c", "#ff7a5c"]; s.style.background = c[i % 5];
        s.style.left = Math.random() * st.width + "px"; s.style.top = "-10px";
        kf = [{transform: "translate(0,0)", opacity: 1}, {transform: "translate(" + (Math.random() - .5) * 60 + "px," + st.height + "px) rotate(" + Math.random() * 540 + "deg)", opacity: .9}];
        d = 1100 + Math.random() * 300;
      }
      s.animate(kf, {duration: d, easing: kind === "confetti" ? "linear" : "cubic-bezier(.2,.7,.4,1)", fill: "forwards"});
    }
    setTimeout(function () { fx.innerHTML = ""; }, 1700);
  }
  function act(n) {
    if (n.block === "sound") { sfx(n.p.sound); return; }
    var a = actOf(n); if (!a) return;
    if (a.ent === "chest") { if (a.state === "open") chest.classList.add("open"); else if (a.state === "close") chest.classList.remove("open"); else restart(chest, a.state); }
    else if (a.ent === "key") restart(keyEl, a.state);
    else if (a.ent === "win_callout") { calloutEl.textContent = CALL[a.state]; restart(calloutEl, "on"); }
    else burst(a.ent);
  }
  var ac;
  function tone(f, t, d, type, g, f2) {
    var o = ac.createOscillator(), v = ac.createGain(); o.type = type || "square"; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g || .05, t + .01); v.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + d + .02);
  }
  function sfx(name) {
    if (!ac) return; var t = ac.currentTime;
    if (name === "chest_open") { tone(110, t, .28, "sawtooth", .04, 70); tone(520, t + .22, .12, "square", .04, 780); tone(1040, t + .3, .2, "triangle", .05); }
    if (name === "coins_rain") for (var i = 0; i < 11; i++) tone(1300 + Math.random() * 900, t + i * .075, .09, "square", .03);
    if (name === "win_fanfare") [523, 659, 784, 1047].forEach(function (f, i) { tone(f, t + i * .12, i === 3 ? .5 : .14, "square", .04); });
    if (name === "key_jingle") [1800, 2400, 2000].forEach(function (f, i) { tone(f, t + i * .08, .1, "triangle", .04); });
  }
  // what the game did, in words: a wrong build plays exactly as built, and looks wrong
  function report(sc, stoppedAt) {
    var ev = [];
    sc.order.forEach(function (id) { if (id === "mo") return; var n = node(id); ev.push({t: sc.start[id], n: n, a: actOf(n)}); });
    ev.sort(function (a, b) { return a.t - b.t; });
    var odd = [], open = false, firstOpen = null, sawFx = false;
    ev.forEach(function (e) {
      if (stoppedAt != null && e.t >= stoppedAt) return;
      var a = e.a;
      if (a && a.ent === "chest") {
        var same = ev.filter(function (o) { return o !== e && o.a && o.a.ent === "chest" && Math.abs(o.t - e.t) < .05; });
        if (same.length && odd.indexOf("two") < 0) odd.push("two");
        if (a.state === "open") { open = true; if (firstOpen == null) firstOpen = e.t; }
        if (a.state === "close") open = false;
      }
      if (a && EFFECTS.indexOf(a.ent) >= 0) { sawFx = true; if (a.ent === "coin_burst" && !open && odd.indexOf("closed") < 0) odd.push("closed"); }
      if (a && a.ent === "win_callout" && firstOpen == null && !sawFx && odd.indexOf("early") < 0) odd.push("early");
      if (a && a.ent === "key" && a.state === "unlock" && open && odd.indexOf("key") < 0) odd.push("key");
      if (e.n.block === "sound" && e.n.p.sound === "chest_open") {
        if (!ev.some(function (o) { return o.a && o.a.ent === "chest" && o.a.state === "open" && Math.abs(o.t - e.t) < .2; }) && odd.indexOf("snd") < 0) odd.push("snd");
      }
    });
    var TXT = {
      two: "The chest got two states at the same moment. The game shows only one, and it flickers.",
      closed: "Coins burst out of a closed chest.",
      early: "BIG WIN! shows before anything happens.",
      key: "The key unlocks a chest that's already open.",
      snd: "The chest-open sound doesn't play when the chest opens."
    };
    var h = "<h5>In the game</h5>";
    if (stoppedAt != null) h += '<p class="bad"><i>✕</i><span>The game stopped: this step has no code. Fix the red step and play again.</span></p>';
    odd.forEach(function (k) { h += '<p class="odd"><i>!</i><span>' + TXT[k] + "</span></p>"; });
    if (!ev.some(function (e) { return e.n.block === "sound"; }) && ev.length) h += '<p class="odd"><i>!</i><span>No sound. The moment feels empty.</span></p>';
    if (stoppedAt == null && !odd.length && ev.length) h += '<p class="ok"><i>✓</i><span>Plays as built. ' + ev.filter(function (e) { return e.n.block !== "sound"; }).length + " steps in " + sc.T.toFixed(2) + "s.</span></p>";
    $("greport").innerHTML = h;
  }
  var running = false, stopAt = 0;
  function play() {
    if (running) return;
    closeMenus();
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (err) {}
    var sc = schedule(), steps = sc.order.filter(function (id) { return id !== "mo"; });
    if (!steps.length) { toast("Connect a step after Chest tapped first."); return; }
    var probs = problems(), firstBad = null;
    steps.forEach(function (id) { if (blockedOf(id, probs) && (firstBad == null || sc.start[id] < sc.start[firstBad])) firstBad = id; });
    running = true; page = "flow"; render();
    document.body.classList.add("live"); $("livebar").hidden = false; $("liveAgain").hidden = true;
    $("gamewin").hidden = false; resetGame();
    var dot = $("livebar").querySelector(".dot"); dot.className = "dot";
    var stopT = firstBad ? sc.start[firstBad] : null;
    var total = stopT != null ? stopT : steps.reduce(function (m, id) { return Math.max(m, sc.end[id]); }, 0);
    var fired = {}, els = function (id) { return nodesEl.querySelector('[data-id="' + id + '"]'); };
    els("mo").classList.add("lv-now");
    var t0 = performance.now() + 300, token = ++stopAt;
    (function tick() {
      if (token !== stopAt) return;
      var t = (performance.now() - t0) / 1000, cur = [], done = 0;
      if (t >= 0) { els("mo").classList.remove("lv-now"); els("mo").classList.add("lv-done"); }
      steps.forEach(function (id) {
        if (stopT != null && sc.start[id] >= stopT && id !== firstBad) return;
        var n = node(id), e = els(id); if (!e) return;
        var on = t >= sc.start[id], fin = n.block === "sound" ? t >= sc.start[id] + .35 : t >= sc.end[id];
        if (id === firstBad) { if (on) fin = false; else return; }
        if (on && !fired[id]) { fired[id] = true; if (id !== firstBad) act(n); S.wires.forEach(function (w) { if (w.b === id) w.lit = true; }); drawWires(); }
        e.classList.toggle("lv-now", on && !fin); e.classList.toggle("lv-done", fin);
        if (fin) done++;
        if (on && !fin) cur.push(label(n));
      });
      var nonSound = steps.filter(function (id) { return node(id).block !== "sound"; }).length;
      $("liveStatus").textContent = t < 0 ? "Starting the game…" : cur.length ? "Now: " + cur.join(" + ") : "Playing";
      $("liveSteps").textContent = "Chest tapped · step " + Math.min(done + 1, steps.length) + " of " + steps.length;
      if (t < total + (stopT != null ? .05 : .35)) { requestAnimationFrame(tick); return; }
      running = false;
      if (stopT != null) {
        var bad = node(firstBad), b = blockedOf(firstBad, probs), ln = code().findIndex(function (l) { return l.id === firstBad; }) + 1;
        $("gerr").hidden = false;
        $("gerr").innerHTML = "<b>The game stopped</b>chestRush.flow:" + ln + ": " + esc(label(bad)) + "<br>" + esc(b.text) + "<br><span style=\"color:#9a9aa6\">The code for this step was never written.</span>";
        dot.className = "dot err"; $("liveStatus").textContent = "Game error · the flow stopped at " + title(bad);
        $("liveSteps").textContent = "Fix the red step, then play again";
        report(sc, stopT);
      } else {
        dot.className = "dot done"; $("liveStatus").textContent = "Played " + nonSound + " step" + (nonSound === 1 ? "" : "s") + " · " + sc.T.toFixed(2) + "s";
        $("liveSteps").textContent = "This is what you built";
        report(sc, null);
        if (!played) { played = true; }
      }
      $("liveAgain").hidden = false;
    })();
  }
  function stopLive() {
    stopAt++; running = false;
    document.body.classList.remove("live"); $("livebar").hidden = true;
    nodesEl.querySelectorAll(".lv-now,.lv-done").forEach(function (e) { e.classList.remove("lv-now", "lv-done"); });
    S.wires.forEach(function (w) { delete w.lit; });
    render();
  }
  $("play").addEventListener("click", function () { if (document.body.classList.contains("live")) stopLive(); play(); });
  $("liveAgain").addEventListener("click", function () { stopLive(); play(); });
  $("liveStop").addEventListener("click", stopLive);
  $("gameClose").addEventListener("click", function () { $("gamewin").hidden = true; });

  // ---------------------------------------------------------------- commit, review, branches, roles
  function hex() { return Math.random().toString(16).slice(2, 9); }
  function commit() {
    var list = changesList(), bl = problems().filter(function (p) { return p.level === "blocked"; });
    if (!list.length) return;
    if (bl.length) { toast("Fix the red steps first: the code for them can't be written."); return; }
    var c = {id: hex(), author: role === "programmer" ? "You (Developer)" : "You (Animator)", mine: role, branch: branch,
      message: commitDraft.trim() || list.length + " change" + (list.length > 1 ? "s" : "") + " to the chest moment",
      changes: list.map(function (x) { return x.html.replace(/<small>.*?<\/small>/, ""); }), prev: plain(code(clone(base))), code: plain(code()), status: "waiting", snapshot: clone(S)};
    if (role === "programmer" && branch === "programmer") { c.status = "approved"; c.final = c.id; }
    commits.push(c); base = clone(S); commitDraft = ""; genOpen = false;
    if (role === "animator") bell++;
    toast(role === "animator" ? "Committed " + c.id + " to flow/" + branch + ". The programmer got a message." : "Committed " + c.id + " to flow/" + branch + ".");
    render();
  }
  function approve(id) {
    var c = commits.filter(function (x) { return x.id === id; })[0]; if (!c) return;
    c.status = "approved"; c.final = hex(); toast("Final code committed as " + c.final + " on main. Code and art together."); render();
  }
  function sendBack(id) { var c = commits.filter(function (x) { return x.id === id; })[0]; if (c) { c.status = "returned"; toast("Sent back to the animator."); render(); } }
  $("changes").addEventListener("click", function (e) {
    var u = e.target.closest("[data-undo]"); if (u) { undoChange(changesList()[+u.dataset.undo]); return; }
    var g = e.target.closest("[data-go]"); if (g) { reveal(g.dataset.go); return; }
    if (e.target.id === "commitBtn") commit();
  });
  $("changes").addEventListener("input", function (e) { if (e.target.id === "commitMsg") commitDraft = e.target.value; });
  $("changes").addEventListener("toggle", function (e) { if (e.target.id === "genBox") genOpen = e.target.open; }, true);
  $("review").addEventListener("click", function (e) {
    var a = e.target.closest("[data-approve]"); if (a) approve(a.dataset.approve);
    var r = e.target.closest("[data-return]"); if (r) sendBack(r.dataset.return);
  });
  $("inbox").addEventListener("click", function (e) { if (e.target.closest("[data-open]")) { page = "review"; render(); } });
  $("codeBody").addEventListener("click", function (e) { var l = e.target.closest(".ln.linked"); if (l) reveal(l.dataset.id); });
  $("timelineRows").addEventListener("click", function (e) { var b = e.target.closest("[data-reveal]"); if (b) reveal(b.dataset.reveal); });
  $("timelineTab").addEventListener("click", function () { tlOpen = !tlOpen; renderTimeline(); });
  $("unitSec").addEventListener("click", function () { unit = "s"; this.classList.add("on"); $("unitFrames").classList.remove("on"); renderTimeline(); });
  $("unitFrames").addEventListener("click", function () { unit = "f"; this.classList.add("on"); $("unitSec").classList.remove("on"); renderTimeline(); });
  $("tabFlow").addEventListener("click", function () { page = "flow"; render(); });
  $("tabReview").addEventListener("click", function () { if (document.body.classList.contains("live")) stopLive(); page = "review"; render(); });
  $("viewAnimator").addEventListener("click", function () { role = "animator"; tlOpen = true; if (branch === "programmer") branch = "animator"; render(); setTimeout(fit, 30); });
  $("viewProgrammer").addEventListener("click", function () {
    setTimeout(fit, 30);
    role = "programmer"; bell = 0; tlOpen = false;
    var waiting = commits.filter(function (c) { return c.status === "waiting"; }).length;
    render();
    if (waiting) toast(waiting + " commit" + (waiting > 1 ? "s wait" : " waits") + " for you in Review.");
  });
  $("bell").addEventListener("click", function () { bell = 0; page = "review"; render(); });
  $("branchSel").addEventListener("change", function () { if (this.value === "__new") { render(); $("newBranch").click(); return; } branch = this.value; render(); toast("Commits now go to flow/" + branch + "."); });
  $("newBranch").addEventListener("click", function () {
    if (branches.length >= 4) { toast("Up to 4 branches, so it doesn't get messy."); return; }
    var name = "try-" + (branches.length - 1); branches.push(name); branch = name; render(); toast("New branch flow/" + name + ".");
  });

  // ---------------------------------------------------------------- toast
  var tt;
  function toast(s) { var t = $("toast"); t.textContent = s; t.hidden = false; clearTimeout(tt); tt = setTimeout(function () { t.hidden = true; }, 3000); }

  // ---------------------------------------------------------------- show me, start over
  var building = false;
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function showMe() {
    if (building || running) return; building = true;
    if (document.body.classList.contains("live")) stopLive();
    role = "animator"; page = "flow";
    record(); S.nodes = S.nodes.filter(function (n) { return n.id === "mo"; }); S.wires = []; sel = null; render(); fit0();
    var st, ef, ca;
    wait(300).then(function () { st = addAfter("entity3d", "mo", {entity: "chest", state: "open"}); return wait(600); })
      .then(function () { addAfter("sound", st.id, {sound: "chest_open"}); return wait(600); })
      .then(function () { ef = addAfter("entity2d", st.id, {entity: "coin_burst", state: "burst", drive: "code"}); return wait(600); })
      .then(function () { ca = addAfter("entity2d", ef.id, {entity: "win_callout", state: "big_win", drive: "animation"}); return wait(600); })
      .then(function () { addAfter("sound", ca.id, {sound: "win_fanfare"}); sel = null; render(); fit(); building = false; toast("Built. Now press ▶ Play."); });
  }
  function startOver() {
    coachOpen = true;
    if (document.body.classList.contains("live")) stopLive();
    fresh(); commits = []; played = false; bell = 0; commitDraft = ""; branch = "animator"; branches = ["animator", "programmer"]; role = "animator"; page = "flow";
    undoStack.length = 0; redoStack.length = 0; $("gamewin").hidden = true; render(); setTimeout(fit, 30);
  }
  function fit0() { view = {x: 30, y: 10, z: canvas.clientWidth < 760 ? .8 : 1}; applyView(); }

  // ---------------------------------------------------------------- go
  document.getElementById("dl-3d").innerHTML = Object.keys(W3D).map(function (k) { return '<option value="' + k + '">'; }).join("");
  document.getElementById("dl-2d").innerHTML = Object.keys(S2D).map(function (k) { return '<option value="' + k + '">'; }).join("");
  document.getElementById("dl-sound").innerHTML = SOUNDS.map(function (k) { return '<option value="' + k + '">'; }).join("");
  // open mid-use: the flow is built and not yet committed; Start over empties it
  function buildDemo() {
    fresh();
    var st = addAfter("entity3d", "mo", {entity: "chest", state: "open"});
    addAfter("sound", st.id, {sound: "chest_open"});
    var ef = addAfter("entity2d", st.id, {entity: "coin_burst", state: "burst", drive: "code"});
    var ca = addAfter("entity2d", ef.id, {entity: "win_callout", state: "big_win", drive: "animation"});
    addAfter("sound", ca.id, {sound: "win_fanfare"});
    undoStack.length = 0; redoStack.length = 0; sel = null; coachOpen = false; render(); $("toast").hidden = true;
  }
  renderBlocks(); renderLegend();
  if (new URLSearchParams(window.location.search).get("task") === "chest") startOver();
  else { buildDemo(); requestAnimationFrame(fit); }
  window.addEventListener("resize", function () { drawWires(); });
  // for testing: the sandbox's state, read-only
  window.__sandbox = {state: function () { return clone(S); }, problems: problems, code: function () { return plain(code()); }, schedule: schedule};
})();
