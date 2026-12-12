/* People Ops v0.4 - screens, part 1: shell, helpers, run loop, tutorial, objective, week dialogs, Dashboard. */
(function () {
  'use strict';
  var D = window.PO_DATA, E = window.PO, KEY = 'people-ops-v010', UIKEY = 'people-ops-ui-v010';
  var U = window.PO_UI = { state: null, views: {}, ACT: {}, CHG: {}, dialogs: {} };
  var UI = U.UI = { tab: 'dashboard', running: false, speed: 2, auto: false, dlg: null, sel: null, orgMode: 'report', dirTab: 'people', dirSel: null, profTab: 'public',
    dept: 'all', q: '', pracCat: 'all', hubTab: 'policies', hubLoc: 'hq', resTab: 'months', logFilter: 'all', pick: null, place: null, navMin: true, bell: false, run: null, logView: 'warning', orgView: 'chart', listTab: 'people', drawer: true, lv: 'activity',
    zoom: 1, panX: 40, panY: 30, fitted: false, timer: null, toasts: [], recTab: null, recSeat: {}, relAll: false, tsel: [], logOpen: null };
  var TABS = [
    { id: 'dashboard', label: 'Dashboard', icon: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>' },
    { id: 'calendar', label: 'Calendar', icon: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>' },
    { id: 'org', label: 'Org Explorer', icon: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>' },
    { id: 'directory', label: 'Directory', icon: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17.5 14c2.2 0 3.6 1.3 4 3.5"/>' },
    { id: 'recruit', label: 'Recruitment', icon: '<circle cx="10" cy="8" r="3.5"/><path d="M3 20c.7-3.800 3.500-5.800 7-5.800 1.200 0 2.300.200 3.300.700M18 13v6M15 16h6"/>' },
    { id: 'company-hub', label: 'Company Hub', icon: '<path d="M4 21V6l8-3 8 3v15"/><path d="M9 21v-5h6v5M8 9h2M14 9h2M8 13h2M14 13h2"/>' },
    { id: 'results', label: 'Results', icon: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>' }
  ];
  U.TABS = TABS;
  function ico(path, size) { return '<svg width="' + (size || 18) + '" height="' + (size || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>'; }
  var X = ico('<path d="M6 6l12 12M18 6L6 18"/>', 16);
  var IC = {
    one: '<circle cx="8" cy="9" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M2.5 19c.5-3.2 2.6-4.8 5.5-4.800s5 1.600 5.500 4.800M15 14.800c3 0 5 1.400 5.500 4.200"/>',
    coach: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.500V16c1.500 1.400 3.200 2 5 2s3.500-.600 5-2v-4.500M21 9v6"/>',
    review: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/>',
    promo: '<path d="M12 18V6M6.500 11.500L12 6l5.500 5.500M5 21h14"/>',
    recog: '<path d="M12 3.500l2.600 5.300 5.900.900-4.300 4.100 1 5.800L12 16.900l-5.200 2.700 1-5.800L3.500 9.700l5.900-.900z"/>',
    move: '<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500v.010"/>',
    lock: '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V8a4 4 0 018 0v2.500"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.200"/>',
    money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.700"/><path d="M6.500 9.500v.010M17.500 14.500v.010"/>',
    people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.600-3.600 3.200-5.500 6.500-5.500s5.900 1.900 6.500 5.500"/><circle cx="17.500" cy="9" r="2.500"/><path d="M17.500 14c2.200 0 3.600 1.300 4 3.500"/>',
    ops: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>',
    warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.500M12 17.500v.010"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', back: '<path d="M14.500 6l-6 6 6 6"/>', next: '<path d="M9.500 6l6 6-6 6"/>',
    ban: '<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>', plus: '<path d="M12 5v14M5 12h14"/>', calplus: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.500 15.500h5"/>',
    trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>', save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>', userplus: '<circle cx="10" cy="8" r="3.500"/><path d="M3 20c.700-3.600 3.400-5.500 7-5.500 1.400 0 2.700.300 3.800.900M18 14v6M15 17h6"/>',
    door: '<path d="M6 21V4h9v17M3 21h18M15 7l4 1.500V21"/><path d="M11.500 12.500v.010"/>', heart: '<path d="M12 20s-7-4.300-7-9.500A4 4 0 0112 8a4 4 0 017 2.500c0 5.200-7 9.500-7 9.500z"/>',
    download: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>', rocket: '<path d="M12 3c3 2 4.500 5.500 4.500 9.500L15 16H9l-1.500-3.500C7.500 8.500 9 5 12 3z"/><path d="M9 16l-2 4M15 16l2 4M12 16v4"/><circle cx="12" cy="9.500" r="1.500"/>',
    pin: '<path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0113 0c0 5-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    org: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
    user: '<circle cx="12" cy="8" r="3.800"/><path d="M4.500 20.500c.800-4 3.700-6 7.500-6s6.700 2 7.500 6"/>', send: '<path d="M4 12l16-8-6 16-2.500-6.500z"/><path d="M11.500 13.500L20 4"/>',
    refresh: '<path d="M4 12a8 8 0 0114-5.300L20 8M20 4v4h-4M20 12a8 8 0 01-14 5.300L4 16M4 20v-4h4"/>', eye: '<path d="M2.500 12s3.500-6.500 9.500-6.500S21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
    search: '<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5.500 5.500"/>', gauge: '<path d="M4 17a8.500 8.500 0 1116 0"/><path d="M12 17l4-6"/><circle cx="12" cy="17" r="1.200"/>',
    spark: '<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800z"/><path d="M18.500 16.500l.800 2.200 2.200.800-2.200.800-.800 2.200"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 115 0c0 1.500-2.500 2-2.500 4M12 17.500v.010"/>',
    clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', smile: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 14c.900 1.300 2.100 2 3.500 2s2.600-.700 3.500-2M9 9.500v.010M15 9.500v.010"/>',
    frown: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 16c.900-1.300 2.100-2 3.500-2s2.600.700 3.500 2M9 9.500v.010M15 9.500v.010"/>', half: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17M12 7l5 5M12 12l4 4"/>',
    lines: '<path d="M12 4v5M5 20v-5h14v5M12 9v6"/><circle cx="12" cy="4" r="1.300"/>', link: '<circle cx="6" cy="12" r="2.500"/><circle cx="18" cy="6" r="2.500"/><circle cx="18" cy="18" r="2.500"/><path d="M8.200 10.900l7.600-3.800M8.200 13.100l7.600 3.800"/>',
    coffee: '<path d="M5 9h11v5a5 5 0 01-5 5h-1a5 5 0 01-5-5z"/><path d="M16 10.500h1.500a2.500 2.500 0 010 5H16M8 3v2.500M11.500 3v2.500"/>', mega: '<path d="M4 10v4h3l7 4V6l-7 4z"/><path d="M17.500 9a4 4 0 010 6M7 14l1 5h2.500"/>',
    walk: '<circle cx="13" cy="4.500" r="1.800"/><path d="M9 21l2.500-6-2-3 1.500-4.500 3 1 2 3h3M11 7.500l-3.500 2-1 3.500M13.500 15l2 6"/>', book: '<path d="M4 5.500C6.500 4.500 9.500 4.500 12 6c2.500-1.500 5.500-1.500 8-.500v13c-2.500-1-5.500-1-8 .500-2.500-1.500-5.500-1.500-8-.500z"/><path d="M12 6v13.500"/>',
    pen: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"/><path d="M14 6.500l3.500 3.500"/>', shield: '<path d="M12 3l7.500 3v5.500c0 4.500-3.200 7.800-7.500 9.500-4.300-1.700-7.500-5-7.500-9.500V6z"/><path d="M9 12l2.200 2.200L15.500 10"/>',
    home: '<path d="M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-6h4v6"/>', cpu: '<rect x="6.500" y="6.500" width="11" height="11" rx="2"/><path d="M10 10h4v4h-4zM9 3.500v3M15 3.500v3M9 17.500v3M15 17.500v3M3.500 9h3M3.500 15h3M17.500 9h3M17.500 15h3"/>',
    building: '<path d="M4 21V6l8-3 8 3v15"/><path d="M9 21v-5h6v5M8 9h2M14 9h2M8 13h2M14 13h2"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3.500 6h.010M3.500 12h.010M3.500 18h.010"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    bulb: '<path d="M9 17h6M10 20.500h4M8.500 14a6 6 0 117 0c-.700.600-1 1.300-1 2.200V17h-5v-.800c0-.900-.300-1.600-1-2.200z"/>', drop: '<path d="M12 3.500s6 6.200 6 10.500a6 6 0 01-12 0c0-4.300 6-10.500 6-10.500z"/>', flag: '<path d="M5 21V4M5 4.500h11l-2 4 2 4H5"/>',
    play: '<path d="M7 4.500v15l12-7.500z"/>', swap: '<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>', stamp: '<path d="M8 14c0-2 1.500-2.500 1.500-5a2.500 2.500 0 015 0c0 2.500 1.500 3 1.500 5M5 14h14v4H5zM5 21h14"/>',
    /* v0.13 (Build 9): the hidden people engine. One glyph each, none shared with another meaning. */
    target13: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 12l8-8M17 4h3v3"/>',
    promise13: '<path d="M7 4h10v16l-5-3.500L7 20z"/><path d="M9.800 9.500l1.700 1.700 3-3.200"/>',
    ask13: '<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.500V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M10 9.200a2 2 0 1 1 3 1.700c-.600.400-1 .800-1 1.600M12 14.300v.010"/>',
    complain13: '<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.500V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M12 8v4M12 14.300v.010"/>',
    hint13: '<circle cx="12" cy="12" r="8.500"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>',
    announce13: '<path d="M4 10v4h3l6 4V6l-6 4z"/><path d="M17 9.500a3.500 3.500 0 0 1 0 5"/>',
    order13: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>'
  };
  U.IC = IC;
  U.icons10 = function () { var P = window.PO_ICONS; if (P) Object.keys(P.map).forEach(function (k) { IC[k] = P.shared[P.map[k]]; }); };   /* v0.10: one icon set with the HRIS */
  U.icons10();

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function baht(n) { var a = Math.abs(n), s = n < 0 ? '-' : ''; return s + '฿' + (a >= 1e6 ? (a / 1e6).toFixed(2) + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'k' : Math.round(a)); }
  function full(n) { return (n < 0 ? '-' : '') + '฿' + Math.abs(Math.round(n)).toLocaleString('en-US'); }
  function pc(x) { return Math.round(x * 100) + '%'; }
  function sgn(x) { var v = Math.round(x * 100); return (v > 0 ? '+' : '') + v + '%'; }
  /* v0.5.1: the names that matter in a sentence are bold: people, seats, skills and practices, traits, teams, quoted task names, amounts */
  var richKey = null, richRx = null;
  function rich(text) {
    var S = U.state, s = esc(text); if (!S || !s) return s;
    var key = S.seq + ':' + S.week + ':' + S.cands.length;
    if (key !== richKey) {
      var terms = {};
      Object.keys(S.people).forEach(function (k) { var n = S.people[k].name; if (k !== 'ceo' && n) { terms[n] = 1; terms[n.split(' ')[0]] = 1; } });
      S.cands.forEach(function (c) { if (c.person && c.person.name) terms[c.person.name] = 1; });
      Object.keys(D.SKILL).forEach(function (k) { terms[D.SKILL[k].en] = 1; if (D.SKILL[k].practice) terms[D.SKILL[k].practice.en] = 1; });
      Object.keys(D.TRAIT).forEach(function (k) { terms[D.TRAIT[k].en] = 1; });
      E.unitOrder(S).forEach(function (d) { terms[E.unit(S, d).en] = 1; });
      S.order.forEach(function (id) { if (id !== 'ceo' && S.pos[id].title) terms[S.pos[id].title] = 1; });
      var list = Object.keys(terms).filter(function (t) { return t.length > 2; }).sort(function (a, b) { return b.length - a.length; }).map(function (t) { return esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
      richRx = list.length ? new RegExp('(^|[^A-Za-z0-9;])(' + list.join('|') + ')(?![A-Za-z0-9])', 'g') : null; richKey = key;
    }
    if (richRx) s = s.replace(richRx, '$1<b>$2</b>');
    return s.replace(/&quot;([^&<]{2,70})&quot;/g, '&quot;<b>$1</b>&quot;').replace(/(^|[^>\w])(-?฿(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?[kM]?)/g, '$1<b>$2</b>');
  }
  U.rich = rich;
  /* v0.7 items 7 and 8: a figure you know (clear or rough, with where it came from) or '?' */
  U.kv = function (S, key, fmt) {
    var K = E.KNOW && E.KNOW[key]; if (!K) return null;
    var k = E.knowOf(S, key), f = fmt || function (v) { return Math.round(v); };
    if (!k) return { val: '?', sub: 'Unknown until your ' + E.KNOW_HEAD[K.team] + ' reports it', series: null, k: null, v: null };
    var src = k.src === 'hris' ? 'live from your HR system' : k.src === 'you' ? 'you saw it, week ' + k.w : (S.people[k.by] ? S.people[k.by].name.split(' ')[0] : 'the meeting') + ', week ' + k.w;
    return { val: (k.q === 'rough' ? '~' : '') + f(k.v), sub: (k.q === 'rough' ? 'rough, ' : '') + src, series: ((S.kh || {})[key] || []).map(function (x) { return x.v; }), k: k, v: k.v };
  };
  function unit(id) { return E.unit(U.state, id); }
  function units() { return E.unitOrder(U.state); }
  function skillName(id) { var s = D.SKILL[id]; return esc(s.en) + ' <span class="th">' + esc(s.th) + '</span>'; }
  function traitPill(id, extra) { var t = D.TRAIT[id]; return '<span class="pill trait ' + t.tone + ' ' + (extra || '') + '" data-ic="' + (t.tone === 'good' ? 'smile' : t.tone === 'bad' ? 'frown' : 'half') + '" title="' + esc(t.fx) + '">' + esc(t.en) + ' · ' + esc(t.th) + '</span>'; }
  function traitPills(p, max) {
    var out = p.seen.map(function (t) { return traitPill(t); }).concat((p.misread || []).map(function (t) { return traitPill(t, 'guess'); }));
    var hidden = p.traits.length - p.seen.length;
    if (max && out.length > max) out = out.slice(0, max);
    if (hidden > 0) out.push('<span class="pill unk" title="Traits you have not discovered yet. Spend time with them.">' + hidden + ' unknown</span>');
    return out.join('');
  }
  function dots(l, need) {
    var h = '<span class="dots" title="Has level ' + l + ' (' + D.LEVELS[l].en + ')' + (need ? ', the task needs level ' + need : '') + '">';
    for (var i = 1; i <= 5; i++) h += '<i class="' + (i <= l ? 'on s' + l : '') + (need && i === need && l < need ? ' need' : '') + '"></i>';
    return h + '</span>';
  }
  function meter(v, cls, wide) { return '<span class="meter' + (wide ? ' wide' : '') + '"><i class="' + (cls || '') + '" style="width:' + Math.max(0, Math.min(100, v)) + '%"></i></span>'; }
  function moodCls(v) { return v >= 60 ? 'good' : v >= 45 ? 'warn' : 'bad'; }
  function stressCls(v) { return v >= 75 ? 'bad' : v >= 58 ? 'warn' : 'good'; }
  function avatar(p) { var c = unit(p.dept).color || '#172629'; var ini = p.name.split(' ').map(function (x) { return x[0]; }).join('').slice(0, 2); return '<span class="avatar" style="background:' + c + '">' + esc(ini) + '</span>'; }
  function loadTag(L) { var k = L > 1.15 ? ['bad', 'Over'] : L > 1.02 ? ['mixed', 'Heavy'] : L < .6 ? ['info', 'Light'] : ['good', 'Normal']; return '<span class="pill ' + k[0] + '">' + k[1] + ' load</span>'; }
  function spark(vals) {
    if (vals.length < 2) return '<svg class="spark"></svg>';
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), r = mx - mn || 1;
    var pts = vals.map(function (v, i) { return (i / (vals.length - 1) * 100).toFixed(1) + ',' + (24 - (v - mn) / r * 22).toFixed(1); }).join(' ');
    return '<svg class="spark" viewBox="0 0 100 26" preserveAspectRatio="none"><polyline points="' + pts + '" vector-effect="non-scaling-stroke"/></svg>';
  }
  function toast(text) { UI.toasts.push({ text: text, at: Date.now() }); if (UI.toasts.length > 2) UI.toasts.shift(); setTimeout(function () { UI.toasts.shift(); var el = document.querySelector('.toasts'); if (el) el.innerHTML = toastsHtml(); }, 3800); }
  function toastsHtml() { return UI.toasts.map(function (t) { return '<div class="toast">' + esc(t.text) + '</div>'; }).join(''); }
  function save() { if (U.save10 && U.save10()) return; try { localStorage.setItem(KEY, JSON.stringify(U.state)); } catch (e) { /* storage may be unavailable */ } }
  function load() { try { var t = localStorage.getItem(KEY); if (t) { var o = JSON.parse(t); if (o && o.v === 10 && o.people && o.pos && o.cal && o.locs && o.diag && o.fixes) return o; } } catch (e) { /* ignore */ } return null; }
  function savePrefs() { try { localStorage.setItem(UIKEY, JSON.stringify({ navMin: UI.navMin, seenTut: true })); } catch (e) { /* ignore */ } }
  function loadPrefs() { try { return JSON.parse(localStorage.getItem(UIKEY) || '{}') || {}; } catch (e) { return {}; } }
  function slotName(i) { return D.DAYS[Math.floor(i / 4)] + ' ' + D.SLOTS[i % 4]; }
  function dlg(title, sub, body, foot, wide) {
    return '<div class="dlg-wrap" data-act="dlgBack"><div class="dlg' + (wide ? ' wide' : '') + '" role="dialog" aria-label="' + esc(title) + '">' +
      '<div class="dlg-h"><div><h2>' + esc(title) + '</h2>' + (sub ? '<div class="dlg-sub">' + sub + '</div>' : '') + '</div><button class="icon-btn" data-act="closeDlg" aria-label="Close">' + X + '</button></div>' +
      '<div class="dlg-b" data-scroll="dlg">' + body + '</div>' + (foot ? '<div class="dlg-f">' + foot + '</div>' : '') + '</div></div>';
  }
  /* v0.5: no info windows. The explanation is a tip: hover on a desktop, tap on a phone. */
  var INFO_TIP = {
    cohesion: 'Cohesion: how well the people in a team get on, 0 to 100. Alignment: whether the team pulls your way, 0 to 100. Together they multiply the value of work that depends on other people. A close team pulling against you does the most damage.',
    window: 'Reviews and promotions belong in the review period: weeks 24 to 26 and 50 to 52, or quarterly with the Performance check-ins policy. Outside it, a review reads as a warning and a promotion review starts talk.'
  };
  function infoBtn(k, label) { return '<span class="info-btn tap-tip" tabindex="0" role="note" aria-label="' + esc(INFO_TIP[k] || label || '') + '" data-tip="' + esc(INFO_TIP[k] || label || '') + '">' + ico(IC.info, 14) + '</span>'; }
  function small() { return window.innerWidth <= 900; }
  function ago(n) { return n <= 0 ? 'this week' : n === 1 ? '1 wk ago' : n + ' wk ago'; }
  function loadTagP(S, p) {
    var v = E.loadView(S, p); if (!v) return '<span class="pill unk" data-tip="Not seen yet. Any time with them or their team shows it.">Load unknown</span>';
    return loadTag(v.L).replace('</span>', (v.live || v.age <= 0 ? '' : ' · ' + ago(v.age)) + '</span>');
  }
  U.h = { loadTagP: loadTagP, small: small, esc: esc, rich: rich, baht: baht, full: full, pc: pc, sgn: sgn, unit: unit, units: units, skillName: skillName, traitPill: traitPill, traitPills: traitPills, dots: dots, meter: meter, moodCls: moodCls, stressCls: stressCls,
    avatar: avatar, loadTag: loadTag, spark: spark, toast: toast, save: save, slotName: slotName, dlg: dlg, ico: ico, X: X, infoBtn: infoBtn, ago: ago };

  /* ---------- shell ---------- */
  function shell() {
    var S = U.state, al = E.alerts(S), nBad = S.backlog.length + S.inbox.filter(function (x) { return !x.done; }).length, nOpen = S.order.filter(function (id) { return id !== 'ceo' && !S.pos[id].holder; }).length;
    var nav = TABS.map(function (t) {
      return '<button class="side-item' + (UI.tab === t.id ? ' on' : '') + '" data-act="tab" data-tab="' + t.id + '" title="' + t.label + '">' + ico(t.icon) + '<span>' + t.label + '</span>' +
        (t.id === 'calendar' && nBad ? '<span class="dotn">' + nBad + '</span>' : '') + (t.id === 'recruit' && nOpen ? '<span class="dotn soft">' + nOpen + '</span>' : '') + '</button>';
    }).join('');
    var days = D.DAYS.map(function (d, i) { return '<i class="' + (S.phase === 'run' && i < S.day ? 'done' : S.phase === 'run' && i === S.day ? 'now' : '') + '">' + d + '</i>'; }).join('');
    var runBtn = S.over ? '<button class="btn gold" data-act="showOver">See results</button>'
      : UI.running ? '<button class="btn" data-act="pause">Pause</button>'
        : '<button class="btn gold" data-act="run">' + (S.phase === 'run' ? 'Resume week' : 'Run week') + ' ▶</button>';
    var body = (U.views[UI.tab] || U.views.dashboard)(S);
    var bottom = ['dashboard', 'calendar', 'org', 'directory'].map(function (id) { var t = TABS.filter(function (x) { return x.id === id; })[0]; return '<button class="bt-item' + (UI.tab === id ? ' on' : '') + '" data-act="tab" data-tab="' + id + '">' + ico(t.icon, 20) + '<span>' + t.label.split(' ')[0] + '</span>' + (id === 'calendar' && nBad ? '<span class="dotn">' + nBad + '</span>' : '') + '</button>'; }).join('') +
      '<button class="bt-item' + (['company-hub', 'results'].indexOf(UI.tab) >= 0 ? ' on' : '') + '" data-act="more">' + ico('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>', 20) + '<span>More</span></button>';
    return '<div class="app' + (UI.navMin ? ' min' : '') + '"><nav class="side" aria-label="Modules"><div class="side-brand"><span class="logo">P</span><span class="lbl"><b>People Ops</b><small>v0.4 prototype</small></span><button class="nav-tog" data-act="navMin" data-tip="' + (UI.navMin ? 'Expand the menu' : 'Collapse the menu') + '" aria-label="' + (UI.navMin ? 'Expand the menu' : 'Collapse the menu') + '">' + ico(UI.navMin ? '<path d="M9 6l6 6-6 6M4 4v16"/>' : '<path d="M15 6l-6 6 6 6M20 4v16"/>', 16) + '</button></div>' +
      '<div class="side-list">' + nav + '</div><div class="side-foot">' +
      '<button class="side-item" data-act="help" title="Tutorial">' + ico('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 115 0c0 1.500-2.500 2-2.500 4M12 17.500v.010"/>') + '<span>Tutorial</span></button>' +
      '<button class="side-item" data-act="newAsk" title="New game">' + ico('<path d="M4 12a8 8 0 0114-5.300L20 8M20 4v4h-4M20 12a8 8 0 01-14 5.300L4 16M4 20v-4h4"/>') + '<span>New game</span></button>' +
      '</div></nav>' +
      '<div class="main"><header class="top"><div class="org-pick"><span>' + esc(D.COMPANY.note) + '</span><b>' + esc(D.COMPANY.en) + '</b></div>' +
      '<div class="clock"><span class="wk">Week ' + S.week + '<span class="muted small"> of ' + E.lenOf(S) + '</span></span><span class="days">' + days + '</span></div><span class="top-gap"></span>' +
      '<div class="cashbox"><span>Cash</span><b class="' + (S.cash < 0 ? 'bad-t' : '') + '">' + baht(S.cash) + '</b></div>' +
      '<div class="seg small speed" role="group" aria-label="Speed">' + [1, 2, 4].map(function (v) { return '<button data-act="speed" data-v="' + v + '" aria-pressed="' + (UI.speed === v) + '">' + v + '×</button>'; }).join('') + '</div>' +
      '<div class="seg small"><button data-act="auto" aria-pressed="' + UI.auto + '" title="Runs week after week until something needs you">Auto-run</button></div>' + runBtn +
      '<button class="icon-btn" data-act="tab" data-tab="dashboard" aria-label="Alerts">' + ico('<path d="M6 16V11a6 6 0 1112 0v5l1.500 2h-15zM10 20a2 2 0 004 0"/>') + (al.length ? '<span class="badge">' + al.length + '</span>' : '') + '</button></header>' +
      '<div class="content">' + body + '</div></div><nav class="bottom">' + bottom + '</nav></div>' +
      (UI.dlg ? (U.dialogs[UI.dlg.type] ? U.dialogs[UI.dlg.type](S, UI.dlg) : '') : '') + '<div class="toasts">' + toastsHtml() + '</div>';
  }
  function render() {
    var keep = {};
    document.querySelectorAll('[data-scroll]').forEach(function (el) { keep[el.getAttribute('data-scroll')] = [el.scrollTop, el.scrollLeft]; });
    hideTip(); document.getElementById('root').innerHTML = (U.shell || shell)(); decorate(document.getElementById('root'));
    document.querySelectorAll('[data-scroll]').forEach(function (el) { var k = keep[el.getAttribute('data-scroll')]; if (k) { if (k[0]) el.scrollTop = k[0]; if (k[1]) el.scrollLeft = k[1]; } });
    if (UI.tab === 'org' && U.mountOrg) U.mountOrg();
    if (U.afterRender) U.afterRender();
  }
  U.render = render;
  function go(tab) { UI.tab = tab; try { history.replaceState(null, '', '#' + tab); } catch (e) { /* ignore */ } }
  U.go = go;

  /* ---------- run loop: plan, run, interrupt ---------- */
  function delay() { return UI.speed === 1 ? 900 : UI.speed === 2 ? 420 : 130; }
  function tick() {
    var S = U.state; if (!UI.running) return;
    var r = E.runDay(S);
    if (r.pending) { UI.running = false; UI.dlg = { type: 'urgent', item: r.pending }; render(); return; }
    if (S.over) { UI.running = false; save(); UI.run = null; UI.dlg = { type: 'over' }; render(); return; }
    if (r.weekEnd) {
      save();
      if (UI.auto && !S.stops.length) { var rp = S.report; toast('Week ' + rp.week + ': ' + (rp.profit >= 0 ? 'profit ' : 'loss ') + baht(Math.abs(rp.profit)) + ', ' + rp.ok + ' of ' + (rp.ok + rp.fail) + ' tasks landed'); UI.run = { week: S.week }; render(); UI.timer = setTimeout(tick, delay() * 1.5); return; }
      UI.running = false; UI.run = null; UI.bell = false; UI.dlg = { type: 'week', week: S.report.week }; render(); return;
    }
    render(); UI.timer = setTimeout(tick, delay());
  }
  U.ACT.run = function () { var S = U.state; if (S.over) return; if (!S.objective) { UI.dlg = { type: 'objective' }; render(); return; } UI.place = null; UI.pick = null; UI.running = true; UI.dlg = null; UI.bell = false; go('calendar'); if (!UI.run || UI.run.done || UI.run.week !== S.week) UI.run = { week: S.week }; render(); clearTimeout(UI.timer); UI.timer = setTimeout(tick, Math.min(350, delay())); };
  U.ACT.pause = function () { UI.running = false; clearTimeout(UI.timer); render(); };
  U.ACT.speed = function (d) { UI.speed = +d.v; render(); };
  U.ACT.auto = function () { UI.auto = !UI.auto; render(); };
  U.ACT.tab = function (d) { go(d.tab); UI.dlg = null; UI.tsel = []; UI.bell = false; if (d.sel) { UI.sel = d.sel; UI.orgView = 'chart'; UI.drawer = true; } if (d.tab !== 'calendar') UI.place = null; if (d.sub) UI.hubTab = d.sub; if (d.rec) UI.recTab = d.rec; render(); };
  U.ACT.navMin = function () { UI.navMin = !UI.navMin; UI.fitted = false; savePrefs(); render(); };
  U.ACT.more = function () { UI.dlg = { type: 'more' }; render(); };
  U.ACT.closeDlg = function () { if (UI.dlg && (UI.dlg.type === 'urgent' || (UI.dlg.type === 'objective' && !U.state.objective))) return; if (UI.dlg && UI.dlg.type === 'placeAt') UI.place = null; UI.dlg = null; UI.pick = null; render(); };
  U.ACT.dlgBack = function (d, el, e) { if (e.target === el) U.ACT.closeDlg(); };
  U.ACT.help = function () { UI.dlg = { type: 'tut', page: 0 }; render(); };
  U.ACT.info = function (d) { UI.dlg = { type: 'info', k: d.k }; render(); };
  U.ACT.newAsk = function () { UI.dlg = { type: 'new' }; render(); };
  U.ACT.newDo = function () { UI.running = false; clearTimeout(UI.timer); U.state = E.newGame(); UI.dlg = { type: 'setup' }; go('dashboard'); UI.sel = null; UI.dirSel = null; UI.place = null; UI.fitted = false; UI.hubLoc = 'hq'; save(); render(); };
  U.ACT.showOver = function () { UI.dlg = { type: 'over' }; render(); };
  U.ACT.planNext = function () { UI.dlg = null; go('calendar'); render(); };
  U.ACT.urgMode = function (d) { UI.dlg.mode = d.mode; render(); };
  U.CHG.urgWho = function (v) { UI.dlg.who = v; render(); };
  U.ACT.urgent = function () {
    var S = U.state, d = UI.dlg; if (!d || d.type !== 'urgent' || !d.mode) return;
    var need = d.mode === 'delegate' || d.mode === 'bundle', sel = document.getElementById('urg-del');
    E.respondEvent(S, d.item, d.mode, need ? (d.who || (sel && sel.value) || null) : null);
    UI.dlg = null; UI.running = true; tick();
  };

  /* ---------- tutorial: four pages, then the objective ---------- */
  var TUT = [
    { t: 'Your job', s: 'You run the company. You do not do the work.',
      b: '<div class="tut-chain"><span>People</span><i>→</i><span>Culture</span><i>→</i><span>Productivity</span><i>→</i><span>Output</span><i>→</i><span>Revenue</span></div>' +
        '<ul><li><b>Skills</b> decide whether a task lands each week.</li><li><b>Traits</b> decide how people get on, and how much they can take.</li><li><b>Doing nothing sinks the company.</b> Pay drifts, direction fades, people leave.</li></ul>' },
    { t: 'Your week', s: 'Plan, run, get interrupted.',
      b: '<div class="tut-steps"><div><b>1. Plan</b><span>20 time blocks. Every people action costs one.</span></div><div><b>2. Run</b><span>The week plays out and stops when something needs you.</span></div><div><b>3. Interrupt</b><span>Events and requests land on you. Ignored, they cost you.</span></div></div>' +
        '<ul><li>Choose the action, who it is with, then the time.</li><li>People have their own week. Book them when busy and they move their work.</li><li>Leave free blocks, or book a Relax block. A burnt-out CEO is worse at everything.</li></ul>' },
    { t: 'Your people', s: 'You only know what you take time to find out.',
      b: '<ul><li>Traits, mood and workload stay hidden until you spend time with someone.</li><li>Pick up to two <b>focus</b> tiles on the Dashboard. Every conversation comes back with something on them.</li><li>A 1:1 can repeat weekly and have its own topic.</li>' +
        '<li>When a seat empties, the team picks up some of its work, or none. You can hand any task to anyone.</li><li>A <b>problem</b> in the log can be handed to someone, or fixed with one of your blocks.</li></ul>' },
    { t: 'Your company', s: 'What the company decides once and lives with.',
      b: '<ul><li><b>Recruitment</b>: one tab per open seat. Interview, then hire.</li><li><b>Company Hub</b>: policies, benefits, practices, office, branch.</li><li><b>Payroll</b> comes to you every four weeks. Check it or trust it.</li></ul>' +
        '<p>Next you choose one objective for the year, judged at week 52.</p><p class="small muted">All people, companies and events are fictional. Costs and rules are game rules, not legal guidance.</p>' }
  ];
  U.dialogs.tut = function (S, d) {
    var p = TUT[d.page], last = d.page === TUT.length - 1;
    var dotsH = '<div class="tut-dots">' + TUT.map(function (x, i) { return '<button data-act="tutGo" data-v="' + i + '" aria-label="Page ' + (i + 1) + '" aria-current="' + (i === d.page) + '"></button>'; }).join('') + '</div>';
    return dlg(p.t, (d.page + 1) + ' of ' + TUT.length + ' · ' + esc(p.s), '<div class="tut">' + p.b + '</div>',
      dotsH + '<span class="top-gap"></span>' + (d.page > 0 ? '<button class="btn" data-act="tutGo" data-v="' + (d.page - 1) + '">Back</button>' : '<button class="btn" data-act="tutSkip">Skip</button>') +
      '<button class="btn primary" data-act="' + (last ? 'tutSkip' : 'tutGo') + '" data-v="' + (d.page + 1) + '">' + (last ? (S.objective ? 'Done' : 'Choose my objective') : 'Next') + '</button>', true);
  };
  U.ACT.tutGo = function (d) { UI.dlg.page = Math.max(0, Math.min(TUT.length - 1, +d.v)); render(); };
  U.ACT.tutSkip = function () { savePrefs(); UI.dlg = U.state.objective ? null : { type: 'objective' }; render(); };
  U.dialogs.objective = function (S) {
    var body = '<p>Pick one. It shows on your Dashboard all year and is judged at the end of week 52. You can still fail the company while chasing it.</p><div class="obj-grid">' +
      D.OBJECTIVES.map(function (o) { return '<button class="obj" data-act="objPick" data-id="' + o.id + '"><b>' + esc(o.en) + '</b><span class="th">' + esc(o.th) + '</span><small>' + esc(o.desc) + '</small></button>'; }).join('') + '</div>';
    return dlg('Choose your objective', 'One aim for year one', body, '', true);
  };
  U.ACT.objPick = function (d) { E.setObjective(U.state, d.id); UI.dlg = null; save(); render(); };
  var INFO = {
    cohesion: { t: 'Cohesion and alignment', b: '<p><b>Cohesion</b> is how well the people inside one team get on with each other. It is the average of their relationships, from 0 to 100. It rises when people have good exchanges and falls with friction, gossip and conflict.</p>' +
      '<p><b>Alignment</b> is whether that team pulls in the direction you set, from 0 to 100. It rises with a capable head, your strategy work, town halls and your attention. It fades when you are absent or when uncertainty is high.</p>' +
      '<p>Together they multiply the value of work that depends on other people. Work done alone is barely touched.</p>' +
      '<table class="tbl"><thead><tr><th>Team</th><th class="num">Cohesion</th><th class="num">Alignment</th><th class="num">Back-and-forth work</th></tr></thead><tbody>' +
      '<tr><td>Close, pulling your way</td><td class="num">90</td><td class="num">85</td><td class="num good-t">+23%</td></tr><tr><td>Close, pulling against you</td><td class="num">90</td><td class="num">20</td><td class="num bad-t">-12%</td></tr><tr><td>Not close, pulling against you</td><td class="num">20</td><td class="num">20</td><td class="num bad-t">-7%</td></tr></tbody></table>' +
      '<p class="small muted" style="margin-top:8px">The middle row is the trap: a tight team that has turned against the direction does more damage than a loose one. Fix alignment before you invest in bonding.</p>' },
    window: { t: 'The review period', b: '<p>Performance reviews and promotion decisions belong in the review period: mid-year (weeks 24 to 26) and year-end (weeks 50 to 52). The Performance check-ins policy can make it quarterly.</p>' +
      '<ul><li>A performance review <b>outside</b> the period reads as a signal that something is wrong. A decent performer loses morale and trust, a Worrier more so, and teammates notice.</li>' +
      '<li>A promotion review outside the period gets talked about. The person then expects an answer within 8 weeks, and feels passed over if none comes.</li>' +
      '<li>A promotion outside the period makes the team ask why now: peers lose a little morale and the team loses alignment.</li></ul><p>Probation reviews are not affected: they have their own date.</p>' }
  };
  U.dialogs.info = function (S, d) { var x = INFO[d.k]; return x ? dlg(x.t, '', x.b, '<button class="btn primary" data-act="closeDlg">Got it</button>', true) : ''; };

  /* ---------- week, urgent, over ---------- */
  var STOP_WHY = { problem: 'Something is wrong with the company and you do not know what yet', event: 'Something on your calendar needs a decision', backlog: 'Something serious landed in your people backlog', due: 'A backlog item is due this week and is not on your calendar yet', left: 'Someone resigned', burnout: 'Someone burned out', month: 'Month-end results are in' };
  function resultHtml(r) {
    var parts = r.parts.map(function (p) { return '<div class="part"><span><b>' + esc(p.name) + '</b></span><small>' + esc(p.role) + (p.vacant ? '' : ' · <b>' + esc(D.SKILL[r.skill].en) + '</b> level ' + p.lvl) + '</small>' + (U.oddsArrow ? U.oddsArrow(p.delta) : '') + '</div>'; }).join('');
    return '<div class="result o-' + r.out + '"><h5>' + esc(r.title) + ': ' + esc(r.word) + '</h5>' + (r.fx ? '<p class="small">' + rich(r.fx) + '</p>' : '') +
      (r.odds != null ? '<p class="small muted">In truth the chance was: ' + E.oddsWord(r.odds).word.toLowerCase() + '. You saw: ' + E.oddsSeen(r).text.toLowerCase() + '.</p>' + parts : '') + '</div>';
  }
  function feedLi(f) {
    var S = U.state, key = f.ic || D.LOG_IC[f.t] || 'info', fx = '';
    if (f.t === 'bad') {
      var pend = E.fixPending(S, f.n);
      if (f.fixed) fx = '<span class="pill good">Put right</span>';
      else if (pend) fx = '<span class="pill mixed">' + (pend.owner === 'ceo' ? 'On your calendar' : 'With ' + esc(S.people[pend.owner] ? S.people[pend.owner].name.split(' ')[0] : 'someone')) + '</span>';
      else if (E.fixable(S, f)) fx = '<span class="f-fix io"><button class="btn tiny" data-act="fixAsk" data-n="' + f.n + '" data-ic="userplus" data-tip="Hand it to someone to put right">Assign</button><button class="btn tiny" data-act="fixMine" data-n="' + f.n + '" data-ic="calplus" data-tip="Put it right yourself: one block">Fix it</button></span>';
    }
    return '<li class="f-' + f.t + (UI.logOpen === f.n ? ' open' : '') + '" data-act="logOpen" data-n="' + f.n + '"><span class="f-ic">' + ico(IC[key] || IC.info, 15) + '</span><span class="when">W' + f.w + ' ' + D.DAYS[f.d] + '</span><span class="f-x">' + rich(f.x) + '</span>' + fx + '</li>';
  }
  U.ACT.logOpen = function (d) { UI.logOpen = UI.logOpen === +d.n ? null : +d.n; render(); };
  U.feedLi = feedLi;
  U.toastsHtml = toastsHtml; U.tick = tick; U.resultHtml = resultHtml; U.STOP_WHY = STOP_WHY; U.showTip = showTip; U.hideTip = hideTip; U.savePrefs = savePrefs;
  /* how the work flowed this week: where it is stuck, and what leaked */
  function flowHtml(S, rp) {
    if (!rp) return '<div class="empty">Run a week to see how work flows through the company.</div>';
    var cap = rp.cap || 0, wait = rp.backlog == null ? S.backlogTHB : rp.backlog, mx = Math.max(rp.sales, cap, rp.rev, 1), weeks = cap ? wait / cap : 0;
    var lim = rp.strike ? 'strike' : rp.idle > .12 ? 'sales' : (E.waitAlarm ? E.waitAlarm(S, rp) : cap && wait > cap * 3) ? 'delivery' : '';
    function box(label, val, sub, w, hot, big) { return '<div class="fl' + (hot ? ' hot' : '') + '"><span>' + label + '</span><b class="fl-v">' + (big || baht(val) + '<i> a week</i>') + '</b><div class="fl-bar"><i style="width:' + Math.max(4, Math.min(100, w * 100)) + '%"></i></div><small>' + sub + '</small>' + (hot ? '<em>Bottleneck</em>' : '') + '</div>'; }
    var out = '<div class="flow">' + box('New deals signed', rp.sales, 'this week', rp.sales / mx, lim === 'sales') + '<i class="fl-a">→</i>' +
      box('Signed work waiting', wait, cap ? baht(wait) + ' of signed work' : 'no delivery capacity', Math.min(1, weeks / 6), false, cap ? weeks.toFixed(1) + '<i> weeks</i>' : baht(wait)) + '<i class="fl-a">→</i>' +
      box('Delivery capacity', cap, rp.idle > .02 ? pc(rp.idle) + ' went unused' : 'fully used', cap / mx, lim === 'delivery') + '<i class="fl-a">→</i>' +
      box('Delivered = revenue', rp.rev, 'this week', rp.rev / mx, false) + '</div>' +
      '<p class="small muted fl-leg">The bars for new deals, capacity and revenue share one scale: the longest is the largest of the three, ' + baht(mx) + ' a week. The waiting bar counts weeks of work waiting and is full at 6 weeks.</p>';
    var say = lim === 'sales' ? 'Sales is the bottleneck: Delivery could have done ' + pc(rp.idle) + ' more. More or better selling raises revenue. More consultants would not.'
      : lim === 'delivery' ? 'Delivery is the bottleneck: ' + weeks.toFixed(1) + ' weeks of signed work are waiting. More delivery capacity raises revenue. More selling would not. Past 6 weeks, clients walk away.'
        : lim === 'strike' ? 'Strike week: Sales and Delivery did not work.' : 'Sales and delivery are in step.';
    var leaks = [];
    if (rp.leak > 0) leaks.push(['leaked through failed finance tasks', rp.leak]);
    if (rp.lost > 0) leaks.push(['of signed work walked away', rp.lost]);
    if (rp.oneoff > 0) leaks.push(['one-off spending', rp.oneoff]);
    return out + '<div class="fl-say ' + (lim ? 'bad' : 'ok') + '">' + ico(lim ? IC.warn : IC.check, 16) + '<span>' + say + '</span></div>' +
      (leaks.length ? '<div class="leaks">' + leaks.map(function (l) { return '<span class="leak">' + ico(IC.drop, 13) + '<b>' + full(l[1]) + '</b> ' + l[0] + '</span>'; }).join('') + '</div>' : '');
  }
  U.flowHtml = flowHtml;
  U.dialogs.week = function (S) {
    var r = S.report; if (!r) return '';
    var H = S.history, prev = H.length > 1 ? H[H.length - 2] : null, wkFeed = S.feed.filter(function (f) { return f.w === r.week; });
    function delta(cur, old, good) { if (old == null) return ''; var d = cur - old; if (Math.abs(d) < 1000) return ''; return '<span class="trend ' + ((d > 0) === good ? 'up' : 'down') + '">' + (d > 0 ? '▲ ' : '▼ ') + baht(Math.abs(d)) + '</span>'; }
    var rate = r.ok / Math.max(1, r.ok + r.fail), pr = prev ? prev.ok / Math.max(1, prev.ok + prev.fail) : null;
    var tiles = '<div class="grid g4" style="margin-bottom:12px">' +
      '<div class="card"><div class="tile-k"><span>Revenue</span>' + delta(r.rev, prev && prev.rev, true) + '</div><div class="tile-v">' + baht(r.rev) + '</div></div>' +
      '<div class="card"><div class="tile-k"><span>Costs</span>' + delta(r.cost, prev && prev.cost, false) + '</div><div class="tile-v">' + baht(r.cost) + '</div></div>' +
      '<div class="card"><div class="tile-k"><span>' + (r.profit >= 0 ? 'Profit' : 'Loss') + '</span></div><div class="tile-v ' + (r.profit >= 0 ? 'good-t' : 'bad-t') + '">' + baht(Math.abs(r.profit)) + '</div></div>' +
      '<div class="card"><div class="tile-k"><span>Tasks landed</span>' + (pr == null || Math.abs(rate - pr) < .005 ? '' : '<span class="trend ' + (rate > pr ? 'up' : 'down') + '">' + (rate > pr ? '▲' : '▼') + '</span>') + '</div><div class="tile-v">' + pc(rate) + '<small>' + r.ok + ' of ' + (r.ok + r.fail) + (r.open ? ', ' + r.open + ' with nobody on them' : '') + '</small></div></div></div>';
    var teams = '<div class="tbars">' + r.deptRate.map(function (x) { var u = unit(x.dept), v = x.rate == null ? 0 : x.rate * 100; return '<div><span>' + esc(u.en) + '</span><div class="tbar"><i style="width:' + v + '%;background:' + u.color + '"></i></div><b class="' + (v < 85 ? 'bad-t' : v < 93 ? 'warn-t' : 'good-t') + '">' + (x.rate == null ? '-' : Math.round(v) + '%') + '</b></div>'; }).join('') + '</div>';
    var own = '<div class="own-chips">' + r.own.map(function (o) { return '<div class="ochip ' + (o.ok ? 'ok' : 'no') + '">' + ico(o.ok ? IC.check : IC.x, 16) + '<div><b>' + esc(o.name) + '</b><small>' + o.blocks + ' of ' + o.need + ' blocks · ' + pc(o.p) + ' chance · ' + (o.ok ? 'moved forward' : o.blocks ? 'slipped' : 'no time given') + '</small><em>' + esc((o.fx || '').replace(/±/g, o.ok ? '+' : '-').replace(' next week', '')) + '</em></div></div>'; }).join('') + '</div>';
    var mv = r.movers || [], down = mv.filter(function (x) { return x.d <= -1.5; }).slice(0, 3), up = mv.filter(function (x) { return x.d >= 1.5; }).slice(-3).reverse();
    function mchip(x, cls) { var p = S.people[x.id]; return '<button class="mchip ' + cls + '" data-act="seePerson" data-id="' + x.id + '">' + (p ? h0.avatar(p) : '') + '<span><b>' + esc(x.name) + '</b><small>' + (E.titleOf && p ? esc(E.titleOf(S, p)) + ' · ' : '') + 'morale ' + (x.d > 0 ? '▲ +' : '▼ ') + x.d.toFixed(1) + '</small></span></button>'; }
    var h0 = U.h, movers = down.length || up.length ? '<div class="movers">' + down.map(function (x) { return mchip(x, 'down'); }).join('') + up.map(function (x) { return mchip(x, 'up'); }).join('') + '</div>' : '<div class="empty">No big swings among the people you know well enough to read.</div>';
    function wrow(x, cls) { return '<div class="wchip ' + cls + '">' + ico(cls === 'in' ? IC.plus : IC.x, 14) + '<span><b>' + esc(x.name) + '</b><small>' + esc(x.who.length > 2 ? x.who.length + ' people' : x.who.join(', ')) + ' · ' + (cls === 'in' ? '+' + x.hrs + 'h each · ' : '') + esc(x.src) + '</small></span></div>'; }
    var wIn = r.workIn || [], wOut = r.workOut || [], work = wIn.length || wOut.length ? '<h4>Extra work <span class="wk-counts"><i class="c-bad">' + wIn.length + ' started</i><i class="c-good">' + wOut.length + ' ended</i></span></h4><div class="wchips">' + wIn.map(function (x) { return wrow(x, 'in'); }).join('') + wOut.map(function (x) { return wrow(x, 'out'); }).join('') + '</div>' : '';
    var learned = wkFeed.filter(function (f) { return f.t === 'insight'; }), notes = wkFeed.filter(function (f) { return f.t === 'bad' || f.t === 'good' || f.t === 'people' || f.t === 'team'; }).slice(-12);
    var counts = { bad: 0, good: 0, people: 0, team: 0 }; wkFeed.forEach(function (f) { if (counts[f.t] != null) counts[f.t]++; });
    var body = tiles + '<h4>How the work flowed</h4>' + flowHtml(S, r) +
      '<div class="grid g2e" style="margin-top:14px"><div><h4>Tasks landed by team</h4>' + teams + '</div><div><h4>Mood this week</h4>' + movers + '</div></div>' +
      work + '<h4>Your own work</h4>' + own +
      (S.lastResults.length ? '<h4>Key moments</h4>' + S.lastResults.map(resultHtml).join('') : '') +
      (learned.length ? '<h4>What you learned</h4><div class="learned">' + learned.map(function (f) { return '<div>' + ico(IC.bulb, 15) + '<span>' + esc(f.x) + '</span></div>'; }).join('') + '</div>' : '') +
      (notes.length ? '<h4>What happened <span class="wk-counts"><i class="c-bad">' + counts.bad + (counts.bad === 1 ? ' problem' : ' problems') + '</i><i class="c-good">' + counts.good + (counts.good === 1 ? ' win' : ' wins') + '</i><i class="c-people">' + (counts.people + counts.team) + ' about people</i></span></h4><ul class="feed">' + notes.map(feedLi).join('') + '</ul>' : '') +
      (S.stops.length ? '<h4>Why it stopped</h4><ul>' + S.stops.map(function (s2) { return '<li>' + (STOP_WHY[s2] || s2) + '</li>'; }).join('') + '</ul>' : '');
    return dlg('Week ' + r.week + ' results', 'Now planning week ' + S.week, body, '<button class="btn" data-act="closeDlg">Close</button><button class="btn primary" data-act="planNext">Plan week ' + S.week + '</button>', true);
  };
  function typeLine(t) { return t === 'conj' ? 'Weakest link: the least capable person in the room caps the result.' : t === 'disj' ? 'One star is enough: the best person carries it.' : 'Team effort: everyone\'s contribution adds up.'; }
  /* v0.6: no percentages on big events. A word for the chance, arrows for who moves it. */
  var ARROW = { '2': ['▲▲', 'good-t', 'helps a lot'], '1': ['▲', 'good-t', 'helps'], '0': ['·', 'muted', 'makes no difference'], '-1': ['▼', 'bad-t', 'hurts'], '-2': ['▼▼', 'bad-t', 'hurts a lot'] };
  function arrow(d) { var a = ARROW[String(E.oddsArrow(d))]; return '<span class="d arw ' + a[1] + '" aria-label="' + a[2] + '" data-tip="' + a[2].charAt(0).toUpperCase() + a[2].slice(1) + '">' + a[0] + '</span>'; }
  function pips(lo, hi) { var s = ''; for (var i = 1; i <= 5; i++) s += '<i class="' + (i <= lo.n ? 'on ' + lo.cls : i <= hi.n ? 'may' : '') + '"></i>'; return '<span class="odds-pips">' + s + '</span>'; }
  function oddsHtml(o, label) {
    var seen = E.oddsSeen(o);
    var parts = o.parts.map(function (p) { return '<div class="part"><span><b>' + esc(p.name) + '</b></span><small>' + esc(p.role) + (p.vacant ? ' · nobody in the seat' : ' · <b>' + esc(D.SKILL[o.skill].en) + '</b> level ' + p.lvl) + '</small>' + arrow(p.delta) + '</div>'; }).join('');
    var notes = o.notes.map(function (n) { return '<div class="part"><span class="muted">' + esc(n[0]) + '</span>' + arrow(n[1]) + '</div>'; }).join('');
    return '<div class="odds words"><div class="odds-num"><span>' + esc(label || 'Chance of success') + '</span><b class="' + seen.lo.cls + '-t">' + esc(seen.text) + '</b></div>' + pips(seen.lo, seen.hi) + '</div>' +
      '<div class="small muted" style="margin:6px 0 2px">Who moves it (against a merely capable person in the same seat)</div>' + parts + notes;
  }
  U.oddsHtml = oddsHtml; U.typeLine = typeLine; U.oddsArrow = arrow;
  function companions(S, item) {
    var ev = item.def || D.EVENT[item.ev];
    return E.people(S).filter(E.working).sort(function (a, b) { return E.momentScore(S, b, ev.skill) - E.momentScore(S, a, ev.skill); }).slice(0, 14);
  }
  U.companions = companions;
  U.dialogs.urgent = function (S, d) {
    var item = S.inbox.filter(function (x) { return x.id === d.item; })[0]; if (!item) return '';
    var ev = D.EVENT[item.ev], today = S.day * 4 + 2, bump = [], dels = companions(S, item), mode = d.mode || null, need = mode === 'delegate' || mode === 'bundle';
    for (var i = today; i < today + ev.blocks && i < 20; i++) if (S.cal[i]) bump.push(E.describeBlock(S, S.cal[i]).label);
    var who = d.who && dels.some(function (p) { return p.id === d.who; }) ? d.who : (dels[0] ? dels[0].id : null);
    var modes = [['attend', 'Go myself', 'user'], ['bundle', 'Bring someone', 'people'], ['delegate', 'Send someone', 'send'], ['skip', 'Nobody goes', 'ban']].filter(function (m) { return dels.length || (m[0] !== 'bundle' && m[0] !== 'delegate'); });
    var seg = '<div class="seg ev-modes" style="margin:10px 0">' + modes.map(function (m) { return '<button data-act="urgMode" data-mode="' + m[0] + '" data-ic="' + m[2] + '" aria-pressed="' + (mode === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div>';
    var pickWho = need ? '<div class="field">' + (mode === 'bundle' ? 'Who comes with you' : 'Who goes in your place') + '<select id="urg-del" data-chg="urgWho">' + dels.map(function (p) { return '<option value="' + p.id + '"' + (p.id === who ? ' selected' : '') + '>' + esc(p.name) + ' · ' + esc(E.posOf(S, p).title) + '</option>'; }).join('') + '</select></div>' : '';
    var o = !mode || mode === 'skip' ? null : E.eventOdds(S, Object.assign({}, item, mode === 'delegate' ? { mode: 'delegate', delegate: who } : { mode: 'attend', extra: mode === 'bundle' ? [who] : [] }));
    var body = '<p>' + rich(ev.desc) + '</p><p class="small muted">' + ev.blocks + ' block' + (ev.blocks > 1 ? 's' : '') + ' this afternoon. ' + typeLine(ev.type) + '</p>' + seg + pickWho +
      (o ? oddsHtml(o, mode === 'delegate' ? 'If they go alone' : mode === 'bundle' ? 'If you both go' : 'If you go yourself') : '') +
      (mode === 'skip' ? '<div class="note bad">If nobody goes: ' + esc(E.fxText(ev.lose) || 'nothing happens') + '.</div>' : '') +
      ((mode === 'attend' || mode === 'bundle') && bump.length ? '<div class="note">Bumps: ' + esc(bump.join(', ')) + '.</div>' : '') +
      (!mode ? '<p class="small muted">Choose what to do. Nothing is decided until you confirm.</p>' : need ? '<p class="small muted">It adds to their week. If the time clashes, they move their work.</p>' : '');
    return dlg('Urgent: ' + ev.title, 'Your week is interrupted', body, '<button class="btn primary" data-act="urgent"' + (mode && (!need || who) ? '' : ' disabled') + '>Confirm</button>');
  };
  U.dialogs.new = function () { return dlg('Start a new game?', '', '<p>This replaces the company you are running now with a fresh one.</p>', '<button class="btn" data-act="closeDlg">Keep playing</button><button class="btn danger" data-act="newDo">New game</button>'); };
  U.dialogs.more = function () {
    var extra = [['help', 'Tutorial', '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 115 0c0 1.500-2.500 2-2.500 4M12 17.500v.010"/>'], ['newAsk', 'New game', '<path d="M4 12a8 8 0 0114-5.300L20 8M20 4v4h-4M20 12a8 8 0 01-14 5.300L4 16M4 20v-4h4"/>']];
    return dlg('More', '', TABS.slice(4).map(function (t) { return '<button class="side-item" style="color:var(--ink)" data-act="tab" data-tab="' + t.id + '">' + ico(t.icon) + '<span>' + t.label + '</span></button>'; }).join('') +
      extra.map(function (x) { return '<button class="side-item" style="color:var(--ink)" data-act="' + x[0] + '">' + ico(x[2]) + '<span>' + x[1] + '</span></button>'; }).join(''), '');
  };
  function objectiveHtml(S, compact) {
    var o = E.objective(S); if (!o) return '<div class="card obj-card"><div class="obj-k">' + ico(IC.target, 16) + ' Your objective</div><p class="small muted">Not chosen yet.</p><button class="btn small primary" data-act="objAsk">Choose an objective</button></div>';
    var of = !compact && !S.over, on = S.focus.indexOf('objective') >= 0;
    return '<div class="card obj-card' + (o.met ? ' met' : '') + (of ? ' foc' + (on ? ' on' : '') : '') + '"' + (of ? ' data-act="focus" data-k="objective" data-tip="' + (on ? 'Your focus this week. Click to drop it.' : 'Click to make your objective a focus for the week') + '"' : '') + '>' + (of ? '<i class="pin">' + ico(IC.target, 13) + '</i>' : '') + '<div class="obj-k">' + ico(IC.target, 16) + ' Your objective <span class="pill ' + (o.met ? 'good' : 'mixed') + '">' + (o.met ? (S.over ? 'Achieved' : 'On target today') : (S.over ? 'Not achieved' : Math.round(o.pct * 100) + '% of the way')) + '</span></div>' +
      '<h2>' + esc(o.en) + ' <span class="th">' + esc(o.th) + '</span></h2>' + (compact ? '' : '<p class="small muted">' + esc(o.desc) + '</p>') +
      '<div class="obj-bar"><i style="width:' + Math.round(o.pct * 100) + '%"></i></div>' +
      '<div class="obj-lines">' + o.lines.map(function (l) { return '<div><span class="' + (l[2] ? 'ok' : 'no') + '">' + (l[2] ? '✓' : '○') + '</span><span>' + esc(l[0]) + '</span><b class="mono">' + esc(l[1]) + '</b></div>'; }).join('') + '</div></div>';
  }
  U.objectiveHtml = objectiveHtml;
  U.ACT.objAsk = function () { UI.dlg = { type: 'objective' }; render(); };
  function scoreHtml(S, sc) {
    return objectiveHtml(S, true) + '<div class="scores" style="margin-top:var(--gapx)"><div class="card score"><div class="tile-k">Business score</div><b>' + sc.business + '</b><p class="small muted">Cash ' + full(sc.cash) + ', revenue ' + sgn(sc.growth) + ' since the first month, client satisfaction ' + Math.round(S.meters.sat) + '.</p></div>' +
      '<div class="card score"><div class="tile-k">People score</div><b>' + sc.people + '</b><p class="small muted">' + pc(sc.stay) + ' of people stayed, ' + sc.tiers + ' practice level' + (sc.tiers === 1 ? '' : 's') + ' gained, plus morale, alignment and cohesion today.</p></div></div>';
  }
  U.scoreHtml = scoreHtml;
  U.dialogs.over = function (S) {
    var sc = E.score(S), bust = S.over && S.over.why === 'cash';
    var body = (bust ? '<div class="note bad">The company ran out of cash and credit in week ' + S.over.week + '.</div>' : '<div class="note ok">You finished year one.</div>') + scoreHtml(S, sc);
    return dlg(bust ? 'Out of cash' : 'Year one complete', D.COMPANY.en, body, '<button class="btn" data-act="closeDlg">Look around</button><button class="btn primary" data-act="newDo">New game</button>', true);
  };

  /* ---------- problems you are diagnosing, and requests for your backing ---------- */
  function problemsHtml(S) {
    var list = S.diag.filter(function (d) { return !d.done || S.week - d.closedWeek < 6; });
    return list.map(function (d) {
      var owner = d.owner === 'ceo' ? null : S.people[d.owner], steps = ['Where', 'What', 'Who and the fix'], by = d.by ? (d.by === 'ceo' ? 'you' : (S.people[d.by] || {}).name) : null;
      var conf = d.acc == null ? '' : d.acc >= .8 ? 'Confident' : d.acc >= .62 ? 'Fairly sure' : 'A hunch';
      var planned = S.cal.filter(function (b, i) { return b && b.t === 'diag' && b.id === d.id && i >= E.minIndex(S); }).length;
      return '<div class="prob' + (d.done ? ' done' : '') + '"><div class="prob-h">' + ico(IC.search, 16) + '<b>' + { revenue: 'The company is losing money', tasks: 'Too many tasks fail', people: 'Morale is falling' }[d.kind] + '</b><span class="pill ' + (d.done ? 'good' : 'mixed') + '">' + (d.done ? 'Diagnosed in week ' + d.closedWeek : 'Open since week ' + d.since) + '</span></div>' +
        '<div class="prob-steps">' + steps.map(function (st, i) { return '<div class="' + (d.clues[i] ? 'on' : '') + '"><span>' + (i + 1) + ' ' + st + '</span><p>' + (d.clues[i] ? esc(d.clues[i]) : 'Not known yet') + '</p></div>'; }).join('') + '</div>' +
        '<div class="obj-bar"><i style="width:' + Math.round(d.prog * 100) + '%"></i></div>' +
        '<div class="prob-f"><span class="small muted">' + (d.done ? 'Worked out by ' + esc(by || 'you') + '. ' : owner ? esc(owner.name) + ' is on it, on top of their own work. ' : 'With you: your strategy and management blocks move it slowly. ') + (conf ? 'Confidence: <b>' + conf + '</b>. A weak analyst can land on a plausible wrong answer, and it looks the same.' : '') + '</span>' +
        (d.done ? '' : '<span class="acts">' + (owner ? '<button class="btn small" data-act="diagAssign" data-id="' + d.id + '" data-pid="">Take it back</button>' : '<button class="btn small primary" data-act="book" data-t="diag" data-id="' + d.id + '">Dig in myself' + (planned ? ' (' + planned + ' booked)' : '') + '</button>') + '<button class="btn small" data-act="diagAsk" data-id="' + d.id + '">Assign to…</button></span>') + '</div></div>';
    }).join('');
  }
  U.problemsHtml = problemsHtml;
  U.ACT.diagAsk = function (d) { UI.dlg = { type: 'diagAsk', id: d.id }; render(); };
  U.ACT.diagAssign = function (d) { var r = E.assignDiag(U.state, d.id, d.pid || null); if (r.err) toast(r.err); UI.dlg = null; save(); render(); };
  U.dialogs.diagAsk = function (S, d) {
    var dg = S.diag.filter(function (x) { return x.id === d.id; })[0]; if (!dg) return '';
    var list = E.people(S).filter(function (p) { return E.working(p) && p.status === 'active'; }).sort(function (a, b) { return E.diagAcc(S, b) - E.diagAcc(S, a); }).slice(0, 10);
    function word(a) { return a >= .8 ? 'Likely to get it right' : a >= .62 ? 'Fair chance' : 'Could easily get it wrong'; }
    var me = E.diagAcc(S, S.people.ceo);
    return dlg('Who finds out ' + E.diagTitle(dg) + '?', 'It adds about 6 hours a week to their load until it is done', '<p class="small muted">How right the answer is depends on Analytical Thinking and Problem Solving. You: <b>' + word(me) + '</b>. The names below are your ten strongest by what you know of their skills.</p><div class="rows">' +
      list.map(function (p) { var a = E.diagAcc(S, p); return '<button class="row" data-act="diagAssign" data-id="' + dg.id + '" data-pid="' + p.id + '">' + avatar(p) + '<span class="row-m"><b>' + esc(p.name) + '</b><small>' + esc(E.posOf(S, p).title) + ' · Analytical ' + E.sk(p, 'ana') + ' · Problem Solving ' + E.sk(p, 'prb') + '</small></span><span class="row-r"><span class="pill ' + (a >= .8 ? 'good' : a >= .62 ? 'mixed' : 'bad') + '">' + word(a) + '</span>' + loadTagP(S, p) + '</span></button>'; }).join('') + '</div>',
      '<button class="btn" data-act="closeDlg">Cancel</button>', true);
  };
  /* v0.5.1: what you can see of the team's week decides how safe an answer is; "Verify first" brings the real numbers */
  function headcountCard(S, x) {
    var m = S.people[x.pid], T = D.POS[x.tpl], mq = S.pos[x.seat]; if (!m || !T || !mq) return '';
    var due = x.due <= S.week, team = E.reportsOf(S, mq.id).map(function (id) { return E.holder(S, id); }).filter(function (p) { return p && E.working(p); });
    var seen = team.filter(function (p) { var lv = E.loadView(S, p); return lv && lv.age <= 4; }), hot = seen.filter(function (p) { return E.loadView(S, p).L > 1.15; }).length, heavy = seen.filter(function (p) { return E.loadView(S, p).L > 1.02; }).length;
    var know = x.verified || x.verify ? '' : ' · ' + (seen.length ? 'you last saw ' + heavy + ' of ' + seen.length + ' with a heavy week' + (hot ? ', ' + hot + ' overloaded' : '') + (seen.length < team.length ? ', ' + (team.length - seen.length) + ' not seen' : '') : 'you have not seen this team\'s workload');
    var rec = x.verified ? '<span class="pill ' + (x.real ? 'bad' : 'good') + '" data-ic="gauge">Team at ' + pc(x.load) + ' · ' + x.heavy + ' of ' + x.n + ' heavy, ' + x.hot + ' overloaded</span>' : x.verify ? '<span class="pill mixed" data-ic="clock">Numbers due week ' + (x.verify + 1) + '</span>' : '';
    return '<div class="bl-card dec' + (due ? ' due' : '') + '" data-tip="A seat added when the team is stretched takes work off them. Added when they are not, other teams ask why it was not them."><h4>' + ico(IC.userplus, 15) + ' ' + rich(E.backlogTitle(S, x)) + '</h4><p>About ' + full(T.salary * S.idx.pay) + ' a month once hired' + know + '</p>' +
      '<div class="bl-act"><span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? 'Answer this week' : 'Answer by week ' + x.due) + '</span>' + rec + '<button class="btn small" data-act="seePerson" data-id="' + m.id + '">See ' + esc(m.name.split(' ')[0]) + '</button>' +
      (x.verify || x.verified ? '' : '<button class="btn small primary" data-act="decide" data-id="' + x.id + '" data-v="2" data-ic="search" data-tip="The manager comes back in two weeks with the team\'s real workload. No trust lost.">Verify first</button>') +
      '<button class="btn small" data-act="decide" data-id="' + x.id + '" data-v="0">Decline</button><button class="btn small' + (x.verified ? ' primary' : '') + '" data-act="decide" data-id="' + x.id + '" data-v="1">Approve</button></div></div>';
  }
  function decisionsHtml(S) {
    return S.backlog.filter(function (x) { return x.kind === 'support'; }).map(function (x) {
      if (x.what === 'headcount') return headcountCard(S, x);
      if (x.what === 'case') return U.caseCard ? U.caseCard(S, x) : '';
      if (x.what === 'train') return U.trainCard ? U.trainCard(S, x) : '';
      if (x.what === 'contract') return U.contractCard ? U.contractCard(S, x) : '';
      var m = S.people[x.pid], n = S.people[x.pid2]; if (!m || !n) return '';
      var cost = x.what === 'recog' ? full(5000) + ' once' : x.what === 'raise' ? full(n.salary * .05) + ' a month' : full(n.salary * .08) + ' a month', due = x.due <= S.week;
      var rec = x.verified ? '<span class="pill good" data-ic="thumb">Record: ' + pc(x.rate == null ? 1 : x.rate) + ' landed</span>' : x.verify ? '<span class="pill mixed" data-ic="clock">Record due week ' + (x.verify + 1) + '</span>' : '';
      return '<div class="bl-card dec' + (due ? ' due' : '') + '" data-tip="Managers do not always put forward their best performer: some back whoever they are closest to."><h4>' + ico(IC.thumb, 15) + ' ' + rich(E.backlogTitle(S, x)) + '</h4><p>' + cost + (x.verified || x.verify ? '' : ' · ' + (n.lastRate == null ? 'no task record yet' : pc(n.lastRate) + ' of tasks landed last week')) + '</p>' +
        '<div class="bl-act"><span class="pill ' + (due ? 'bad' : 'mixed') + '">' + (due ? 'Answer this week' : 'Answer by week ' + x.due) + '</span>' + rec + '<button class="btn small" data-act="seePerson" data-id="' + n.id + '">See ' + esc(n.name.split(' ')[0]) + '</button>' + (x.verify || x.verified ? '' : '<button class="btn small" data-act="decide" data-id="' + x.id + '" data-v="2" data-ic="search" data-tip="The manager comes back in two weeks with the record. No trust lost.">Verify first</button>') +
        '<button class="btn small" data-act="decide" data-id="' + x.id + '" data-v="0">Decline</button><button class="btn small primary" data-act="decide" data-id="' + x.id + '" data-v="1">Approve</button></div></div>';
    }).join('');
  }
  U.decisionsHtml = decisionsHtml;
  U.ACT.decide = function (d) { var r = E.decide(U.state, d.id, d.v === '2' ? 2 : d.v === '1'); if (r.err) toast(r.err); else toast(r.msg ? r.msg : d.v === '2' ? 'Asked for the record. Back in two weeks.' : d.v === '1' ? (r.earned === false ? 'Approved. The team has its doubts.' : 'Approved.') : 'Declined.'); save(); render(); };
  U.ACT.seePerson = function (d) { var sp = U.state.people[d.id]; go('org'); UI.orgView = 'chart'; UI.sel = sp ? sp.pos : null; UI.drawer = true; UI.fitted = false; UI.dlg = null; UI.bell = false; render(); };
  U.ACT.focus = function (d) { E.toggleFocus(U.state, d.k); save(); render(); };

  /* ---------- Dashboard: key figures first, then grouped. Tiles marked with a target can be your focus. ---------- */
  U.views.dashboard = function (S) {
    var sum = E.summary(S), H = S.history, al = E.alerts(S), last = H[H.length - 1], rp = S.report, ppl = E.people(S);
    function col(k) { return H.map(function (x) { return x[k]; }); }
    function trend(series, good) {
      if (!series || series.length < 5) return '';
      var d = series[series.length - 1] - series[series.length - 5]; if (Math.abs(d) < 1e-9) return '';
      return '<span class="trend ' + ((d > 0) === (good !== false) ? 'up' : 'down') + '">' + (d > 0 ? '▲' : '▼') + '</span>';
    }
    function foc(k) { return k ? ' data-act="focus" data-k="' + k + '" data-tip="' + (S.focus.indexOf(k) >= 0 ? 'Your focus this week. Click to drop it.' : 'Click to make this a focus for the week (two at most)') + '"' : ''; }
    function fcls(k) { return k ? ' foc' + (S.focus.indexOf(k) >= 0 ? ' on' : '') : ''; }
    function pinI(k) { return k ? '<i class="pin">' + ico(IC.target, 13) + '</i>' : ''; }
    function kpi(label, val, sub, state, k) { return '<div class="kpi ' + state + fcls(k) + '"' + foc(k) + '>' + pinI(k) + '<span>' + label + '</span><b>' + val + '</b><small>' + sub + '</small></div>'; }
    function stat(label, val, sub, series, good, extra, k) {
      return '<div class="stat' + fcls(k) + '"' + foc(k) + '>' + pinI(k) + '<div class="stat-k"><span>' + label + (extra || '') + '</span>' + trend(series, good) + '</div><div class="stat-v">' + val + '</div>' + (sub ? '<small>' + sub + '</small>' : '') + (series ? spark(series.slice(-26)) : '') + '</div>';
    }
    function group(cls, icon, title, hint, inner) { return '<section class="grp-card ' + cls + '"><header><span class="gi">' + ico(icon, 16) + '</span><h3>' + title + '</h3><small>' + hint + '</small></header><div class="grp-tiles">' + inner + '</div></section>'; }
    var okRate = last ? last.ok / Math.max(1, last.ok + last.fail) : null;
    var running = sum.payroll + sum.benefits + sum.rent + sum.upkeep + E.overhead(S);
    var cashState = S.cash < 0 || (sum.runway != null && sum.runway < 10) ? 'bad' : (sum.runway != null && sum.runway < 20) ? 'warn' : 'good';
    var known = ppl.filter(function (p) { return E.loadKnown(S, p); }), over = known.filter(function (p) { return E.loadView(S, p).L > 1.1; }), openT = 0;
    S.order.forEach(function (id) { var q = S.pos[id]; if (id !== 'ceo' && !q.holder) q.tasks.forEach(function (t) { if (!E.doerOf(S, q, t)) openT++; }); });
    var hero = '<div class="hero">' + objectiveHtml(S) + '<div class="hero-kpis">' +
      kpi('Cash', baht(S.cash), sum.runway != null ? 'runs out in about ' + Math.max(0, Math.round(sum.runway)) + ' weeks' : 'credit line ' + baht(E.credit(S)), cashState, 'cash') +
      kpi(sum.profit4 >= 0 ? 'Profit, last 4 weeks' : 'Loss, last 4 weeks', baht(Math.abs(sum.profit4)), sum.weeks ? 'revenue ' + baht(sum.rev4) : 'no weeks run yet', !sum.weeks ? '' : sum.profit4 >= 0 ? 'good' : 'bad', 'revenue') +
      kpi('Morale', Math.round(sum.morale), sum.head + ' people, stress ' + Math.round(sum.stress), moodCls(sum.morale), 'morale') +
      kpi('Tasks landed', okRate == null ? '-' : pc(okRate), last ? last.ok + ' of ' + (last.ok + last.fail) + ' last week' : 'no weeks run yet', okRate == null ? '' : okRate >= .93 ? 'good' : okRate >= .85 ? 'warn' : 'bad', 'productivity') + '</div></div>';
    var fbar = '<div class="focus-bar"><div class="focus-h">' + ico(IC.target, 16) + '<b>Focus this week</b><span class="small muted">Pick up to two tiles. Every conversation comes back with something on them.</span></div>' +
      (S.focus.length ? '<div class="focus-items">' + S.focus.map(function (k) {
        var ins = S.insights.filter(function (i) { return i.key === k; }).slice(-3).reverse();
        return '<div class="focus-item"><div class="focus-k"><b>' + D.FOCUS_NAME[k] + '</b><button class="link-btn" data-act="focus" data-k="' + k + '">drop</button></div>' + (ins.length ? ins.map(function (i) { return '<p><span class="when">W' + i.w + '</span> ' + esc(i.x) + ' <span class="muted small">(' + esc(i.via) + ')</span></p>'; }).join('') : '<p class="muted">Nothing yet. Book a conversation.</p>') + '</div>';
      }).join('') + '</div>' : '') + '</div>';
    var money = group('money', IC.money, 'Money', '',
      stat('Revenue, last 4 weeks', baht(sum.rev4), '', col('rev'), true, '', 'revenue') +
      stat('Costs, last 4 weeks', baht(sum.cost4), '', col('cost'), false, '', 'costs') +
      stat('New deals a week', last ? baht(last.sales) : '-', 'signed last week', col('sales'), true, '', 'sales') +
      stat('Signed work waiting', baht(S.backlogTHB), 'sold, not yet delivered', col('backlog')) +
      stat('Pay and benefits a month', baht(sum.payroll + sum.benefits), 'pay ' + baht(sum.payroll) + ' · benefits ' + baht(sum.benefits), null) +
      stat('Rent, systems, other', baht(sum.rent + sum.upkeep + E.overhead(S)), 'all running costs ' + baht(running) + ' a month', null));
    var pplG = group('people', IC.people, 'People', '',
      stat('People', sum.head, 'left ' + S.left + ' · hired ' + S.hired + ' · desks ' + E.headAt(S, 'hq') + ' of ' + E.officeCap(S, 'hq'), col('head')) +
      stat('Workload', over.length + ' overloaded', known.length + ' seen · ' + (ppl.length - known.length) + ' not seen', null, false, '', 'workload') +
      stat('Vacancies', sum.vacancies, sum.vacancies ? openT + ' task' + (openT === 1 ? '' : 's') + ' with nobody on them' : 'every seat is filled', null, false, '', 'vacancies') +
      stat('Stress', Math.round(sum.stress), '', col('stress'), false) +
      stat('Cohesion', Math.round(sum.coh), 'how well teams get on', H.map(function (x) { return x.coh * 100; }), true, infoBtn('cohesion', 'What cohesion means'), 'cohesion') +
      stat('Alignment', Math.round(sum.align), 'pulling your way', col('align'), true, infoBtn('cohesion', 'What alignment means'), 'alignment'));
    var ops = group('ops', IC.ops, 'Operations and market', '',
      stat('Delivery capacity', last ? baht(last.cap) : '-', 'a week', col('cap'), true, '', 'delivery') +
      stat('Client satisfaction', Math.round(S.meters.sat), '', col('sat'), true, '', 'clients') +
      stat('Compliance risk', Math.round(S.meters.compliance), S.meters.compliance > 60 ? 'inspections will go badly' : '', null, false, '', 'compliance') +
      stat('Uncertainty', Math.round(S.meters.uncertainty), 'feeds gossip and stress', col('unc'), false) +
      stat('Demand', pc(E.demandNow(S)), 'outside your control', col('demand')) +
      stat('Market pay', pc(S.idx.pay), 'your pay falls behind', null));
    var probs = problemsHtml(S), decs = decisionsHtml(S);
    var alerts = al.length ? al.map(function (a) { return '<div class="alert-row ' + a.sev + '"><i></i><span>' + esc(a.text) + '</span><button class="link-btn" data-act="tab" data-tab="' + a.go + '">Go</button></div>'; }).join('') : '<div class="empty">Nothing needs you.</div>';
    var depts = units().map(function (d) {
      var hp = E.headPos(S, d), hd = hp ? E.holder(S, hp.id) : null, mem = E.deptMembers(S, d), mo = 0; mem.forEach(function (p) { mo += p.morale; });
      var rr = rp ? rp.deptRate.filter(function (x) { return x.dept === d; })[0] : null, rate = rr ? rr.rate : null, coh = E.deptCoh(S, d) * 100, alg = S.depts[d].align, u = unit(d);
      var kn = mem.filter(function (p) { return E.loadKnown(S, p); }), ov = kn.filter(function (p) { return E.loadView(S, p).L > 1.1; }).length;
      return '<tr><td><span class="grp-dot" style="display:inline-block;background:' + u.color + '"></span> ' + esc(u.en) + ' <span class="th">' + esc(u.th) + '</span></td><td>' + (hd ? esc(hd.name) : '<span class="vacant-tag">Vacant</span>') + '</td><td class="num">' + mem.length + '</td>' +
        '<td>' + meter(mem.length ? mo / mem.length : 0, moodCls(mem.length ? mo / mem.length : 0)) + '</td><td>' + meter(coh, coh >= 55 ? 'good' : coh >= 40 ? 'warn' : 'bad') + '</td><td>' + meter(alg, alg >= 55 ? 'good' : alg >= 40 ? 'warn' : 'bad') + '</td><td class="num">×' + E.teamMult(S, d, 'reciprocal').toFixed(2) + '</td>' +
        '<td class="num">' + (kn.length ? ov + ' of ' + kn.length + ' seen' : 'not seen') + '</td><td class="num">' + (rate == null ? '-' : pc(rate)) + '</td></tr>';
    }).join('');
    var own = D.CEO_TASKS.map(function (ct) { var v = S.meters[ct.meter], fx = (S.ownFx || {})[ct.id]; return '<div class="own-row"><span data-tip="' + esc(ct.why) + '">' + esc(ct.name) + '<br><span class="small ' + (fx > 0 ? 'good-t' : fx < 0 ? 'bad-t' : 'muted') + '">' + (fx ? 'This week: ' + esc(ct.fx.replace(/±/g, fx > 0 ? '+' : '-').replace(' next week', '')) : 'No effect yet') + '</span></span><span class="mono small">' + Math.round(v) + '</span>' + meter(v, v >= 55 ? 'good' : v >= 40 ? 'warn' : 'bad', true) + '<span></span></div>'; }).join('');
    return '<div class="page" data-scroll="dash"><h1>Dashboard</h1>' +
      hero + fbar + (probs ? '<div class="card probs"><h3>Problems to work out</h3>' + probs + '</div>' : '') +
      '<div class="grp-row">' + money + pplG + ops + '</div>' +
      '<div class="card" style="margin-top:var(--gapx)"><h3>How the work flowed last week</h3>' + flowHtml(S, rp) + '</div>' +
      '<div class="grid g2" style="margin-top:var(--gapx)"><div class="card"><h3>Needs your attention <span>' + al.length + '</span></h3>' + alerts + (U.payCard ? U.payCard(S) : '') + (decs ? '<h3 style="margin-top:12px">Asking for your backing</h3>' + decs : '') + '</div>' +
      '<div class="card"><h3>Your own work</h3>' + own + '</div></div>' +
      '<div class="card" style="margin-top:var(--gapx)"><h3>Teams ' + infoBtn('cohesion', 'What cohesion and alignment mean') + '</h3><div class="tbl-scroll"><table class="tbl"><thead><tr><th>Team</th><th>Head</th><th class="num">People</th><th>Morale</th><th>Cohesion</th><th>Alignment</th><th class="num">Teamwork</th><th class="num">Overloaded</th><th class="num">Tasks landed</th></tr></thead><tbody>' + depts + '</tbody></table></div></div>' +
      '<div class="card" style="margin-top:var(--gapx)"><h3>Activity log <button class="link-btn" data-act="logAll">See all</button></h3><ul class="feed">' + S.feed.slice(-12).reverse().map(feedLi).join('') + '</ul></div></div>';
  };
  U.ACT.logAll = function () { go('results'); UI.resTab = 'log'; render(); };

  /* ---------- icons on every control, and a label on hover ---------- */
  var WORDS = [
    [/^(cancel|close|not now|keep|keep playing|keep it)$/, 'x'], [/^(decline|nobody goes|pass|cut it)$/, 'ban'], [/back$/, 'back'], [/^(next|skip|continue)/, 'next'],
    [/^(confirm|done|got it|approve|book it|open the|choose my|put on|change who|start)/, 'check'], [/^\+ ?book|^book /, 'calplus'], [/add position|^\+ block|^\+ prepare/, 'plus'],
    [/clear week|close position/, 'trash'], [/standing week/, 'save'], [/interview/, 'mic'], [/^hire/, 'userplus'], [/^raise/, 'promo'], [/^release/, 'door'], [/^benefits/, 'heart'],
    [/^move|change manager/, 'move'], [/candidate/, 'people'], [/^install/, 'download'], [/^learn/, 'book'], [/roll out/, 'rocket'], [/visit|branch office/, 'pin'], [/^copy/, 'copy'],
    [/chart$/, 'org'], [/^go myself/, 'user'], [/^send/, 'send'], [/bring/, 'people'], [/new game/, 'refresh'], [/look around|^see /, 'eye'], [/^dig in/, 'search'], [/^assign|take it back/, 'userplus'],
    [/^why/, 'info'], [/^plan week/, 'cal'], [/^reject/, 'ban'], [/request more|more candidates/, 'userplus'], [/^check line/, 'search'], [/^edit/, 'pen'], [/^remove|^stop/, 'trash'], [/^review$/, 'stamp'], [/^give back/, 'back'], [/^show all/, 'eye'], [/^hide all/, 'ban'], [/polic/, 'doc'], [/^free this/, 'trash'], [/^pause/, 'clock'], [/open company hub/, 'building'], [/^see results/, 'chart'], [/^auto-run/, 'refresh']
  ];
  var PILLS = [[/load$/, 'gauge'], [/resigned/, 'door'], [/sick/, 'plus'], [/^new in/, 'spark'], [/unknown|not interviewed|not yet/, 'help'], [/ pay$|counts as pay/, 'money'], [/^(due|answer)/, 'clock'],
    [/on your calendar|booked/, 'cal'], [/installed|embedded|rolled out|interviewed|free then|achieved|diagnosed|on target/, 'check'], [/busy then/, 'clock'], [/can teach|course only|learned/, 'book'], [/vs market/, 'money'], [/open since/, 'search'], [/of the way/, 'target']];
  function findIcon(list, text) { for (var i = 0; i < list.length; i++) if (list[i][0].test(text)) return list[i][1]; return null; }
  function decorate(root) {
    if (!root) return;
    root.querySelectorAll('[title]').forEach(function (el) { if (!el.getAttribute('data-tip')) el.setAttribute('data-tip', el.getAttribute('title')); el.removeAttribute('title'); });
    root.querySelectorAll('.btn, .seg button, .tabs-line button, .pill, .pick, [data-ic]').forEach(function (el) {
      if (el.querySelector('svg')) return;
      var text = (el.textContent || '').replace(/\s+/g, ' ').trim(), low = text.toLowerCase().replace(/[…▶]/g, '').trim(), pill = el.classList.contains('pill');
      var key = el.getAttribute('data-ic') || findIcon(pill ? PILLS : WORDS, low);
      if (!key || !IC[key]) return;
      var kids = el.children.length;
      if (!kids) { text = text.replace(/^[+‹×]\s*/, ''); el.innerHTML = ico(IC[key], pill ? 11 : 15) + '<span class="lb">' + el.innerHTML.replace(/^\s*[+‹×]\s*/, '') + '</span>'; }
      else el.insertAdjacentHTML('afterbegin', ico(IC[key], pill ? 11 : 15));
      el.classList.add('has-ic');
      if (!el.getAttribute('data-tip') && !pill) el.setAttribute('data-tip', text.replace(/[▶]/g, '').trim());
    });
  }
  var tipEl = null, canHover = !window.matchMedia || window.matchMedia('(hover: hover)').matches;
  function hideTip() { if (tipEl) tipEl.style.display = 'none'; }
  function showTip(el) {
    var t = el.getAttribute('data-tip'); if (!t) return;
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tip'; document.body.appendChild(tipEl); }
    tipEl.textContent = t; tipEl.style.display = 'block';
    var r = el.getBoundingClientRect(), w = tipEl.offsetWidth, hh = tipEl.offsetHeight, x = Math.max(6, Math.min(window.innerWidth - w - 6, r.left + r.width / 2 - w / 2)), y = r.bottom + 8;
    if (el.closest('.zoom')) { x = Math.max(6, r.left - w - 8); y = r.top + r.height / 2 - hh / 2; }
    else if (y + hh > window.innerHeight - 6) y = r.top - hh - 8;
    tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
  }
  if (canHover) {
    document.addEventListener('mouseover', function (e) { var el = e.target.closest ? e.target.closest('[data-tip]') : null; if (el) showTip(el); else hideTip(); });
    document.addEventListener('mousedown', hideTip); document.addEventListener('scroll', hideTip, true); document.addEventListener('dragstart', hideTip);
  }

  /* ---------- wiring ---------- */
  document.addEventListener('click', function (e) {
    var tt = e.target.closest ? e.target.closest('.tap-tip') : null; if (tt) { showTip(tt); e.stopPropagation(); return; } if (!canHover) hideTip();
    var el = e.target.closest ? e.target.closest('[data-act]') : null; if (!el || el.disabled) return;
    var f = U.ACT[el.getAttribute('data-act')]; if (f) f(el.dataset, el, e);
  });
  document.addEventListener('change', function (e) {
    var el = e.target.closest ? e.target.closest('[data-chg]') : null; if (!el) return;
    var f = U.CHG[el.getAttribute('data-chg')]; if (f) f(el.value, el.dataset, el);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && UI.place) { UI.place = null; render(); } });
  U.start = function () {
    var saved = load(), prefs = loadPrefs(), hash = (location.hash || '').replace('#', '');
    if (TABS.some(function (t) { return t.id === hash; })) UI.tab = hash;
    UI.navMin = true;
    U.state = saved || E.newGame();
    if (!saved || !U.state.lenSet) UI.dlg = { type: 'setup' };
    else if (!U.state.objective) UI.dlg = { type: 'objective' };
    render();
  };
  window.addEventListener('hashchange', function () { var hash = (location.hash || '').replace('#', ''); if (TABS.some(function (t) { return t.id === hash; }) && UI.tab !== hash) { UI.tab = hash; render(); } });
})();
