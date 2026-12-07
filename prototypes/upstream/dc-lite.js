// dc-lite: a tiny stand-alone runtime for this one prototype page.
// It reads the <x-dc> template ({{value}}, <sc-if>, <sc-for>, onClick="{{fn}}") and the
// Component class in <script type="text/x-dc">, and re-renders the board on every setState.
(function () {
  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(patch) { this.state = Object.assign({}, this.state, patch); if (this._render) this._render(); }
  }
  window.DCLogic = DCLogic;

  function lookup(scope, expr) {
    expr = expr.trim();
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    return expr.split('.').reduce((o, k) => (o == null ? undefined : o[k]), scope);
  }
  const ONE = /^\s*\{\{([^}]+)\}\}\s*$/;
  const ANY = /\{\{([^}]+)\}\}/g;
  const fill = (str, scope) => str.replace(ANY, (_, e) => { const v = lookup(scope, e); return v == null ? '' : String(v); });

  function build(node, scope, out) {
    if (node.nodeType === 3) { out.appendChild(document.createTextNode(fill(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toLowerCase();
    if (tag === 'sc-if') {
      const m = ONE.exec(node.getAttribute('value') || '');
      if (m && lookup(scope, m[1])) node.childNodes.forEach((c) => build(c, scope, out));
      return;
    }
    if (tag === 'sc-for') {
      const m = ONE.exec(node.getAttribute('list') || '');
      const list = (m && lookup(scope, m[1])) || [];
      const as = node.getAttribute('as') || 'item';
      list.forEach((item) => { const sub = Object.create(scope); sub[as] = item; node.childNodes.forEach((c) => build(c, sub, out)); });
      return;
    }
    const isSvg = node.namespaceURI === 'http://www.w3.org/2000/svg';
    const el = isSvg ? document.createElementNS(node.namespaceURI, node.tagName) : document.createElement(node.tagName);
    for (const a of node.attributes) {
      if (a.name.startsWith('hint-')) continue;
      if (a.name.toLowerCase() === 'onclick') {
        const m = ONE.exec(a.value);
        const fn = m && lookup(scope, m[1]);
        if (typeof fn === 'function') el.addEventListener('click', fn);
        continue;
      }
      el.setAttribute(a.name, fill(a.value, scope));
    }
    if (node.checked) el.checked = true;
    node.childNodes.forEach((c) => build(c, scope, el));
    out.appendChild(el);
  }

  function start() {
    // the template sits in an inert <template>, so nothing renders or errors before we fill it
    const tpl = document.getElementById('dc');
    const code = document.querySelector('script[data-dc-script]');
    if (!tpl || !code) return;
    const helmet = tpl.content.querySelector('helmet');
    if (helmet) { [...helmet.childNodes].forEach((n) => document.head.appendChild(n)); helmet.remove(); }
    const Component = new Function('DCLogic', code.textContent + '\nreturn Component;')(DCLogic);
    const comp = new Component({});
    const mount = document.getElementById('board');
    comp._render = () => {
      const frag = document.createDocumentFragment();
      const scope = comp.renderVals();
      tpl.content.childNodes.forEach((c) => build(c, scope, frag));
      mount.replaceChildren(frag);
    };
    comp._render();
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
