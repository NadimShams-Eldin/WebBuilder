/** Canvas bridge scripts shared by the editor and preview frames. */

const POST_TO_PARENT = `  function postToParent(data) {
    var origin = window.location.origin;
    window.parent.postMessage(data, origin && origin !== 'null' ? origin : '*');
  }`

const MEASURE_HANDLER = `  var appliedPreviewProps = {};
  function measureReply(requestId, ok, rect, styles, doc) {
    postToParent({
      source: 'qitma-canvas',
      type: 'measure',
      requestId: requestId,
      ok: ok,
      rect: rect,
      styles: styles || {},
      doc: doc || null
    });
  }
  function styleSnapshot(el, props) {
    var out = {};
    if (!el || !props || !props.length) return out;
    var computed = getComputedStyle(el);
    for (var i = 0; i < props.length; i += 1) {
      out[props[i]] = computed.getPropertyValue(props[i]);
    }
    return out;
  }
  window.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || data.source !== 'qitma-parent') return;
    if (data.type === 'preview-style') {
      var previewEl = document.querySelector('[data-qid="' + data.nodeId + '"]');
      if (previewEl && data.style) {
        for (var prop in data.style) {
          if (Object.prototype.hasOwnProperty.call(data.style, prop)) {
            previewEl.style[prop] = data.style[prop];
            appliedPreviewProps[prop] = true;
          }
        }
      }
      return;
    }
    if (data.type === 'preview-clear') {
      var clearEl = document.querySelector('[data-qid="' + data.nodeId + '"]');
      if (clearEl) {
        for (var applied in appliedPreviewProps) {
          clearEl.style[applied] = '';
        }
      }
      appliedPreviewProps = {};
      return;
    }
    if (data.type === 'measure-doc') {
      measureReply(
        data.requestId,
        true,
        null,
        {},
        {
          scrollHeight: document.documentElement.scrollHeight,
          bodyScrollHeight: document.body ? document.body.scrollHeight : 0
        }
      );
      return;
    }
    if (data.type === 'hit-test') {
      if (typeof data.requestId === 'string' && typeof data.x === 'number' && typeof data.y === 'number') {
        hitTestReply(data.requestId, data.x, data.y);
      }
      return;
    }
    if (data.type === 'scrub') {
      if (Array.isArray(data.nodes)) applyScrub(data.nodes);
      return;
    }
    if (data.type === 'scrub-clear') {
      clearScrub();
      return;
    }
    if (data.type !== 'measure' || !data.requestId || !data.nodeId) return;
    var el = document.querySelector('[data-qid="' + data.nodeId + '"]');
    if (!el) {
      measureReply(data.requestId, false, null, {}, null);
      return;
    }
    var box = el.getBoundingClientRect();
    measureReply(
      data.requestId,
      true,
      { top: box.top, left: box.left, width: box.width, height: box.height },
      styleSnapshot(el, data.styleProps),
      null
    );
  });`

const HIT_TEST_HANDLER = `  function hitTestReply(requestId, x, y) {
    var raw = document.elementFromPoint(x, y);
    var node = raw && raw.closest ? raw.closest('[data-qid]') : null;
    var empty = { source: 'qitma-canvas', type: 'hit-test', requestId: requestId, hit: null };
    if (!node) {
      postToParent(empty);
      return;
    }
    var id = node.getAttribute('data-qid');
    var qtype = node.getAttribute('data-qtype');
    var parent = node.parentElement ? node.parentElement.closest('[data-qid]') : null;
    var ps = parent ? getComputedStyle(parent) : null;
    var row = ps && (ps.flexDirection === 'row' || ps.flexDirection === 'row-reverse');
    var axis = ps && (ps.display === 'flex' || ps.display === 'inline-flex') && row ? 'horizontal' : 'vertical';
    var dir = ps ? ps.direction : getComputedStyle(node).direction;
    var box = node.getBoundingClientRect();
    var container = qtype === 'container' || qtype === 'flex' || qtype === 'grid' || qtype === 'form' || qtype === 'tabs' || qtype === 'modal' || qtype === 'carousel';
    postToParent({
      source: 'qitma-canvas',
      type: 'hit-test',
      requestId: requestId,
      hit: {
        nodeId: id,
        isContainer: container,
        rect: { top: box.top, left: box.left, width: box.width, height: box.height },
        axis: axis,
        rtl: dir !== 'ltr'
      }
    });
  }
  var appliedScrub = {};
  function applyScrub(entries) {
    appliedScrub = {};
    for (var i = 0; i < entries.length; i += 1) {
      var entry = entries[i];
      if (!entry || typeof entry.nodeId !== 'string') continue;
      var el = document.querySelector('[data-qid="' + entry.nodeId + '"]');
      if (!el) continue;
      var style = entry.style || {};
      var applied = {};
      for (var name in style) {
        if (Object.prototype.hasOwnProperty.call(style, name) && typeof style[name] === 'string') {
          el.style.setProperty(name, style[name], 'important');
          applied[name] = true;
        }
      }
      appliedScrub[entry.nodeId] = applied;
    }
  }
  function clearScrub() {
    for (var nodeId in appliedScrub) {
      if (!Object.prototype.hasOwnProperty.call(appliedScrub, nodeId)) continue;
      var el = document.querySelector('[data-qid="' + nodeId + '"]');
      if (!el) continue;
      var props = appliedScrub[nodeId];
      for (var name in props) {
        if (Object.prototype.hasOwnProperty.call(props, name)) el.style.removeProperty(name);
      }
    }
    appliedScrub = {};
  }`

export const EDITOR_SCRIPT = `<script>
(function () {
${POST_TO_PARENT}
${MEASURE_HANDLER}
${HIT_TEST_HANDLER}
  document.documentElement.style.userSelect = 'none';
  document.documentElement.style.webkitUserSelect = 'none';
  document.addEventListener('click', function (event) {
    event.preventDefault();
    event.stopPropagation();
    var target = event.target;
    var link = target && target.closest ? target.closest('a[href]') : null;
    var href = link ? link.getAttribute('href') || '' : '';
    if (href.indexOf('page:') === 0) {
      postToParent({ source: 'qitma-canvas', type: 'navigate', pageId: href.slice(5) });
      return;
    }
    var el = target && target.closest ? target.closest('[data-qid]') : null;
    var id = el ? el.getAttribute('data-qid') : null;
    postToParent({ source: 'qitma-canvas', type: 'select', id: id });
  }, true);
  document.addEventListener('contextmenu', function (event) {
    event.preventDefault();
    event.stopPropagation();
    var target = event.target;
    var el = target && target.closest ? target.closest('[data-qid]') : null;
    var id = el ? el.getAttribute('data-qid') : null;
    postToParent({
      source: 'qitma-canvas',
      type: 'contextmenu',
      id: id,
      x: event.clientX,
      y: event.clientY
    });
  }, true);
  var lastHover;
  document.addEventListener('mousemove', function (event) {
    var target = event.target;
    var el = target && target.closest ? target.closest('[data-qid]') : null;
    var id = el ? el.getAttribute('data-qid') : null;
    if (id === lastHover) return;
    lastHover = id;
    postToParent({ source: 'qitma-canvas', type: 'hover', id: id });
  }, true);
  document.addEventListener('mouseleave', function () {
    if (lastHover == null) return;
    lastHover = null;
    postToParent({ source: 'qitma-canvas', type: 'hover', id: null });
  }, true);
  document.addEventListener('submit', function (event) { event.preventDefault(); }, true);
  function postAlt(active) {
    postToParent({ source: 'qitma-canvas', type: 'modifier', alt: active });
  }
  document.addEventListener('keydown', function (event) { postAlt(event.altKey); }, true);
  document.addEventListener('keyup', function (event) { postAlt(event.altKey); }, true);
  window.addEventListener('blur', function () { postAlt(false); });
})();
</script>`

export const PREVIEW_SCRIPT = `<script>
(function () {
${POST_TO_PARENT}
  document.addEventListener('click', function (event) {
    var target = event.target;
    var link = target && target.closest ? target.closest('a[href]') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (href.indexOf('page:') !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    postToParent({ source: 'qitma-canvas', type: 'navigate', pageId: href.slice(5) });
  }, true);
  document.addEventListener('submit', function (event) { event.preventDefault(); }, true);
})();
</script>`

/** Exported for the CSP hash generator (scripts/generate-csp-hashes.mjs). */
export const CANVAS_EDITOR_SCRIPT: string = EDITOR_SCRIPT
/** Exported for the CSP hash generator (scripts/generate-csp-hashes.mjs). */
export const CANVAS_PREVIEW_SCRIPT: string = PREVIEW_SCRIPT
