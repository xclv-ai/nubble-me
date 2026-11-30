# SPDX-License-Identifier: AGPL-3.0-only
"""Link and date audit of the recorded pokpok.ai example run (client/src/pages/founders-data.ts).

Usage:
  python3 -I scripts/audit_example_links.py <founders-data.ts> <firecrawl_recheck.json> <out.json>

What it does, for every linked item and every rival source page:
  1. Fetches the link with a plain HTTP client and records status, final address and a page hash.
  2. A 403 reply ("forbidden") is treated as a likely bot block, not a dead page (Rao et al. 2026).
     For those links the status and date come from <firecrawl_recheck.json>, which holds the
     Firecrawl scrape results captured on the audit day (Firecrawl needs an account key, so the
     recheck is stored as data rather than called from here).
  3. Reads a publication date, and records where it came from:
       page-meta   : article:published_time / datePublished / <time datetime> in the fetched page
       x-post-id   : the date encoded in an X (Twitter) post number (its top bits are a timestamp)
       firecrawl   : the metadata date in the Firecrawl recheck
  4. Flags links whose 200 reply proves little: X pages (often a script-only shell even for removed
     posts) and changelog anchors (#...), for which it checks that the anchor id or date text exists.
  5. For each rival, checks that its name appears on its source page, case-sensitive, with a
     stricter pattern for names that are ordinary words ("Profound").
"""
import re, json, sys, hashlib, urllib.request, ssl, html, time, datetime

src = open(sys.argv[1]).read()
recheck = json.load(open(sys.argv[2]))['results']
ctx = ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt')
consts = dict(re.findall(r'const (\w+_URL) =\s*"([^"]+)"', src))
MONTHS = {m: i + 1 for i, m in enumerate(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])}


def block(name):
    m = re.search(r'export const %s[^=]*=\s*\[(.*?)\n\];' % name, src, re.S)
    return m.group(1) if m else ''


items = []
for name in ['RUN', 'RUN_MORE']:
    for ob in re.findall(r'\{(.*?)\}', block(name), re.S):
        g = lambda k: (re.search(k + r': "([^"]+)"', ob) or [None, None])[1]
        u = g('url')
        if not u:
            ref = re.search(r'url: ([\w\[\]\.]+)', ob).group(1)
            if ref in consts:
                u = consts[ref]
            else:
                idx = int(re.search(r'\[(\d)\]', ref).group(1))
                bu = re.findall(r'url: (?:"([^"]+)"|(\w+_URL))', block('BRIEF'))
                b = bu[idx]
                u = b[0] or consts.get(b[1])
        items.append({'set': name, 'date': g('date'), 'title': g('title'), 'url': u, 'kept': g('kept')})
comps = [{'set': 'competitor', 'name': n, 'foundAt': f, 'url': u}
         for n, f, u in re.findall(r'\{ name: "([^"]+)", foundAt: "([^"]+)", url: "([^"]+)" \}', src)]


def fetch(u):
    req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (research link check)'})
    try:
        with urllib.request.urlopen(req, timeout=30, context=ctx) as r:
            return r.status, r.geturl(), r.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        return e.code, u, ''
    except Exception as e:
        return None, u, str(e)[:120]


def recorded_iso(d):  # "16 Sep" -> 2026-09-16 (the run covers Sep-Oct 2026)
    day, mon = d.split()
    return '2026-%02d-%02d' % (MONTHS[mon[:3]], int(day))


def meta_date(body):
    for pat in [r'article:published_time"\s+content="(\d{4}-\d\d-\d\d)',
                r'content="(\d{4}-\d\d-\d\d)[^"]*"\s+property="article:published_time',
                r'"datePublished"\s*:\s*"(\d{4}-\d\d-\d\d)',
                r'<time[^>]+datetime="(\d{4}-\d\d-\d\d)']:
        m = re.search(pat, body)
        if m:
            return m.group(1)
    return None


def x_post_date(u):
    m = re.search(r'x\.com/\w+/status/(\d+)', u)
    if not m:
        return None
    ms = (int(m.group(1)) >> 22) + 1288834974657
    return datetime.datetime.fromtimestamp(ms / 1000, datetime.timezone.utc).strftime('%Y-%m-%d')


def name_pattern(name):
    base = name.split(' (')[0]
    if base == 'Profound':  # an ordinary English word: require the brand next to AI or its domain
        return r'tryprofound\.com|Profound(?= AI| \(| is| helps|\s*[-:|])'
    first = re.sub(r'\.AI$|\.ai$| AI$', '', base).split()[0]
    return r'\b' + re.escape(first) + r'(\.ai|\.AI|AI)?\b'


cache = {}
for it in items + comps:
    if it['url'] not in cache:
        cache[it['url']] = fetch(it['url'])
        time.sleep(0.5)
    st, fin, body = cache[it['url']]
    it['status'] = st
    it['final_url'] = fin
    it['sha256'] = hashlib.sha256(body.encode()).hexdigest() if body and st == 200 else None
    rc = recheck.get(it['url'])
    if st == 403 and rc:
        it['recheck'] = rc
    it['resolves'] = st == 200 or (st == 403 and rc is not None and rc.get('status') == 200)
    if it['set'] == 'competitor':
        text = html.unescape(re.sub(r'<[^>]+>', ' ', body))
        it['name_pattern'] = name_pattern(it['name'])
        it['name_on_page'] = bool(re.search(it['name_pattern'], text))
        continue
    it['recorded_iso'] = recorded_iso(it['date'])
    caveats = []
    if 'x.com/' in it['url']:
        caveats.append('x-page: a 200 reply does not prove the post is still up')
        it['page_date'], it['date_source'] = x_post_date(it['url']), 'x-post-id'
    elif st == 403 and rc:
        it['page_date'], it['date_source'] = rc.get('published_date_in_metadata'), 'firecrawl'
    else:
        it['page_date'] = meta_date(body)
        it['date_source'] = 'page-meta' if it['page_date'] else None
    if '#' in it['url']:
        anchor = it['url'].split('#', 1)[1]
        mon, day, yr = anchor.split('-')
        found = ('id="%s"' % anchor) in body or re.search(r'%s\w*\.? %d,? %s' % (mon.capitalize(), int(day), yr), body) is not None
        it['anchor_found'] = found
        caveats.append('anchor: the 200 reply is for the whole changelog page')
    it['date_matches'] = (it['page_date'] == it['recorded_iso']) if it['page_date'] else None
    it['caveats'] = caveats

posts = items
summary = {
    'items': len(posts),
    'first_pass': len([p for p in posts if p['set'] == 'RUN']),
    'second_pass': len([p for p in posts if p['set'] == 'RUN_MORE']),
    'resolve': sum(p['resolves'] for p in posts),
    'plain_403': sum(p['status'] == 403 for p in posts),
    'with_date': sum(p['page_date'] is not None for p in posts),
    'date_match': sum(bool(p['date_matches']) for p in posts),
    'date_sources': {s: sum(p.get('date_source') == s for p in posts) for s in ['page-meta', 'x-post-id', 'firecrawl']},
    'x_pages': sum('x.com/' in p['url'] for p in posts),
    'anchors': sum('#' in p['url'] for p in posts),
    'anchors_found': sum(bool(p.get('anchor_found')) for p in posts),
    'rivals': len(comps),
    'rival_pages_distinct': len({c['url'] for c in comps}),
    'rival_pages_resolve': sum(c['resolves'] for c in comps),
    'rival_name_on_page': sum(c['name_on_page'] for c in comps),
}
out = {'checked_utc': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
       'source_revision': 'client/src/pages/founders-data.ts at ef0ef6c',
       'note': 'A 403 from a plain HTTP client is treated as a bot block (Rao et al. 2026) and rechecked with Firecrawl; '
               'see firecrawl_recheck.json. date_source says where each publication date came from.',
       'summary': summary, 'items': items + comps}
json.dump(out, open(sys.argv[3], 'w'), indent=1)
print(json.dumps(summary, indent=1))
