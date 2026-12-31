"""Original instrumental bed; no extracted or recreated song material."""
import sys,wave,numpy as np
sr=44100; d=float(sys.argv[1]); n=int(d*sr); x=np.zeros(n+sr*5); rng=np.random.default_rng(197)
def tone(start,m,dur,amp,kind):
 t=np.arange(int(sr*dur))/sr; f=440*2**((m-69)/12); phase=2*np.pi*f*t
 if kind=='pad':
  y=(np.sin(phase)+.22*np.sin(phase*2)+.15*np.sin(phase*1.003))*np.minimum(1,t/.6)*np.minimum(1,(dur-t)/.85)
 else:
  y=(np.sin(phase)+.17*np.sin(phase*3)*np.exp(-t*9))*np.exp(-t*4)*np.minimum(1,t/.012)
 i=int(start*sr);e=min(len(x),i+len(y))
 if e>i:x[i:e]+=amp*y[:e-i]
# Slow 3/4, sparse instrument voicings; written specifically for spoken narration.
chords=[[43,55,62,69],[46,58,65,72],[48,55,63,70],[45,57,64,71],[41,53,60,67],[43,55,60,65]]
beat=60/83
for j,start in enumerate(np.arange(0,d,3*beat)):
 c=chords[j%len(chords)]
 for m in c[1:]:tone(start,m,3*beat+.7,.038,'pad')
 tone(start,c[0],1.35,.11,'pluck')
 for off,idx in [(0.8,2),(1.8,1)]:
  if rng.random()>.16:tone(start+off*beat,c[idx]+12,1.15,.055,'pluck')
for delay in (.19,.37):
 k=int(sr*delay);x[k:]+=.16*x[:-k]
x=x[:n];t=np.arange(n)/sr;x*=np.minimum(1,t/.8)*np.minimum(1,(d-t)/2.4)
x*=.45/max(1e-6,np.abs(x).max())
with wave.open('trilha.wav','wb') as w:
 w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes())
