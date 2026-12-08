"""Tiny helper for exact, asserted source patches. Every replacement must match exactly `count` times."""
import io, os, sys

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')
_cache = {}
_fail = []


def _read(f):
    if f not in _cache:
        with io.open(os.path.join(SRC, f), encoding='utf8') as fh:
            _cache[f] = fh.read()
    return _cache[f]


def rep(f, old, new, count=1, tag=''):
    t = _read(f)
    n = t.count(old)
    if n != count:
        _fail.append('%s: expected %d, found %d: %s %r' % (f, count, n, tag, old[:90]))
        return
    _cache[f] = t.replace(old, new)


def after(f, anchor, add, tag=''):
    rep(f, anchor, anchor + add, 1, tag)


def before(f, anchor, add, tag=''):
    rep(f, anchor, add + anchor, 1, tag)


def done():
    if _fail:
        print('PATCH FAILED, nothing written:')
        for x in _fail:
            print('  -', x)
        sys.exit(1)
    for f, t in _cache.items():
        with io.open(os.path.join(SRC, f), 'w', encoding='utf8') as fh:
            fh.write(t)
    print('patched', ', '.join(sorted(_cache)))


def region(f, start, end, new, tag=''):
    """Replace everything from the start anchor (inclusive) up to the end anchor (exclusive)."""
    t = _read(f)
    if t.count(start) != 1 or t.count(end) < 1:
        _fail.append('%s: region anchors not found once: %s (start %d, end %d)' % (f, tag, t.count(start), t.count(end)))
        return
    a = t.index(start)
    b = t.index(end, a + len(start))
    _cache[f] = t[:a] + new + t[b:]
