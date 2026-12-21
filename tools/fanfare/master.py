# loudness to the game's level (about -15 LUFS integrated), one gain for both stems, a soft clip on the peaks
import numpy as np, soundfile as sf, subprocess, re
b, sr = sf.read('out/raw_band.wav', dtype='float32'); v, _ = sf.read('out/raw_violin.wav', dtype='float32'); mix = b + v
sf.write('/tmp/_m.wav', mix / np.abs(mix).max() * 0.5, sr, subtype='FLOAT')
o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', '/tmp/_m.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1]); g = 0.5 / np.abs(mix).max() * 10 ** ((-15.0 - I) / 20)
soft = lambda x: np.tanh(x * 1.15) / 1.15
for name, x in (('band', b), ('violin', v), ('mix', mix)): sf.write('out/%s.wav' % name, soft(x * g), sr, subtype='PCM_16')
print('gain %.2f dB' % (20 * np.log10(g)))
