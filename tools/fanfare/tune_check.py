import numpy as np
src = open('fanfare.py').read().split('# ------------------------------------------------------------------ the form')[0]
exec(src)
def f0(y):
    y = y[int(0.08 * SR):int(0.40 * SR)].mean(1); y = y - y.mean(); n = len(y)
    X = np.fft.rfft(y * np.hanning(n), 8 * n); f = np.fft.rfftfreq(8 * n, 1 / SR); mag = np.abs(X)
    # harmonic product spectrum for a robust fundamental
    hps = mag.copy()
    for k in (2, 3): hps[:len(mag) // k] *= mag[::k][:len(mag) // k]
    lo = np.searchsorted(f, 40); i = lo + np.argmax(hps[lo:len(mag) // 3]); return f[i]
for inst, notes, art in [('trumpet', [58, 65, 70, 77, 82, 89], 'sus'), ('trumpet', [65, 77], 'stac'), ('trombone', [46, 53, 58, 63], 'sus'), ('tuba', [34, 41, 46, 50], 'sus'), ('clarinet', [70, 77, 84, 89], 'sus'),
                          ('sax', [53, 58, 65, 70], 'sus'), ('sax', [58, 65], 'stac'), ('violin', [77, 82, 89, 94], 'sus'), ('violin', [77, 82, 89], 'stac'), ('violin', [70, 77, 84], 'pizz')]:
    out = []
    for m in notes:
        for k in BUS: BUS[k][:] = 0
        play(inst, 0.1, m, 0.6, 0.8, art=art, bus='band', hum=False)
        hz = f0(BUS['band'][int(0.1 * SR):]); c = 1200 * np.log2(hz / (440 * 2 ** ((m - 69) / 12)))
        out.append('%d:%+.0fc' % (m, c))
    print(inst, art, ' '.join(out))
print('--- autocorrelation, longer window')
def f0b(y):
    y = y[int(0.1 * SR):int(0.9 * SR)].mean(1); y = y - y.mean(); n = len(y); X = np.fft.rfft(y, 2 * n); ac = np.fft.irfft(X * np.conj(X))[:n]
    lo, hi = int(SR / 2500), int(SR / 30); pk = ac[lo:hi]; idx = np.where(pk >= 0.88 * pk.max())[0]; k = lo + idx[0]
    while k + 1 < hi and ac[k + 1] > ac[k]: k += 1
    a, b, c = ac[k - 1], ac[k], ac[k + 1]; k = k + 0.5 * (a - c) / (a - 2 * b + c); return SR / k
for inst, m, art in [('trumpet', 58, 'sus'), ('trumpet', 70, 'sus'), ('trombone', 46, 'sus'), ('tuba', 34, 'sus'), ('clarinet', 89, 'sus'), ('clarinet', 86, 'sus'), ('violin', 77, 'sus'), ('violin', 89, 'sus'), ('violin', 84, 'sus')]:
    for k in BUS: BUS[k][:] = 0
    play(inst, 0.1, m, 1.0, 0.8, art=art, bus='band', hum=False); hz = f0b(BUS['band'][int(0.1 * SR):]); print(inst, m, '%+.0fc' % (1200 * np.log2(hz / (440 * 2 ** ((m - 69) / 12)))), [s for s in KITS[inst].Z[art] if abs(s[0]-m)<=2][:2])
