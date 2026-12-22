# "La Fanfare de la République" — an original street-brass piece for the Paris finale: Jacques (violin) duets with the band.
# Renders stems (band, violin) from CC0 samples (VSCO 2 CE, VCSL) and writes the note chart the rhythm game plays from.
import numpy as np, soundfile as sf, glob, re, os, json, random, sys
from scipy.signal import fftconvolve, resample_poly
SR = 44100; BPM = 108; BEAT = 60 / BPM; E8 = BEAT / 2; BAR = 4 * BEAT
random.seed(7); np.random.seed(7)
V = '/home/claude/sgossner/vsco-2-ce/'; C = '/home/claude/sgossner/vcsl/'
NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
def nm(s):
    m = re.match(r'([A-G](?:#|b)?)(-?\d)$', s); return 12 * (int(m.group(2)) + 1) + NOTE[m.group(1)]
# ------------------------------------------------------------------ samples
CACHE = {}
def wav(f):
    if f in CACHE: return CACHE[f]
    x, sr = sf.read(f, dtype='float32', always_2d=True)
    if x.shape[1] == 1: x = np.repeat(x, 2, 1)
    x = x[:, :2]
    if sr != SR: x = resample_poly(x, SR, sr, axis=0).astype(np.float32)
    # trim leading silence
    a = np.abs(x).max(1); thr = a.max() * 0.01; i0 = int(np.argmax(a > thr)); i0 = max(0, i0 - int(0.004 * SR))
    x = x[i0:]; CACHE[f] = x; return x

# every sample's real pitch, measured once (labels can be a semitone off; vibrato samples sit a few cents sharp or flat)
TP_FILE = 'pitchcache.json'; TP = {k: v for k, v in (json.load(open(TP_FILE)) if os.path.exists(TP_FILE) else {}).items() if v == v}
def true_pitch(f, label, art):
    if f in TP: return TP[f]
    if art == 'fall': return label
    x = wav(f).mean(1); short = art in ('stac', 'pizz'); y = x[int(0.02 * SR):int((0.22 if short else 0.9) * SR)]; y = y - y.mean(); n = len(y); est = None
    if n > 800:
        X = np.fft.rfft(y, 2 * n); ac = np.fft.irfft(X * np.conj(X))[:n]; lo, hi = int(SR / 2500), min(n - 2, int(SR / 30)); pk = ac[lo:hi]
        if pk.max() > 0:
            idx = np.where(pk >= 0.88 * pk.max())[0]; k = lo + idx[0]
            while k + 1 < hi and ac[k + 1] > ac[k]: k += 1
            a, b, c = ac[k - 1], ac[k], ac[k + 1]; den = a - 2 * b + c; k = k + (0.5 * (a - c) / den if den else 0); est = 69 + 12 * np.log2(SR / k / 440)
    r = label if est is None or not np.isfinite(est) or abs(est - label) > 1.4 else float(est)
    TP[f] = r; return r
class Kit:
    """a pitched instrument: per articulation, samples keyed by midi note and velocity layer"""
    def __init__(self, arts, off):
        self.Z = {}
        for art, (folder, pat) in arts.items():
            L = []
            for f in glob.glob(folder + '/*.wav'):
                b = os.path.basename(f); m = re.search(pat, b)
                if not m: continue
                midi = 12 * (int(m.group(2)) + 1) + NOTE[m.group(1)] + off[art]
                vm = re.search(r'_(?:v|vl)(\d)', b) or re.search(r'_(p|mp|mf|f|ff)[_.]', b)
                v = vm.group(1) if vm else '2'; v = {'p': 1, 'mp': 2, 'mf': 2, 'f': 3, 'ff': 4}.get(v, v); L.append((true_pitch(f, midi, art), int(v), f))
            self.Z[art] = L
    def pick(self, art, midi, vel):
        L = self.Z[art]; best = min(abs(round(m) - midi) for m, _, _ in L); C = [s for s in L if abs(round(s[0]) - midi) == best]
        vs = sorted(set(s[1] for s in C)); want = vs[min(len(vs) - 1, int(vel * len(vs)))]; C = [s for s in C if s[1] == want]
        return random.choice(C)
P = lambda folder, stem: (folder, stem + r'_([A-G]#?)(-?\d)_')
KITS = {
  'trumpet': Kit({'sus': P(V + 'Brass/Trumpet/sus', 'sus'), 'stac': P(V + 'Brass/Trumpet/stac', 'stac'), 'vib': P(V + 'Brass/Trumpet/susvib', 'susvib')}, {'sus': 12, 'stac': 12, 'vib': 12}),
  'trombone': Kit({'sus': P(V + 'Brass/Tenor Trombone/sus', 'sus'), 'stac': P(V + 'Brass/Tenor Trombone/stac', 'stac')}, {'sus': 12, 'stac': 12}),
  'tuba': Kit({'sus': P(V + 'Brass/Tuba/sus', 'sus'), 'stac': P(V + 'Brass/Tuba/stac', 'stac')}, {'sus': 12, 'stac': 12}),
  'clarinet': Kit({'sus': P(V + 'Woodwinds/Clarinet/susLong', 'susLong'), 'stac': P(V + 'Woodwinds/Clarinet/stac', 'stac')}, {'sus': 12, 'stac': 12}),
  'sax': Kit({'sus': P(C + 'Aerophones/Reed Aerophones/Tenor Saxophone/Non-Vibrato', 'Main'), 'stac': P(C + 'Aerophones/Reed Aerophones/Tenor Saxophone/Staccato', 'Main'), 'vib': P(C + 'Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato', 'Main')}, {'sus': 12, 'stac': 12, 'vib': 12}),
  'horn': Kit({'sus': P(V + 'Brass/F Horn/sus', 'sus'), 'stac': P(V + 'Brass/F Horn/stac', 'stac')}, {'sus': 12, 'stac': 12}),
  'btrombone': Kit({'sus': P(V + 'Brass/OldTrombone/Sustain', 'Sustain'), 'stac': P(V + 'Brass/OldTrombone/Short', 'Short'), 'fall': P(V + 'Brass/OldTrombone/Fall', 'Fall')}, {'sus': 12, 'stac': 12, 'fall': 12}),
  'mtrumpet': Kit({'sus': P(V + 'Brass/Trumpet/straightM-sus', 'straightM-sus')}, {'sus': 12}),
  'violin': Kit({'sus': (V + 'Strings/Solo Violin/Arco Vib', r'ArcoVib_([A-G]#?)(-?\d)_'), 'stac': P(V + 'Strings/Solo Violin/spic', 'spic'), 'pizz': (V + 'Strings/Solo Violin/Pizz', r'Pizz_([A-G]#?)(-?\d)_')}, {'sus': 0, 'stac': 12, 'pizz': 0}),
}
KITS['trumpet2'] = KITS['trumpet']; KITS['horn2'] = KITS['horn']
json.dump(TP, open(TP_FILE, 'w'))
DR = {
  'snare': sorted(glob.glob(C + 'Membranophones/Struck Membranophones/Legacy Snares/drum3_marching/snare3_[fm]*.wav')),
  'snareG': sorted(glob.glob(C + 'Membranophones/Struck Membranophones/Legacy Snares/drum3_marching/snare3_[p]*.wav')) or sorted(glob.glob(C + 'Membranophones/Struck Membranophones/Legacy Snares/drum3_marching/snare3_mp*.wav')),
  'snareA': sorted(glob.glob(C + 'Membranophones/Struck Membranophones/Legacy Snares/drum3_marching/snare3_fff*.wav')) + sorted(glob.glob(C + 'Membranophones/Struck Membranophones/Legacy Snares/drum3_marching/snare3_f_*.wav')),
  'rim': sorted(glob.glob(C + 'Membranophones/Struck Membranophones/Legacy Snares/drum3_marching/snare3_click*.wav')),
  'roll': sorted(glob.glob(C + 'Membranophones/Struck Membranophones/Legacy Snares/drum3_marching/*roll*.wav')),
  'bd': sorted(glob.glob(C + 'Membranophones/Struck Membranophones/Bass Drum 2/bassdrum_hit_f*.wav')) + sorted(glob.glob(C + 'Membranophones/Struck Membranophones/Bass Drum 2/bassdrum_hit_mf*.wav')),
  'bdA': sorted(glob.glob(C + 'Membranophones/Struck Membranophones/Bass Drum 2/bassdrum_hit_ff*.wav')),
  'cym': sorted(glob.glob(C + 'Idiophones/Struck Idiophones/Clash Cymbals 1/*ff*.wav')),
  'rimshot': sorted(glob.glob(C + 'Membranophones/Struck Membranophones/Legacy Snares/drum3_marching/snare3_rimshot*.wav')),
  'snare2': sorted(glob.glob(V + 'Percussion/Snare2-HitSN_v[579]*.wav')), 'snare2G': sorted(glob.glob(V + 'Percussion/Snare2-HitSN_v[13]*.wav')),
  'tenH': sorted(glob.glob(V + 'VSCO 1 Percussion/drums/tenor/tenor_higher/tenorH_f*.wav')), 'tenL': sorted(glob.glob(V + 'VSCO 1 Percussion/drums/tenor/tenor_lower/tenor_f*.wav')),
  'surdo': sorted(glob.glob(V + 'VSCO 1 Percussion/drums/bass/bdrum_muted_f*.wav')) + sorted(glob.glob(V + 'VSCO 1 Percussion/drums/bass/bdrum_muted_mf*.wav')),
  'surdoO': sorted(glob.glob(V + 'VSCO 1 Percussion/drums/bass/bdrum_f_*.wav')) + sorted(glob.glob(V + 'VSCO 1 Percussion/drums/bass/bdrum_ff_*.wav')),
  'tamb': sorted(glob.glob(C + 'Idiophones/Struck Idiophones/Tambourine 1/Tamb1_Hit*.wav')), 'tambS': sorted(glob.glob(V + 'Percussion/Tamb1-Shake*.wav')),
  'cow': sorted(glob.glob(C + 'Idiophones/Struck Idiophones/Cowbells/Cowbell1_Hit*.wav')), 'agoH': sorted(glob.glob(C + 'Idiophones/Struck Idiophones/Agogo Bells/Agogo_High*.wav')), 'agoL': sorted(glob.glob(C + 'Idiophones/Struck Idiophones/Agogo Bells/Agogo_Low*.wav')),
  'clap': sorted(glob.glob(C + 'Idiophones/Struck Idiophones/Claps/Clap_*.wav')),
  'cymS': sorted(glob.glob(C + 'Idiophones/Struck Idiophones/Clash Cymbals 1/*mp*.wav')) + sorted(glob.glob(C + 'Idiophones/Struck Idiophones/Clash Cymbals 1/*mf*.wav')),
}
# ------------------------------------------------------------------ the mix buses
LEN = int(SR * (190 * 128 / BPM + 4))
BUS = {k: np.zeros((LEN, 2), np.float32) for k in ['band', 'violin']}
CHART = []; SECTIONS = []
GAIN = {'trumpet': 0.75, 'trumpet2': 0.55, 'mtrumpet': 0.6, 'horn': 0.5, 'horn2': 0.45, 'trombone': 0.8, 'btrombone': 0.7, 'tuba': 0.95, 'clarinet': 0.7, 'sax': 0.8, 'violin': 1.75}
PAN = {'trumpet': -0.25, 'trumpet2': -0.45, 'mtrumpet': -0.1, 'horn': 0.2, 'horn2': -0.2, 'trombone': 0.3, 'btrombone': 0.5, 'tuba': 0.05, 'clarinet': -0.55, 'sax': 0.45, 'violin': 0.0}
# drums: gain and place on the stage (the drum line stands behind the brass)
HITS = {'snare': (0.55, -0.12), 'snareG': (0.55, -0.12), 'snareA': (0.55, -0.12), 'rim': (0.55, -0.12), 'rimshot': (0.5, -0.12), 'roll': (0.55, -0.12), 'snare2': (0.45, 0.25), 'snare2G': (0.45, 0.25),
        'bd': (0.9, 0.0), 'bdA': (0.9, 0.0), 'tenH': (0.5, -0.35), 'tenL': (0.55, -0.3), 'surdo': (0.8, 0.15), 'surdoO': (0.75, 0.15), 'cym': (0.45, 0.2), 'cymS': (0.45, 0.2),
        'tamb': (0.3, 0.55), 'tambS': (0.28, 0.55), 'cow': (0.22, -0.5), 'agoH': (0.22, 0.6), 'agoL': (0.22, 0.6), 'clap': (0.35, 0.0)}
def put(bus, x, t, gain, pan):
    i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    if i >= LEN or len(x) == 0: return
    n = min(len(x), LEN - i); l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    BUS[bus][i:i + n, 0] += x[:n, 0] * gain * l * 1.41; BUS[bus][i:i + n, 1] += x[:n, 1] * gain * r * 1.41

ONS = {}
def onset(f):   # time from the start of a sample to where it reaches 35 % of its early peak: when the ear hears the note begin
    if f in ONS: return ONS[f]
    x = np.abs(wav(f)).mean(1)[:int(0.5 * SR)]; k = int(0.004 * SR); e = np.convolve(x, np.ones(k) / k, 'same'); i = int(np.argmax(e > 0.35 * e.max()))
    ONS[f] = min(0.09, i / SR); return ONS[f]
LOG = []; CHORDLOG = []
def play(inst, t, midi, dur, vel=0.7, art=None, glide=0, bus='band', hum=True):
    k = KITS[inst]; art = art or ('stac' if dur <= E8 * 1.05 and inst != 'violin' else 'sus')
    if art not in k.Z or not k.Z[art]: art = 'sus'
    if inst == 'violin' and art == 'sus' and dur <= E8 * 1.05: art = 'stac'
    sm, _, f = k.pick(art, midi, vel); x = wav(f); LOG.append((t, midi, dur, inst))
    rate0 = 2 ** ((midi - sm) / 12); rel = 0.07 if art != 'sus' else 0.12
    need = int((dur + rel + 0.05) * SR) if art == 'sus' else int(min(len(x) / rate0, (dur + 0.35) * SR))
    rate = np.full(need, rate0, np.float32)
    if glide: g0 = int(max(0, dur - 0.18) * SR); g1 = min(need, int(dur * SR)); rate[g0:g1] = rate0 * 2 ** (np.linspace(0, glide, g1 - g0) / 12); rate[g1:] = rate0 * 2 ** (glide / 12)
    pos = np.cumsum(rate) - rate[0]; pos = pos[pos < len(x) - 1]; need = len(pos)
    y = np.stack([np.interp(pos, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
    env = np.ones(need, np.float32); a = min(need, int(0.004 * SR)); env[:a] = np.linspace(0, 1, a)
    if art == 'sus':
        e0 = int(dur * SR); e1 = min(need, e0 + int(rel * SR)); env[e0:e1] *= np.linspace(1, 0, e1 - e0) ** 1.5; env[e1:] = 0
    else:
        e0 = int((dur + 0.12) * SR)
        if e0 < need: e1 = min(need, e0 + int(0.15 * SR)); env[e0:e1] *= np.linspace(1, 0, e1 - e0); env[e1:] = 0
    ht = (random.uniform(-0.006, 0.006) if hum else 0) - onset(f) / rate0   # the note speaks on the beat, not the start of its sample
    put(bus, y * env[:, None], t + ht, GAIN[inst] * (0.55 + 0.6 * vel) * random.uniform(0.95, 1.05), PAN[inst])
def hit(kind, t, gain=1.0, pan=None):
    if not DR.get(kind): return
    f = random.choice(DR[kind]); x = wav(f); g0, p0 = HITS[kind]
    put('band', x[:int(SR * 3.5)], t + random.uniform(-0.004, 0.004) - min(0.02, onset(f)), gain * g0, p0 if pan is None else pan)
# ------------------------------------------------------------------ notation: "F4:1 Bb4:1 r:2" in eighth notes; ~ = glide down a step at the end
def seq(s, tr=0):
    out = []; t = 0
    for tok in s.split():
        p, d = tok.split(':'); g = 0
        if p.endswith('~'): p = p[:-1]; g = -2
        d = float(d)
        if p != 'r': out.append((t, nm(p) + tr, d, g))
        t += d
    return out, t
def phrase(inst, t0, s, vel=0.75, tr=0, art=None, bus='band', octave=0, player=False, who=None):
    notes, L = seq(s, tr + 12 * octave)
    for (t, m, d, g) in notes:
        T = t0 + t * E8; D = d * E8 * (0.92 if d >= 2 else 0.85)
        acc = 1.0 if (t % 2 == 0) else 0.85
        play(inst, T, m, D, min(1, vel * acc), art=art, glide=g, bus=bus)
        if player: CHART.append({'t': round(T, 4), 'd': round(d * E8, 4), 'm': m, 'who': who})
    return L * E8
# ------------------------------------------------------------------ harmony and accompaniment
CH = {'Bb': [46, 50, 53], 'Eb': [51, 55, 58], 'F': [41, 45, 48], 'F7': [41, 45, 48, 51], 'Cm': [48, 51, 55], 'Gm': [43, 46, 50], 'G7': [43, 47, 50, 53], 'C': [48, 52, 55], 'F2': [41, 45, 48], 'Dm': [50, 53, 57], 'Am': [45, 48, 52], 'D7': [50, 54, 57, 60]}
def bass(t0, chords, tr=0, style='oompah', vel=0.8):
    # chords: one per half bar
    for i, c in enumerate(chords):
        CHORDLOG.append((t0 + i * 2 * BEAT, c, tr))
        r = CH[c][0] + tr; T = t0 + i * 2 * BEAT; r = r - 12 if r > 45 else r; f = r + 7
        if style == 'oompah': play('tuba', T, r, BEAT * 0.8, vel); play('tuba', T + BEAT, f, BEAT * 0.7, vel * 0.85)
        elif style == 'walk': play('tuba', T, r, BEAT * 0.8, vel); play('tuba', T + BEAT, r + 4 if c not in ('Cm', 'Gm', 'Dm', 'Am') else r + 3, BEAT * 0.45, vel * 0.8); play('tuba', T + BEAT * 1.5, f, BEAT * 0.45, vel * 0.85)
        elif style == 'long': play('tuba', T, r, BEAT * 1.8, vel * 0.9)
def stabs(t0, chords, tr=0, vel=0.55, insts=('trombone', 'sax')):
    # off-beat "skank" stabs: the & of every beat
    for i, c in enumerate(chords):
        ch = CH[c]; T = t0 + i * 2 * BEAT
        for b in (0, 1):
            tt = T + b * BEAT + E8
            if 'trombone' in insts: play('trombone', tt, ch[1] + tr - 12 if ch[1] + tr > 58 else ch[1] + tr, E8 * 0.6, vel, art='stac')
            if 'sax' in insts: play('sax', tt, ch[2] + tr - 12 if ch[2] + tr > 62 else ch[2] + tr, E8 * 0.6, vel * 0.9, art='stac')
            if 'clarinet' in insts: play('clarinet', tt, ch[0] + tr + 24, E8 * 0.6, vel * 0.8, art='stac')
def pads(t0, chords, tr=0, vel=0.4, inst='clarinet', octave=12):
    for i, c in enumerate(chords):
        play(inst, t0 + i * 2 * BEAT, CH[c][1] + tr + octave, 2 * BEAT * 0.95, vel)
def groove(t0, bars, level=1.0, cym=True, fill=True, full=False, claps=False, tenors=True):
    """the drum line: marching snare and a second snare, tenor drums, bass drum and surdo, clash cymbals, tambourine; in the big moments cowbell and the crowd's claps"""
    TEN = ['H.L.HHL.', 'H.LLH.L.', 'HH.LH.L.', 'H.L.H.LL']
    for b in range(bars):
        T = t0 + b * BAR
        for k in range(8):
            tt = T + k * E8; beat = k // 2; off = k % 2
            if off == 0 and beat in (1, 3): hit('snare', tt, 0.95 * level); hit('snare2', tt, 0.5 * level)
            elif off == 1: hit('snareG', tt, 0.33 * level); (hit('snare2G', tt + E8 / 2, 0.22 * level) if full else None)
            elif beat == 0: hit('snareG', tt, 0.45 * level)
            if k in (0, 4): hit('bd', tt, 0.9 * level)
            if k == 5 and b % 2: hit('bd', tt, 0.6 * level)
            if k in (2, 6): hit('surdo', tt, 0.75 * level)
            if k == 7 and b % 2 == 1: hit('surdoO', tt, 0.6 * level)
            if tenors:
                c = TEN[b % 4][k]
                if c == 'H': hit('tenH', tt, (0.75 if off == 0 else 0.55) * level)
                elif c == 'L': hit('tenL', tt, (0.8 if off == 0 else 0.6) * level)
            hit('tambS' if off else 'tamb', tt, (0.55 if beat in (1, 3) and not off else 0.3) * level)
            if full and k in (0, 3, 6): hit('cow', tt, 0.6 * level)
            if full and k in (2, 5) and b % 2: hit('agoL' if k == 2 else 'agoH', tt, 0.5 * level)
            if claps and k in (2, 6): hit('clap', tt, 0.9); hit('clap', tt + 0.012, 0.6)
        if cym and b % 4 == 0: hit('cym' if level > 0.8 else 'cymS', T, 0.6 * level)
        if fill and b % 4 == 3:   # a fill into the next phrase: snare and tenors trade, rimshot to finish
            for k, a in enumerate([0.5, 0.6, 0.7, 0.8, 0.9, 1.0]): hit('snare', T + 3 * BEAT + k * (BEAT / 6), 0.55 + 0.4 * a * level)
            for k in range(4): hit('tenH' if k % 2 == 0 else 'tenL', T + 2 * BEAT + k * E8, 0.7 * level)
            hit('rimshot', T + 4 * BEAT - E8 / 2, 0.7 * level)
def cadence(t0, bars):
    """the marching drum cadence that opens the show: the snares, then the tenors answer, the bass drums and surdos underneath"""
    pat = ['X.x.x.xx', 'X.x.x.x.', 'X.xxX.xx', 'XxxxX.xx']; ten = ['........', 'H.L.HHLL', 'HLHLH.L.', 'HHLLHHLL']
    for b in range(bars):
        T = t0 + b * BAR; p = pat[b % 4]
        for k, ch in enumerate(p):
            if ch == 'X': hit('snareA', T + k * E8, 0.9); hit('snare2', T + k * E8, 0.5)
            elif ch == 'x': hit('snare', T + k * E8, 0.6)
            c = ten[b % 4][k]
            if c == 'H': hit('tenH', T + k * E8, 0.8)
            elif c == 'L': hit('tenL', T + k * E8, 0.85)
        hit('bd', T, 1.0); hit('bd', T + 2 * BEAT, 0.9); hit('surdo', T + BEAT, 0.8); hit('surdo', T + 3 * BEAT, 0.8)
        if b >= 2: hit('tamb', T + BEAT, 0.5); hit('tamb', T + 3 * BEAT, 0.5)
        if b == bars - 1:
            for k in range(8): hit('snare', T + 2 * BEAT + k * (BEAT / 4), 0.5 + k * 0.06); hit('tenL' if k % 2 else 'tenH', T + 2 * BEAT + k * (BEAT / 4), 0.4 + k * 0.05)
            hit('cym', T + 3.5 * BEAT, 0.8)
    hit('bdA', t0 + bars * BAR, 1.0); hit('cym', t0 + bars * BAR, 1.0); hit('surdoO', t0 + bars * BAR, 0.9)
# ------------------------------------------------------------------ the tune
THEME = ['F4:1 Bb4:1 Bb4:1 C5:1 D5:2 Bb4:2', 'C5:1 C5:1 D5:1 C5:1 A4:2 F4:2', 'F4:1 Bb4:1 Bb4:1 C5:1 D5:1 Eb5:1 F5:2', 'Eb5:1 D5:1 C5:1 A4:1 Bb4:4',
         'F5:3 F5:1 G5:1 F5:1 Eb5:1 D5:1', 'Eb5:3 Eb5:1 F5:1 Eb5:1 D5:1 C5:1', 'D5:1 D5:1 C5:1 Bb4:1 C5:2 A4:2', 'Bb4:2 F4:1 F4:1 Bb4:2 r:2']
THEME_CH = ['Bb', 'Bb', 'F', 'F', 'Bb', 'Eb', 'F', 'Bb', 'Bb', 'Bb', 'Cm', 'F', 'Bb', 'F', 'Bb', 'Bb']
SCALE = [10, 0, 2, 3, 5, 7, 9]   # Bb major
def third_below(m, tr=0):
    pc = (m - tr) % 12
    if pc not in SCALE: return m - 3
    i = SCALE.index(pc); j = (i - 2) % 7; d = (pc - SCALE[j]) % 12; return m - d
def harmonize(bar, tr):
    """trumpet 2's line: the melody a diatonic third lower"""
    out = []
    for tok in bar.split():
        p, d = tok.split(':')
        if p == 'r': out.append(tok); continue
        m = third_below(nm(p) + tr, tr); out.append('%s:%s' % (NAMES[m % 12] + str(m // 12 - 1), d))
    return ' '.join(out)
NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
def horns(t0, chords, tr=0, vel=0.5):
    for i, c in enumerate(chords):
        ch = CH[c]; T = t0 + i * 2 * BEAT
        play('horn', T, ch[1] + tr + 12 if ch[1] + tr < 55 else ch[1] + tr, 2 * BEAT * 0.95, vel); play('horn2', T, ch[2] + tr + 12 if ch[2] + tr < 55 else ch[2] + tr, 2 * BEAT * 0.95, vel * 0.9)
def tutti(t0, tr=0, violin=False, who='band', level=1.0, clar_up=False, claps=False):
    for i, bar in enumerate(THEME):
        T = t0 + i * BAR
        phrase('trumpet', T, bar, 0.85 * level, tr)
        phrase('trumpet2', T, harmonize(bar, 0), 0.75 * level, tr)
        phrase('sax', T, bar, 0.72 * level, tr - 12)
        if clar_up: phrase('clarinet', T, bar, 0.6 * level, tr + 12)
        if violin: phrase('violin', T, bar, 0.95, tr + 12, bus='violin', player=True, who=who)
    bass(t0, THEME_CH, tr, 'walk', 0.85 * level); stabs(t0, THEME_CH, tr, 0.5 * level, ('trombone',) if not clar_up else ('trombone', 'clarinet'))
    horns(t0, THEME_CH, tr, 0.42 * level)
    for i, c in enumerate(THEME_CH):   # the bass trombone doubles the tuba on the strong beats
        r = CH[c][0] + tr; r = r - 12 if r > 50 else r; play('btrombone', t0 + i * 2 * BEAT, r + 12, BEAT * 0.8, 0.6 * level)
    for bar in (3, 7):   # brass falls off the long notes at the ends of the phrases
        play('btrombone', t0 + bar * BAR + 2 * BEAT, CH[THEME_CH[bar * 2 + 1]][1] + tr + 12, 2 * BEAT, 0.8, art='fall')
    groove(t0, 8, level, full=True, claps=claps)
    T = t0 + 7 * BAR + 2 * BEAT; hit('cym', T, 0.9 * level); hit('bdA', T, 0.9 * level); hit('surdoO', T, 0.9 * level)   # the "hey!" on the last bar
    for inst, m in (('trumpet', 70 + tr + 12), ('trumpet2', 65 + tr + 12), ('horn', 62 + tr), ('trombone', 58 + tr), ('btrombone', 46 + tr)): play(inst, T, m, E8 * 0.9, 0.95, art='stac')
# duets: two exchanges, each a 2-bar call by the band member and a 2-bar answer by Jacques, over Bb | Eb | F7 | Bb
DUETS = {
  'trumpet':  [('F4:1 Bb4:1 D5:1 F5:1 D5:2 F5:2', 'Bb5:3 A5:1 G5:1 F5:1 r:2', 'F5:1 A5:1 C6:1 Eb6:1 D6:2 C6:2', 'Bb5:3 F5:1 D5:2 r:2'),
               ('Bb4:1 Bb4:1 D5:1 D5:1 F5:1 F5:1 Bb5:2', 'G5:1 Bb5:1 G5:1 Eb5:1 F5:4', 'F5:1 F5:1 A5:1 A5:1 C6:1 C6:1 Eb6:2', 'D6:1 C6:1 Bb5:1 A5:1 Bb5:2 r:2')],
  'trombone': [('F3:2 Bb3:2 D4:3 C4:1', 'Eb4~:4 G3:2 r:2', 'F5:2 A5:2 C6:3 Bb5:1', 'Bb5:4 F5:2 r:2'),
               ('Bb2:1 r:1 Bb2:1 D3:1 F3:2 Ab3:2', 'G3:2 Eb3:2 Bb3~:2 r:2', 'C5:1 r:1 C5:1 Eb5:1 F5:2 A5:2', 'Bb5:2 F5:2 D5:2 r:2')],
  'sax':      [('Bb3:1 Db4:1 D4:1 F4:1 Ab4:2 F4:2', 'G4:1 F4:1 Eb4:1 Db4:1 Eb4:2 r:2', 'F5:1 Ab5:1 A5:1 C6:1 Eb6:2 C6:2', 'D6:1 C6:1 Bb5:1 Ab5:1 Bb5:2 r:2'),
               ('F4:1 F4:1 Ab4:1 F4:1 Bb4:2 Ab4:1 F4:1', 'Eb4:2 Db4:1 Bb3:1 Eb4:2 r:2', 'C6:1 C6:1 Eb6:1 C6:1 F6:2 Eb6:1 C6:1', 'D6:2 Bb5:2 Bb5:2 r:2')],
  'clarinet': [('Bb4:1 C5:1 D5:1 Eb5:1 F5:1 G5:1 F5:1 D5:1', 'Eb5:1 F5:1 G5:1 Bb5:1 G5:2 Eb5:2', 'C6:1 D6:1 Eb6:1 F6:1 Eb6:1 C6:1 A5:1 F5:1', 'Bb5:2 D6:2 Bb5:2 r:2'),
               ('F5:1 D5:1 Bb4:1 D5:1 F5:1 Bb5:1 A5:1 G5:1', 'G5:1 Eb5:1 C5:1 Eb5:1 G5:2 r:2', 'A5:1 F5:1 C5:1 F5:1 A5:1 C6:1 Eb6:1 C6:1', 'D6:1 Bb5:1 F5:1 D5:1 Bb4:2 r:2')],
  'tuba':     [('Bb1:2 F2:2 Bb1:2 D2:1 F2:1', 'Eb2:2 Bb1:2 Eb2:2 r:2', 'F5:2 C6:2 F5:2 A5:1 C6:1', 'Bb5:2 F5:2 Bb5:2 r:2'),
               ('Bb1:1 Bb1:1 F2:1 F2:1 G2:1 A2:1 Bb2:2', 'Eb2:1 G2:1 Bb2:1 G2:1 Eb2:2 r:2', 'F5:1 F5:1 C6:1 C6:1 D6:1 Eb6:1 F6:2', 'Bb5:1 D6:1 F6:1 D6:1 Bb5:2 r:2')],
}
DUET_CH = ['Bb', 'Bb', 'Eb', 'Eb', 'F7', 'F7', 'Bb', 'Bb']
def duet(t0, who):
    SECTIONS.append({'t': round(t0, 3), 'kind': 'duet', 'who': who, 'bars': 8})
    for x, (c1, c2, a1, a2) in enumerate(DUETS[who]):
        T = t0 + x * 4 * BAR
        SECTIONS.append({'t': round(T, 3), 'kind': 'call', 'who': who}); SECTIONS.append({'t': round(T + 2 * BAR, 3), 'kind': 'answer', 'who': who})
        phrase(who, T, c1, 0.85); phrase(who, T + BAR, c2, 0.85)
        art = 'pizz' if who == 'tuba' and x == 0 else None
        phrase('violin', T + 2 * BAR, a1, 0.85, bus='violin', player=True, who=who, art=art); phrase('violin', T + 3 * BAR, a2, 0.85, bus='violin', player=True, who=who, art=art)
        if who != 'tuba': bass(T, DUET_CH, 0, 'oompah', 0.7)
        else: bass(T + 2 * BAR, DUET_CH[4:], 0, 'oompah', 0.6)
        stabs(T + 2 * BAR, DUET_CH[4:], 0, 0.28, ('trombone',) if who != 'trombone' else ('sax',))
        horns(T + 2 * BAR, DUET_CH[4:], 0, 0.22)
        # the rest of the brass section punctuates the soloist: two short hits at the end of the call
        if who != 'trumpet':
            for inst, m in (('trumpet', 77), ('trumpet2', 74), ('btrombone', 58)): play(inst, T + 2 * BAR - BEAT, m, E8 * 0.8, 0.7, art='stac'); play(inst, T + 2 * BAR - E8, m, E8 * 0.8, 0.75, art='stac')
        if who in ('sax', 'clarinet') and x == 1: phrase('mtrumpet', T + BAR, 'r:4 F5:1 G5:1 F5:2', 0.6)
        groove(T, 4, 0.7, cym=x == 0, tenors=x == 1)
# the drum section: snare, bass drum, cymbals, then all three; Jacques answers each with the same rhythm on the strings
DRUMCALL = {'snare': ['x.x.xxx.', 'x.xxx.x.'], 'bd': ['X...X.X.', 'X.X.X...'], 'cym': ['X.......', 'X...X.X.'], 'all': ['x.xx.x.x', 'xx.x.xx.']}
DRUMANS = {'snare': ('F5 F5 Bb5 F5 F5 Bb5', 'F5 Bb5 Bb5 D6 F5'), 'bd': ('Bb4 Bb4 D5', 'Bb4 D5 F5'), 'cym': ('F6', 'Bb5 D6 F6'), 'all': ('Bb5 C6 D6 Eb6 F6', 'F6 Eb6 D6 C6 Bb5')}
def drum_section(t0):
    SECTIONS.append({'t': round(t0, 3), 'kind': 'duet', 'who': 'drums', 'bars': 16})
    for x, who in enumerate(['snare', 'bd', 'cym', 'all']):
        T = t0 + x * 4 * BAR; SECTIONS.append({'t': round(T, 3), 'kind': 'call', 'who': who}); SECTIONS.append({'t': round(T + 2 * BAR, 3), 'kind': 'answer', 'who': who})
        for b in range(2):
            pat = DRUMCALL[who][b]; pitches = DRUMANS[who][b].split(); pi = 0
            for k, ch in enumerate(pat):
                if ch == '.': continue
                tt = T + b * BAR + k * E8; acc = ch == 'X'
                if who == 'snare': hit('snareA' if acc else 'snare', tt, 0.95); hit('snare2', tt, 0.6); hit('snareG', tt + E8 / 2, 0.4)
                elif who == 'bd': hit('bdA', tt, 1.0); hit('surdoO', tt, 0.8)
                elif who == 'cym': hit('cym', tt, 0.9)
                else: hit('snareA', tt, 0.9); hit('tenH' if k % 2 else 'tenL', tt, 0.9); (hit('bdA', tt, 0.9) if k % 2 == 0 else hit('surdoO', tt, 0.8)); (hit('cym', tt, 0.7) if k in (0, 3) else None)
                # Jacques answers two bars later with the same rhythm
                ta = T + 2 * BAR + b * BAR + k * E8; m = nm(pitches[pi % len(pitches)]); pi += 1
                play('violin', ta, m, E8 * 0.8, 0.95, art='stac', bus='violin')
                CHART.append({'t': round(ta, 4), 'd': round(E8, 4), 'm': m, 'who': who})
            # the tenors, tambourine and surdo keep a quiet carpet under the soloist's call
            for k in range(8):
                tt = T + b * BAR + k * E8
                if k % 2 == 0: hit('tamb', tt, 0.35)
                if k in (2, 6): hit('surdo', tt, 0.5)
                if who != 'all' and k in (1, 5): hit('tenL', tt, 0.35)
        bass(T, DUET_CH, 0, 'oompah', 0.6)
        for b in range(2):   # under the answer: a light pulse from the whole line
            for k in range(8):
                tt = T + 2 * BAR + b * BAR + k * E8
                if k in (0, 4): hit('bd', tt, 0.38)
                if k in (2, 6): hit('rim', tt, 0.35); hit('surdo', tt, 0.3)
                hit('tambS' if k % 2 else 'tamb', tt, 0.2)
                if x == 3 and k in (0, 3, 6): hit('cow', tt, 0.4)
        if x == 3:   # into the band call: a big unison fill from the whole drum line
            for k in range(8): tt = T + 4 * BAR - BEAT * 2 + k * (BEAT / 4); hit('snareA', tt, 0.6 + 0.05 * k); hit('tenH' if k % 2 else 'tenL', tt, 0.6 + 0.05 * k)
# the whole band calls, Jacques answers: the climax before the key change
BANDCALL = [('F4:1 Bb4:1 Bb4:1 C5:1 D5:2 Bb4:2', 'C5:1 C5:1 D5:1 C5:1 A4:2 F4:2', 'D6:1 D6:1 F6:1 D6:1 C6:2 Bb5:2', 'C6:1 C6:1 D6:1 C6:1 A5:2 F5:2'),
            ('F5:3 F5:1 G5:1 F5:1 Eb5:1 D5:1', 'Eb5:3 Eb5:1 F5:1 Eb5:1 D5:1 C5:1', 'Bb5:1 D6:1 F6:2 Eb6:1 D6:1 C6:2', 'D6:1 C6:1 Bb5:1 A5:1 Bb5:4')]
BANDCALL_CH = [['Bb', 'Bb', 'F', 'F', 'Bb', 'Bb', 'F', 'F'], ['Bb', 'Bb', 'Cm', 'F', 'Bb', 'Eb', 'F', 'Bb']]
def band_call(t0):
    SECTIONS.append({'t': round(t0, 3), 'kind': 'duet', 'who': 'band', 'bars': 8})
    for x, (c1, c2, a1, a2) in enumerate(BANDCALL):
        T = t0 + x * 4 * BAR; SECTIONS.append({'t': round(T, 3), 'kind': 'call', 'who': 'band'}); SECTIONS.append({'t': round(T + 2 * BAR, 3), 'kind': 'answer', 'who': 'band'})
        for inst, tr, v in (('trumpet', 0, 0.9), ('sax', -12, 0.8), ('clarinet', 12, 0.65), ('trombone', -12, 0.75), ('horn', -12, 0.6)): phrase(inst, T, c1, v, tr); phrase(inst, T + BAR, c2, v, tr)
        phrase('trumpet2', T, harmonize(c1, 0), 0.8); phrase('trumpet2', T + BAR, harmonize(c2, 0), 0.8)
        horns(T + 2 * BAR, BANDCALL_CH[x][4:], 0, 0.35)
        phrase('violin', T + 2 * BAR, a1, 0.9, bus='violin', player=True, who='band'); phrase('violin', T + 3 * BAR, a2, 0.9, bus='violin', player=True, who='band')
        bass(T, BANDCALL_CH[x], 0, 'walk', 0.85); stabs(T + 2 * BAR, BANDCALL_CH[x][4:], 0, 0.45, ('trombone', 'sax')); groove(T, 4, 1.0, full=True)
# ------------------------------------------------------------------ the form
t = 0.0
SECTIONS.append({'t': 0, 'kind': 'intro', 'who': 'drums'}); cadence(t, 4); t += 4 * BAR
SECTIONS.append({'t': round(t, 3), 'kind': 'listen', 'who': 'band'}); tutti(t); t += 8 * BAR
for who in ('trumpet', 'trombone'): duet(t, who); t += 8 * BAR
SECTIONS.append({'t': round(t, 3), 'kind': 'tutti', 'who': 'band'}); tutti(t, violin=True, who='tutti', claps=True); t += 8 * BAR
for who in ('sax', 'clarinet', 'tuba'): duet(t, who); t += 8 * BAR
drum_section(t); t += 16 * BAR
band_call(t); t += 8 * BAR
# build and key change: F7 to G7, a snare crescendo, then the theme a tone up with everyone
SECTIONS.append({'t': round(t, 3), 'kind': 'build', 'who': 'band'})
for i, (c, tr) in enumerate([('F7', 0), ('F7', 0), ('G7', 0), ('G7', 0)]):
    T = t + i * 2 * BEAT
    for inst, oc, ci in (('trumpet', 12, (i + 1) % 3), ('trumpet2', 12, i % 3), ('horn', 12, (i + 2) % 3), ('sax', 0, (i + 1) % 3), ('trombone', 0, i % 3), ('btrombone', 0, 0), ('clarinet', 24, (i + 1) % 3)): play(inst, T, CH[c][ci] + oc, 2 * BEAT * 0.9, 0.75 + i * 0.06)
    play('tuba', T, CH[c][0] - 12, 2 * BEAT * 0.9, 0.9)
for k in range(32): hit('snare', t + k * (2 * BAR / 32), 0.35 + 0.6 * k / 32); (hit('tenH' if k % 4 == 0 else 'tenL', t + k * (2 * BAR / 32), 0.3 + 0.5 * k / 32) if k % 2 == 0 else None)
hit('bdA', t + 2 * BAR - BEAT, 1.0); t += 2 * BAR
SECTIONS.append({'t': round(t, 3), 'kind': 'tutti', 'who': 'final'}); tutti(t, tr=2, violin=True, who='final', level=1.08, clar_up=True, claps=True); t += 8 * BAR
# tag: the last two bars again, then the final chord with a cymbal and a roll
SECTIONS.append({'t': round(t, 3), 'kind': 'tag', 'who': 'band'})
for i, bar in enumerate(THEME[6:8]):
    T = t + i * BAR
    for inst, tr, v in (('trumpet', 2, 0.9), ('sax', -10, 0.8), ('clarinet', 14, 0.65), ('horn', -10, 0.6)): phrase(inst, T, bar, v, tr)
    phrase('trumpet2', T, harmonize(bar, 0), 0.8, 2)
    phrase('violin', T, bar, 0.9, 14, bus='violin', player=True, who='final')
bass(t, ['C', 'G7', 'C', 'C'], 0, 'walk', 0.9); groove(t, 2, 1.1, fill=False, full=True, claps=True); t += 2 * BAR
END = t
for inst, m, v in (('trumpet', 84, 0.95), ('trumpet2', 79, 0.9), ('horn', 76, 0.85), ('horn2', 72, 0.8), ('sax', 55, 0.85), ('trombone', 64, 0.85), ('btrombone', 48, 0.9), ('clarinet', 79, 0.8), ('tuba', 36, 1.0)): play(inst, t, m, 2.6, v, art='sus')
play('violin', t, 84, 2.6, 0.95, art='sus', bus='violin'); CHART.append({'t': round(t, 4), 'd': 2.6, 'm': 84, 'who': 'final'})
hit('cym', t, 1.0); hit('bdA', t, 1.0)
for k in range(24): hit('snare', t + k * 0.06, 0.4 + 0.02 * k); (hit('tenL', t + k * 0.06, 0.4) if k % 3 == 0 else None)
hit('surdoO', t, 1.0); hit('surdoO', t + 1.6, 1.0)
hit('cym', t + 1.6, 0.9); hit('bdA', t + 1.6, 1.0); t += 3.6
TOTAL = t
# ------------------------------------------------------------------ space, glue and the files
def reverb(x, sec=1.4, wet=0.14):
    n = int(sec * SR); tt = np.arange(n) / SR; ir = np.random.randn(n, 2).astype(np.float32) * np.exp(-tt / (sec / 6.5))[:, None]; ir[:int(0.012 * SR)] = 0
    ir /= np.sqrt((ir ** 2).sum(0)); y = np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)
    return x + wet * y
N = int(TOTAL * SR)
for k in BUS: BUS[k] = reverb(BUS[k][:N], wet=0.16 if k == 'band' else 0.2)
os.makedirs('out', exist_ok=True)
for k in BUS: sf.write('out/raw_%s.wav' % k, BUS[k], SR, subtype='FLOAT')
CHART.sort(key=lambda n: n['t'])
json.dump({'bpm': BPM, 'beat': BEAT, 'end': round(TOTAL, 3), 'sections': SECTIONS, 'notes': CHART}, open('out/chart.json', 'w'))
json.dump({'log': LOG, 'chords': CHORDLOG}, open('out/log.json', 'w'))
print('length %.1f s, %d player notes, %d sections' % (TOTAL, len(CHART), len(SECTIONS)))
