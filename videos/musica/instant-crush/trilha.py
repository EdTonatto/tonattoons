import numpy as np,json,wave,sys
sr=44100;R=json.load(open('roteiro.json'));D=float(sys.argv[1]);n=int(D*sr);x=np.zeros(n+sr*6);r=np.random.default_rng(4)
f=lambda m:440*2**((m-69)/12)
def som(t0,m,d,a,tipo):
    k=int(d*sr);t=np.arange(k)/sr
    if tipo=='pad': y=sum(np.sin(2*np.pi*f(m)*(1+e)*t+i)/(1) for i,e in enumerate((-.002,0,.0023)))+.25*np.sin(4*np.pi*f(m)*t);env=np.minimum(1,t/1.2)*np.minimum(1,(d-t)/1.4)
    else: y=np.sin(2*np.pi*f(m)*t)+.3*np.sin(6.0*np.pi*f(m)*t)*np.exp(-t*9);env=np.exp(-t*3.2)*np.minimum(1,t/.004)
    i=int(t0*sr);y=y*env*a;e=min(len(x)-i,k)
    if e>0:x[i:i+e]+=y[:e]
b=60/76;ac=[[48,55,64,71],[45,52,60,67],[41,48,57,64],[43,50,59,62]];pat=[0,2,1,3,2,1,3,2];t=0;c=0
while t<D-1:
    A=ac[c%4]
    for m in A:som(t,m,4*b+1.4,.05,'pad')
    if c>0:
        for i,p in enumerate(pat):
            if r.random()<.82:som(t+i*b/2,A[p]+12+(12 if r.random()<.2 else 0),1.6,.085,'pl')
    t+=4*b;c+=1
for a in(.31,.47):
    k=int(a*sr);x[k:]+=.28*x[:-k]
x=x[:n];x*=np.minimum(1,np.arange(n)/sr/1)*np.minimum(1,(n-np.arange(n))/sr/2.5);x=x/np.abs(x).max()*.5
w=wave.open('trilha.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes())
