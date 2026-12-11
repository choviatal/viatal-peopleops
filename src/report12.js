/* People Ops v0.12: the report's columns follow the weeks played, not the length that was picked.
   Up to 12 weeks played, one column is one week, also in a 1-year game. After that, the 4-week columns the 1-year report already has.
   Only the grouping changes (the When cells of the board and the week-by-week row): every count, lens and outcome stays as E.report10 made it. */
(function () {
  'use strict';
  var E = window.PO;
  var report10 = E.report10;
  E.report10 = function (S) {
    var R = report10(S);
    if (!R || !R.year || !R.board || (R.weeks || 0) > 12) return R;
    var T = {}, k; for (k in S) T[k] = S[k]; T.len = 12;          /* a copy that reads as a 12-week game, for the grouping only; the game itself is not touched */
    var W; try { W = report10(T); } catch (e) { return R; }
    if (!W || !W.board || W.board.rows.length !== R.board.rows.length || W.board.tot.items !== R.board.tot.items) return R;
    R.board.rows.forEach(function (r, i) { r.wk = W.board.rows[i].wk; });
    R.wbw = W.wbw; R.year = false; R.cols12 = 'week';
    return R;
  };
})();
