import json, re, sys

SRC, OUT = sys.argv[1], sys.argv[2]
D = json.load(open(SRC, encoding='utf-8'))

RISK = {'low': 1, 'low to medium': 2, 'medium': 3, 'medium to high': 4, 'high': 5}

SECTOR = ['Bank', 'Energy', 'Precious Metals', 'Resource', 'Health Care', 'Real Estate', 'Renewables',
          'Infrastructure', 'Gold', 'REIT', 'Utilities', 'Climate']


def category(n):
    if 'Money Market' in n:
        return 'money-market'
    if 'Portfolio' in n:
        return 'portfolio'
    if 'Canadian Bank Income' in n:
        return 'fixed-income'
    if re.search(r'Bond|Fixed Income|Mortgage', n):
        return 'fixed-income'
    if re.search(r'Balanced|Asset Allocation|Monthly Income Fund|Income & Growth|Inflation Opportunities|Strategic Equity Yield', n):
        return 'balanced'
    if any(s in n for s in SECTOR):
        return 'sector'
    if re.search(r'Canad|BMO Dividend Fund|Monthly High Income', n):
        return 'canadian-equity'
    if re.search(r'U\.S\.|Nasdaq|North American|Multi-Factor|Premium Yield', n):
        return 'us-equity'
    return 'global-equity'


def fix(s):
    if s is None:
        return None
    return s.replace('�', '’').replace('\u0092', '’').strip()


def min_text(s):
    m = re.search(r'\$[\d,]+ initial, \$[\d,]+ additional', s or '')
    return m.group(0) if m else fix(s)


def min_initial(s):
    m = re.search(r'\$([\d,]+) initial', s or '')
    return int(m.group(1).replace(',', '')) if m else 500


def good_mix(mix):
    out = [m for m in mix if '%' not in m['label'] and len(m['label']) <= 48 and not re.search(r'\d', m['label'])]
    out = [dict(m, label=re.sub(r'\s+(funds with higher.*|Risk rating.*)$', '', m['label'])) for m in out]
    return out if sum(m['weight'] for m in out) >= 70 else []


def good_holdings(h):
    if any(len(x['name']) > 90 or '%' in x['name'] for x in h):
        return []
    return [dict(x, name=fix(x['name'])) for x in h]


res = []
for d in D:
    slug = re.sub(r'[^a-z0-9]+', '-', d['name'].lower().replace('bmo ', '', 1)).strip('-')
    res.append({
        'id': slug,
        'name': d['name'],
        'code': d['code'],
        'category': category(d['name']),
        'risk': RISK[d['risk']],
        'mer': d['mer'],
        'ter': d['ter'],
        'aum': d['aum'],
        'started': d['started'],
        'objective': fix(d['objective']),
        'distributions': fix(d['distributions']),
        'minimum': min_text(d['minimum']),
        'minInitial': min_initial(d['minimum']),
        'avgReturn': d['avgReturn'],
        'avgPeriod': d['avgPeriod'],
        'best3m': d['best3m'],
        'worst3m': d['worst3m'],
        'returns': d['returns'],
        'holdings': good_holdings(d.get('holdings') or []),
        'mix': good_mix(d.get('mix') or []),
        'factsUrl': d['factsUrl'],
    })

json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(len(res), Counter(r['category'] for r in res))
print('mix', sum(1 for r in res if r['mix']), 'holdings', sum(1 for r in res if r['holdings']))
for r in res:
    print(r['category'][:6], r['name'])
