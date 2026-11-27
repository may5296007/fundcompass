import json, re, sys, glob, os
import pdfplumber

SRC = sys.argv[1]
OUT = sys.argv[2]

YEAR = re.compile(r'^(19|20)\d\d$')
NUM = re.compile(r'^-?\d+\.\d$')
PCT = re.compile(r'^-?\d+(\.\d+)?%$')


def lines_of(words, tol=3):
    rows = []
    for w in sorted(words, key=lambda w: (round(w['top']), w['x0'])):
        for r in rows:
            if abs(r['top'] - w['top']) < tol:
                r['words'].append(w)
                break
        else:
            rows.append({'top': w['top'], 'words': [w]})
    out = []
    for r in sorted(rows, key=lambda r: r['top']):
        ws = sorted(r['words'], key=lambda w: w['x0'])
        out.append((r['top'], ' '.join(w['text'] for w in ws), ws))
    return out


def find(words, text):
    for w in words:
        if w['text'] == text:
            return w
    return None


def clean(s):
    s = s.replace('™', '').replace('®', '').replace('TM ', ' ').replace('MD ', ' ')
    s = re.sub(r'(Ascent|SelectTrust|Fiducie)TM', r'\1', s)
    s = re.sub(r'\s+', ' ', s)
    return s.strip()


def parse(path):
    pdf = pdfplumber.open(path)
    pages = pdf.pages
    full = '\n'.join((p.extract_text() or '') for p in pages)
    flat = re.sub(r'\s+', ' ', full)
    d = {}

    # name: first page, the big title line(s) before "Series A"
    p1 = pages[0]
    w1 = p1.extract_words(keep_blank_chars=False, use_text_flow=False, extra_attrs=['size'])
    big = [w for w in w1 if w['size'] >= 13 and w['top'] < 150]
    name = ' '.join(w['text'] for w in sorted(big, key=lambda w: (round(w['top']), w['x0'])))
    name = name.replace('FUND FACTS', '').strip()
    if not name:
        m = re.search(r'key information you should know about (.+?)\. You can', flat)
        name = m.group(1) if m else os.path.basename(path)
    name = re.sub(r'\s*Series A.*$', '', name)
    d['name'] = clean(name)

    m = re.search(r'\b(BMO\d{2,6})\b', flat)
    d['code'] = m.group(1) if m else None
    m = re.search(r'Fund code\(s\):.*?((January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4})', flat)
    d['started'] = m.group(1) if m else None
    m = re.search(r'Total value of fund on [^:]+:\s*\$?\s*([\d.,]+\s*(Billion|Million|billion|million))', flat)
    d['aum'] = m.group(1) if m else None
    m = re.search(r'Management expense ratio \(MER\)\*?:\s*([\d.]+%|[^\s]+)', flat)
    d['mer'] = float(m.group(1).rstrip('%')) if m and m.group(1).endswith('%') else None
    if d['mer'] is None:
        m = re.search(r'Management expense ratio \(MER\)\s+This is the total.*?|Management expense ratio \(MER\)\s+(\d+\.\d+)%', flat)
        if m and m.group(1):
            d['mer'] = float(m.group(1))
    m = re.search(r'Trading expense ratio \(TER\).*?(\d+\.\d+)%', flat)
    d['ter'] = float(m.group(1)) if m else None
    m = re.search(r'rated the volatility of this fund as ([a-z ]+?)\.', flat)
    d['risk'] = m.group(1).strip() if m else None
    m = re.search(r'What does the fund invest in\?\s*(.+?)(The charts below|The charts? below)', flat)
    d['objective'] = m.group(1).strip() if m else None
    m = re.search(r'annual compound return of Series A of the fund (?:since inception was (-?[\d.]+)%|was (-?[\d.]+)% over the past (\d+) years)', flat)
    d['avgReturn'] = float(m.group(1) or m.group(2)) if m else None
    d['avgPeriod'] = ('since inception' if m.group(1) else f'{m.group(3)} years') if m else None
    m = re.search(r'Distributions:\s*(.+?)(Minimum investment|What does)', flat)
    d['distributions'] = re.sub(r'\s*Management expense ratio \(MER\):\s*[\d.]+%', '', m.group(1)).strip() if m else None
    m = re.search(r'Minimum investment:\s*(.+?)(What does|Distributions)', flat)
    d['minimum'] = m.group(1).strip() if m else None

    bw = re.search(r'Best return Worst return\s*Return\s*(-?[\d.]+)%\s*(-?[\d.]+)%', flat)
    if bw:
        d['best3m'] = float(bw.group(1))
        d['worst3m'] = float(bw.group(2))
    else:
        m = re.search(r'Best return\s+(-?[\d.]+)%', flat)
        n = re.search(r'Worst return\s+(-?[\d.]+)%', flat)
        d['best3m'] = float(m.group(1)) if m else None
        d['worst3m'] = float(n.group(1)) if n else None

    m = re.search(r'Consider this fund if:\s*(.+?)(A word about tax|How much does it cost)', flat)
    if m:
        txt = m.group(1)
        txt = re.sub(r'A word about tax.*', '', txt)
        bullets = [clean(b) for b in re.split(r'[•●]|\s•\s', txt) if len(b.strip()) > 8]
        # strip tax-column noise heuristically
        d['forWho'] = [re.sub(r'In general, you.*', '', b).strip() for b in bullets][:4]

    # year-by-year returns via coordinates (years are rotated text in the chart)
    returns = {}
    for p in pages:
        words = p.extract_words()
        head = find(words, 'Year-by-year')
        if not head:
            continue
        rot = [c for c in p.chars if not c.get('upright', True) and c['top'] > head['top'] and c['text'].strip()]
        cols = {}
        for c in rot:
            cols.setdefault(round(c['x0']), []).append(c)
        years = []
        for x, cs in cols.items():
            t = ''.join(c['text'] for c in sorted(cs, key=lambda c: -c['top']))
            if YEAR.match(t):
                years.append((x + 3, int(t), min(c['top'] for c in cs)))
        if not years:
            continue
        ytop = min(y[2] for y in years)
        xmin = min(y[0] for y in years) - 15
        nums = [w for w in words if NUM.match(w['text']) and head['top'] < w['top'] < ytop and w['x0'] > xmin]
        for n in nums:
            cx = (n['x0'] + n['x1']) / 2
            best = min(years, key=lambda c: abs(c[0] - cx))
            if abs(best[0] - cx) < 14 and best[1] not in returns:
                returns[best[1]] = float(n['text'])
        break
    d['returns'] = [{'year': y, 'value': returns[y]} for y in sorted(returns)]

    # top holdings + mix from page 1 by columns
    W = p1.width
    words = p1.extract_words()
    top10 = find(words, 'Top')
    risky = next((w for w in words if w['text'] == 'How' and top10 and w['top'] > top10['top']), None)
    mixw = find(words, 'mix')
    if top10 and risky:
        left = [w for w in words if top10['top'] + 5 < w['top'] < risky['top'] and w['x1'] < (mixw['x0'] - 5 if mixw else W * 0.6)]
        names = []
        pcts = []
        for _, text, ws in lines_of(left):
            if text.startswith('Total'):
                break
            nonpct = [w for w in ws if not PCT.match(w['text'])]
            for w in ws:
                if PCT.match(w['text']):
                    pcts.append(float(w['text'].rstrip('%')))
            t = ' '.join(w['text'] for w in nonpct)
            if re.match(r'^\d+\.\s', t):
                names.append(re.sub(r'^\d+\.\s*', '', t))
            elif names and t and not t.startswith('('):
                names[-1] += ' ' + t
        d['holdings'] = [{'name': clean(n), 'weight': p} for n, p in zip(names, pcts)][:10]
    if mixw and risky:
        right = [w for w in words if mixw['top'] + 5 < w['top'] < risky['top'] and w['x0'] > mixw['x0'] - 40]
        mix = []
        for _, text, ws in lines_of(right):
            m = re.match(r'^(-?\d+(?:\.\d+)?)%\s+(.+)$', text)
            if m:
                mix.append({'label': re.sub(r'\s+rating$', '', m.group(2)), 'weight': float(m.group(1))})
            elif mix and text and not re.search(r'Allocation|Sector|Asset|Mix|Region|Geographic', text):
                mix[-1]['label'] += ' ' + text
        d['mix'] = mix[:12]
    d['factsUrl'] = 'https://fundfacts.bmo.com/RetailEnglish/' + os.path.basename(path)
    return d


res = []
for f in sorted(glob.glob(os.path.join(SRC, '*.pdf'))):
    try:
        res.append(parse(f))
    except Exception as e:
        print('FAIL', f, e, file=sys.stderr)
json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(res))
