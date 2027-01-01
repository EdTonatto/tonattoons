"""Trilha instrumental original procedural: pulso mecânico leve em 108 BPM."""
import json, sys, wave
import numpy as np
SR=44100
BPM=108
total=float(sys.argv[1])
n=int(total*SR)
x=np.zeros(n+SR*4)
beat=60/BPM
rng=np.random.default_rng(421)
def add(start,y):
    i=max(0,int(start*SR))
    m=min(len(y),len(x)-i)
    if m>0:x[i:i+m]+=y[:m]
def tone(start,midi,dur,vol,decay=2,attack=.018):
    t=np.arange(int(dur*SR))/SR
    f=440*2**((midi-69)/12)
    y=np.sin(2*np.pi*f*t)+.14*np.sin(4*np.pi*f*t)
    env=np.minimum(t/attack,1)*np.maximum(0,np.minimum((dur-t)/.08,1))*np.exp(-decay*t)
    add(start,y*env*vol)
def click(start,vol):
    t=np.arange(int(.11*SR))/SR
    add(start,vol*(.55*np.sin(2*np.pi*920*t)+rng.normal(0,.25,len(t)))*np.exp(-65*t)*np.minimum(1,t/.005))
def water(start,dur,vol):
    t=np.arange(int(dur*SR))/SR
    q=rng.normal(0,1,len(t));q=np.diff(q,prepend=0)
    add(start,q*vol*np.minimum(t/.13,1)*np.maximum(0,np.minimum((dur-t)/.3,1)))
with open('tempos_cenas.json',encoding='utf8') as f: begins=json.load(f)['inicio']
chords=[[45,57,60,64],[48,55,59,62],[50,57,60,65],[43,55,59,62]]
t=0; idx=0
while t<total:
    chord=chords[(idx//4)%4]
    tone(t,chord[0],beat*.85,.09,4)
    if idx%2==0:
        for m in chord[1:]:tone(t,m,beat*1.9,.022,1.2,.12)
    if t>5:
        click(t,.026 if idx%2==0 else .015)
        if idx%4 in (1,3):tone(t+beat*.5,chord[1+(idx//2)%3]+12,beat*.48,.038,7)
    idx+=1;t=idx*beat
for scene in ('02','05','11','12'):
    if scene in begins:
        st=float(begins[scene]);end=float(begins.get(f'{int(scene)+1:02}',total))
        water(st+.12*(end-st),.65*(end-st),.008)
for scene,frac in [('01',.53),('09',.66),('13',.46)]:
    if scene in begins:
        st=float(begins[scene]);end=float(begins.get(f'{int(scene)+1:02}',total));click(st+frac*(end-st),.09)
x=x[:n];t=np.arange(n)/SR
if '14' in begins:
    a=float(begins['14'])
    x*=1-.85*np.maximum(0,1-np.abs(t-a)/.32)
x*=np.minimum(1,t/.35)*np.minimum(1,(total-t)/.8)
peak=max(.01,np.max(np.abs(x)));x*=.28/peak
with wave.open('trilha.wav','wb') as w:
    w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
