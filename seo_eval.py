#!/usr/bin/env python3
"""Score how La Casa Vella shows up in search and in AI assistants, the same way every time, and keep the score over time.

Two numbers, each from 0 to 100, kept apart because one can move without the other:

  site        what the house controls: every page in the published sitemap is checked (status, canonical, languages,
              title and description length, one h1, structured data), and so are llms.txt against /api/settings,
              the home pages, robots.txt, the language redirect and the IndexNow key.
  visibility  the questions of docs/eval/questions.json, from the latest round in docs/eval/rounds/. The round is
              filled in by the SEO routine, which searches each question (a script can't): 0 the house isn't there,
              1 only a third-party page names it, 2 casavellarural.com is among the results, 3 it is in the top three
              or the answer cites it. A question that checks facts counts 1 at most while the answer gives wrong ones.

Each run adds a row to docs/eval/history.csv (one per day), prints what scores worst, so the routine can choose the next
change from it, and shows where the questions of each change in docs/eval/changes.json stood before it and stand now.

Usage:  python3 seo_eval.py            score, print and record
        python3 seo_eval.py --dry      score and print, record nothing
"""
import csv
import html
import json
import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
EVAL = ROOT / 'docs' / 'eval'
SITE = 'https://casavellarural.com'
HOMES = ['/', '/es/', '/en/']
AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Claude-SearchBot', 'Google-Extended', 'Bingbot']
TITLE_MAX = 65   # Google cuts titles at about 60 characters
DESC_MIN, DESC_MAX = 70, 160   # and descriptions at about 160
UA = 'Mozilla/5.0 (compatible; casavella-seo-eval)'


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def get(path, headers=None, follow=True):
    """(status, body, headers) of a URL of the site; status 0 when it doesn't answer."""
    url = path if path.startswith('http') else SITE + path
    req = urllib.request.Request(url, headers={'User-Agent': UA, **(headers or {})})
    opener = urllib.request.build_opener() if follow else urllib.request.build_opener(NoRedirect)
    try:
        with opener.open(req, timeout=30) as r:
            return r.status, r.read().decode('utf-8', 'replace'), r.headers
    except urllib.error.HTTPError as e:
        return e.code, '', e.headers
    except Exception:
        return 0, '', {}


def attr(tag, name):
    m = re.search(name + r'="([^"]*)"', tag)
    return html.unescape(m.group(1)) if m else ''


def page_checks(url, status, body):
    """{check: problem or ''} for one page of the sitemap."""
    out = {'status': '' if status == 200 else f'answers {status}'}
    if status != 200:
        return out
    head = body.split('</head>')[0]
    title = html.unescape((re.search(r'<title>(.*?)</title>', head, re.S) or [0, ''])[1]).strip()
    desc = attr((re.search(r'<meta name="description"[^>]*>', head) or [''])[0], 'content')
    canonical = attr((re.search(r'<link rel="canonical"[^>]*>', head) or [''])[0], 'href')
    langs = {attr(t, 'hreflang') for t in re.findall(r'<link rel="alternate"[^>]*hreflang[^>]*>', head)}
    out['canonical'] = '' if canonical == url else f'canonical is {canonical or "missing"}'
    missing = {'ca', 'es', 'en', 'x-default'} - langs
    out['languages'] = '' if not missing else 'no hreflang for ' + ', '.join(sorted(missing))
    out['title'] = '' if 0 < len(title) <= TITLE_MAX else f'title has {len(title)} characters'
    out['description'] = '' if DESC_MIN <= len(desc) <= DESC_MAX else f'description has {len(desc)} characters'
    h1 = len(re.findall(r'<h1[\s>]', body))
    out['h1'] = '' if h1 == 1 else f'{h1} h1'
    blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', body, re.S)
    try:
        for b in blocks:
            json.loads(b)
        out['structured data'] = '' if blocks else 'no JSON-LD'
    except ValueError:
        out['structured data'] = 'JSON-LD does not parse'
    return out


def site_checks(today):
    """([(check, passed, total, [problems])], for the pages and for the site as a whole."""
    status, sitemap, _ = get('/sitemap.xml')
    urls = re.findall(r'<loc>([^<]+)</loc>', sitemap)
    rows = []
    with ThreadPoolExecutor(8) as pool:
        pages = list(pool.map(lambda u: (u, *get(u)[:2]), urls))
    per = {}
    for url, st, body in pages:
        for check, problem in page_checks(url, st, body).items():
            per.setdefault(check, []).append((url, problem))
    rows.append(('sitemap', int(status == 200 and len(urls) > 0), 1, [] if urls else [f'/sitemap.xml answers {status} with no pages']))
    for check, results in per.items():
        bad = [f'{u.replace(SITE, "") or "/"}: {p}' for u, p in results if p]
        rows.append((check, len(results) - len(bad), len(results), bad))

    single = []   # (check, problem or '')
    _, raw, _ = get('/api/settings')
    try:
        S = json.loads(raw)
    except ValueError:
        S = None
    st, llms, _ = get('/llms.txt')
    if st != 200 or not S:
        single.append(('llms.txt against Maite', f'/llms.txt answers {st}' if st != 200 else '/api/settings does not answer'))
    else:
        wrong = []
        for k, s in S['stays'].items():
            line = next((l for l in llms.splitlines() if l.endswith('#' + k)), '')
            if f'{s["base"]} € per night' not in line:
                wrong.append(f'{k} is not at {s["base"]} €')
        r = S['rules']
        if f'Check-in from {r["checkin"]}, check-out until {r["checkout"]}' not in llms:
            wrong.append('check-in and check-out times differ')
        for d in S.get('discounts', []):
            if f'{d["pct"]} % off from {d["nights"]} nights' not in llms:
                wrong.append(f'the {d["pct"]} % discount is missing')
        for a in S['restaurant']['open']:
            if a[:10] >= today and a[11:16] not in llms:
                wrong.append(f'restaurant day {a[:10]} is missing')
        single.append(('llms.txt against Maite', '; '.join(wrong)))
        past = sorted({d for d in re.findall(r'[?&](?:in|out)=(\d{4}-\d{2}-\d{2})', llms) if d < today})
        single.append(('llms.txt dates', 'booking link with past dates: ' + ', '.join(past) if past else ''))
        single.append(('llms.txt booked nights', '' if 'Booked nights from' in llms else 'no booked nights line'))
        for h in HOMES:
            body = next((b for u, s_, b in pages if u == SITE + h), '')
            text = re.sub(r'<script.*?</script>|<style.*?</style>', '', body, flags=re.S)
            # Catalan and Spanish write the hour as "15 h", English as "15:00"
            ok = all(t in text or f'{int(t[:2])} h' in text for t in (r['checkin'], r['checkout']))
            single.append((f'{h} states check-in and check-out', '' if ok else f'{r["checkin"]} or {r["checkout"]} is not in the HTML'))
    st, robots, _ = get('/robots.txt')
    lacking = [b for b in AI_BOTS if f'User-agent: {b}' not in robots]
    single.append(('robots.txt names the AI crawlers', ('answers ' + str(st)) if st != 200 else 'not named: ' + ', '.join(lacking) if lacking else ''))
    single.append(('robots.txt points to the sitemap', '' if f'Sitemap: {SITE}/sitemap.xml' in robots else 'no Sitemap line'))
    for bot in ('GPTBot/1.2', 'ClaudeBot/1.0', 'PerplexityBot/1.0'):
        st = get('/en/', {'User-Agent': f'Mozilla/5.0 (compatible; {bot})'})[0]
        single.append((f'{bot.split("/")[0]} can read /en/', '' if st == 200 else f'answers {st}'))
    st, _, hd = get('/', {'Accept-Language': 'es'}, follow=False)
    single.append(('/ sends Spanish readers to /es/', '' if st in (301, 302) and (hd.get('Location') or '').endswith('/es/') else f'answers {st}'))
    key = re.search(r"^INDEXNOW_KEY = '(\w+)'", (ROOT / 'build.py').read_text(encoding='utf-8'), re.M).group(1)
    st = get(f'/{key}.txt')[0]
    single.append(('IndexNow key', '' if st == 200 else f'key file answers {st}'))
    for check, problem in single:
        rows.append((check, int(not problem), 1, [problem] if problem else []))
    return rows


def points(q, result):
    """0 to 3 for one question of a round."""
    level = int((result or {}).get('level', 0))
    if q.get('facts') and result and result.get('facts_ok') is False:
        level = min(level, 1)
    return level


def rounds():
    return [json.loads(f.read_text(encoding='utf-8')) for f in sorted((EVAL / 'rounds').glob('????-??-??.json'))]


def visibility(questions, rnd):
    got = {q['id']: points(q, rnd['results'].get(q['id'])) for q in questions}
    return round(100 * sum(got.values()) / (3 * len(questions)), 1), got


def main():
    dry = '--dry' in sys.argv
    today = datetime.now(ZoneInfo('Europe/Madrid')).strftime('%Y-%m-%d')
    rows = site_checks(today)
    # Every check weighs the same, whether it covers one thing or every page: a check is the share of its pages that pass
    site = round(100 * sum(p / t for _, p, t, _ in rows) / len(rows), 1)
    questions = json.loads((EVAL / 'questions.json').read_text(encoding='utf-8'))
    all_rounds = rounds()
    vis, got = visibility(questions, all_rounds[-1]) if all_rounds else (None, {})

    print(f'Site: {site} of 100 ({sum(1 for _, p, t, _ in rows if p == t)} of {len(rows)} checks pass everywhere)')
    for check, p, t, bad in sorted(rows, key=lambda r: r[1] / r[2]):
        if bad:
            print(f'  {check}: {p} of {t}')
            for b in bad[:8]:
                print(f'    {b}')
            if len(bad) > 8:
                print(f'    and {len(bad) - 8} more')
    if all_rounds:
        rnd = all_rounds[-1]
        print(f'Visibility: {vis} of 100 (round of {rnd["date"]}, {rnd.get("engine", "")})')
        for q in sorted(questions, key=lambda q: got[q['id']]):
            res = rnd['results'].get(q['id'], {})
            note = f' ({res["note"]})' if res.get('note') else ''
            print(f'  {got[q["id"]]}  {q["id"]}  {q["query"]}  [{q["page"]}]{note}')
    changes_file = EVAL / 'changes.json'
    changes = json.loads(changes_file.read_text(encoding='utf-8')) if changes_file.exists() else []
    if changes and all_rounds:
        print('Changes and their questions (points before the change, points now):')
        by_id = {q['id']: q for q in questions}
        for c in changes:
            before = [r for r in all_rounds if r['date'] < c['date']]
            after = [r for r in all_rounds if r['date'] > c['date']]
            moves = []
            for qid in c.get('questions', []):
                q = by_id.get(qid, {'id': qid})
                b = points(q, before[-1]['results'].get(qid)) if before else '?'
                a = points(q, after[-1]['results'].get(qid)) if after else 'not measured yet'
                moves.append(f'{qid} {b} to {a}')
            print(f'  {c["date"]}  {c["change"]}: {", ".join(moves) or "site check only"}')

    if dry:
        return
    hist = EVAL / 'history.csv'
    fields = ['date', 'site', 'visibility', 'round', 'failing']
    old = list(csv.DictReader(hist.open(encoding='utf-8'))) if hist.exists() else []
    row = {'date': today, 'site': site, 'visibility': vis if vis is not None else '', 'round': all_rounds[-1]['date'] if all_rounds else '',
           'failing': '; '.join(f'{c} {p}/{t}' for c, p, t, _ in rows if p < t)}
    with hist.open('w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows([r for r in old if r['date'] != today] + [row])
    print(f'Recorded in {hist.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
