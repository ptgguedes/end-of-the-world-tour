# the note chart for the game: each player note gets a lane (0-3, low to high pitch within its phrase), the sections drive the staging
import json
c = json.load(open('out/chart.json')); K = 128 / c['bpm']; notes = c['notes']; secs = c['sections']
# phrases: notes of the same answer (or refrain bar pair) that follow each other closely
ph = []; cur = []
for n in notes:
    if cur and (n['who'] != cur[-1]['who'] or n['t'] - (cur[-1]['t'] + cur[-1]['d']) > 0.6 * K or n['t'] - cur[0]['t'] > 3.7 * K): ph.append(cur); cur = []
    cur.append(n)
if cur: ph.append(cur)
for p in ph:
    P = sorted(set(n['m'] for n in p)); k = len(P); cnt = {m: sum(1 for n in p if n['m'] == m) for m in P}; tot = len(p); acc = 0; L = {}
    for m in P: mid = (acc + cnt[m] / 2) / tot; acc += cnt[m]; L[m] = min(3, int(mid * 4))   # lanes by pitch order, balanced by how often each pitch is played
    if k == 2: L = {P[0]: 1, P[1]: 2}
    if k == 1: L = {P[0]: 1}
    for n in p: n['l'] = L[n['m']]
out = {'bpm': c['bpm'], 'end': c['end'], 'sections': secs, 'notes': [[round(n['t'], 3), round(n['d'], 3), n['l'], n['who']] for n in notes]}
open('/home/claude/end-of-the-world-tour/js/concert_chart.js', 'w').write('// the Paris finale chart, written by tools/fanfare (time s, length s, lane 0-3, whose duet)\nwindow.CONCERT_CHART = ' + json.dumps(out, separators=(',', ':')) + ';\n')
print(len(notes), 'notes in', len(ph), 'phrases; lanes', [sum(1 for n in notes if n['l'] == i) for i in range(4)])
