import numpy as np, soundfile as sf, json, scipy.signal as S
D='/home/claude/fanfare/out/'
x,sr=sf.read(D+'mix.wav'); b,_=sf.read(D+'band.wav'); v,_=sf.read(D+'violin.wav'); ch=json.load(open(D+'chart.json'))
def rms(y,t0,t1): s=y[int(t0*sr):int(t1*sr)]; return 20*np.log10(np.sqrt((s**2).mean())+1e-9)
secs2=[s for s in ch['sections'] if s['kind'] in ('intro','listen','duet','tutti','build','tag')]
for i,s in enumerate(secs2):
    t1=secs2[i+1]['t'] if i+1<len(secs2) else ch['end']
    print('%6.1f %-7s %-9s mix %5.1f band %5.1f vio %5.1f'%(s['t'],s['kind'],s['who'],rms(x,s['t'],t1),rms(b,s['t'],t1),rms(v,s['t'],t1)))
print('peak',np.abs(x).max(),'notes',len(ch['notes']))
env=np.abs(v).mean(1); e=S.lfilter([1],[1,-0.99],env); late=[]
for n in ch['notes']:
    i=int(n['t']*sr); w=e[i-int(0.03*sr):i+int(0.08*sr)]; d=np.diff(w); late.append((np.argmax(d)-int(0.03*sr))/sr*1000)
late=np.array(late); print('violin onset vs chart ms: median %.1f p95 %.1f max %.1f'%(np.median(late),np.percentile(np.abs(late),95),np.abs(late).max()))
