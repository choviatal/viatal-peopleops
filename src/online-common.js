/* People Ops v0.11 online: shared by the tester game and the admin page. */
(function () {
  'use strict';
  var E = window.PO, U = window.PO_UI, h = U.h, esc = h.esc;
  var MODE_EN = { q: '12 weeks', y: '1 year', a: 'Assessment' };
  function modeEn(m, min) { return m === 'a' ? 'Assessment, ' + (min || 20) + ' minutes' : MODE_EN[m] || '12 weeks'; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function whenEn(ts) {
    if (!ts) return '';
    ts = typeof ts === 'number' ? ts : new Date(ts).getTime();
    var d = new Date(ts), n = new Date(), day0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(), hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    if (Date.now() - ts < 60000) return 'Just now';
    if (ts >= day0) return 'Today ' + hm;
    if (ts >= day0 - 864e5) return 'Yesterday ' + hm;
    if (ts >= day0 - 6 * 864e5) return Math.ceil((day0 - ts) / 864e5) + ' days ago';
    return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + d.getFullYear();
  }
  function durEn(ms) { var m = Math.round((ms || 0) / 60000); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; }
  function safeName(s) { var o; try { o = String(s || '').replace(new RegExp('[^\\p{L}\\p{N}]+', 'gu'), '-'); } catch (e) { o = String(s || '').replace(/[^A-Za-z0-9]+/g, '-'); } return o.replace(/^-+|-+$/g, '').slice(0, 40) || 'tester'; }
  /* what the admin list shows for a run, computed the same way on every save */
  function summary(S) {
    var r9 = null; try { r9 = E.report9 ? E.report9(S) : null; } catch (e) { r9 = null; }
    var pl = (r9 && r9.play) || {}, sm = E.summary(S), o = E.objective ? E.objective(S) : null, ms = 0, k;
    for (k in (S.rt8 || {})) ms += S.rt8[k] || 0;
    var auto = ((E.r9(S).wk) || []).filter(function (x) { return x.auto; }).length, st = S.start11 || {}, A = S.assess;
    return { week: Math.min(80, Math.max(0, Math.round(A && A.end ? A.end.week : S.week))), weeks: E.lenOf(S), over: !!(S.over || (A && A.end)), end: S.over ? String(S.over.why || '').slice(0, 20) : A && A.end ? 'clock' : '',
      realMs: Math.round(ms), auto: auto, pplActs: Math.round(pl.pplActs || 0), obj: o ? Math.max(0, Math.round(o.pct * 100)) : 0,
      cash: Math.round(S.cash), cash0: Math.round(st.cash != null ? st.cash : S.cash), coh: Math.round(sm.coh), coh0: Math.round(st.coh != null ? st.coh : sm.coh) };
  }
  U.online11 = { modeEn: modeEn, whenEn: whenEn, durEn: durEn, safeName: safeName, summary: summary };
  /* the report names which run it is: the same line for the tester and for the admin */
  var card11 = U.reportCard10;
  U.reportCard10 = function (S) {
    var out = card11.apply(this, arguments), r = S && S.run11;
    if (!r) return out;
    var line = '<div class="note run11">' + h.ico(U.IC.recurring || U.IC.repeat, 14) + ' Run ' + r.n + ' for this tester. ' + (r.before ? r.before + ' run' + (r.before === 1 ? '' : 's') + ' played before.' : 'No runs played before.') + '</div>';
    return line + out;
  };
  U.reportCard8 = U.reportCard10;
  void esc;
})();
