"""v0.6 note 7: a line-by-line check you booked counts as your approval at the end of that week."""
from patchlib import rep, after, before, region, done

before('engine-v6.js', "  /*V6-RULES*/", r"""  /* ---------- Note 7: you checked the pay run yourself, so it is approved at the end of that week ---------- */
  E.payAuto = function (S) {
    var pr = S.payrun; if (!pr || pr.approved || !pr.checked) return false;
    var r = E.payApprove(S); if (!r.ok) return false;
    pr.auto = true;
    var last = S.feed[S.feed.length - 1];
    if (last && /^You approved payroll/.test(last.x)) last.x = 'Payroll for month ' + pr.month + ' is approved on your line-by-line check' + (r.fixed ? ': Finance fixes ' + r.fixed + ' gap' + (r.fixed === 1 ? '' : 's') + ' first.' : '.');
    return true;
  };
  var endWeek7 = E.endWeek;
  E.endWeek = function (S) { E.payAuto(S); return endWeek7(S); };

""", tag='n7 rules')

rep('ui-v5.js', """    var foot = pr.approved ? '<span class="pill good">Approved</span><span class="top-gap"></span><button class="btn primary" data-act="closeDlg">Close</button>'
      : '<button class="btn" data-act="payCheck\"""", """    var foot = pr.approved ? '<span class="pill good">' + (pr.auto ? 'Approved on your check' : 'Approved') + '</span><span class="top-gap"></span><button class="btn primary" data-act="closeDlg">Close</button>'
      : pr.checked ? '<span class="pill good pay-auto" data-ic="check">Approved at the end of this week</span><span class="top-gap"></span><button class="btn" data-act="payApprove" data-tip="No need to: your check counts as the approval when the week closes.">Approve now</button><button class="btn primary" data-act="closeDlg">Close</button>'
      : '<button class="btn" data-act="payCheck\"""", tag='payroll foot')
rep('ui-v5.js', """data-tip="One block of your time. It finds whatever Finance missed.">Check it myself</button>""", """data-tip="One block of your time. It finds whatever Finance missed, and it counts as your approval when the week closes.">Check it myself</button>""", tag='check tip')
rep('ui-v5.js', """    return '<div class="alert-row bad">' + ico(IC.stamp, 15) + '<span>Payroll for month ' + pr.month + ' is due this week.</span><button class="btn tiny primary" data-act="payOpen">Review</button></div>';""",
    """    if (pr.checked) return '<div class="alert-row">' + ico(IC.stamp, 15) + '<span>Payroll for month ' + pr.month + ': you checked it. Approved when this week closes.</span><button class="btn tiny" data-act="payOpen">Open</button></div>';
    return '<div class="alert-row bad">' + ico(IC.stamp, 15) + '<span>Payroll for month ' + pr.month + ' is due this week.</span><button class="btn tiny primary" data-act="payOpen">Review</button></div>';""", tag='pay card')
done()
