"""Six short instrumental scores. No commercial tracks or sound libraries."""
import numpy as np
import wave
SR=48000
sec=10
beat=.625
tau=2*np.pi
for i in range(6):
    rng=np.random.default_rng(7347+i)
    out=np.zeros((SR*sec,2))
    group=i//2
    night=i%2
    def add(at,sig,amp=.1,pos=0):
        j=round(at*SR)
        stop=min(j+len(sig),len(out))
        if j<0 or stop<=j:return
        out[j:stop,0]+=amp*sig[:stop-j]*np.sqrt(1.-pos)
        out[j:stop,1]+=amp*sig[:stop-j]*np.sqrt(1.+pos)
    def times(dur):return np.arange(round(SR*dur))/SR
    def freq(k):return 440*2**((k-69)/12)
    def note(at,k,dur,vol,kind='bell',pan=0):
        t=times(dur)
        a=tau*t*freq(k)
        decay=np.maximum(0,1-t/dur)
        if kind=='bell':
            y=np.sin(a+.65*np.sin(a*2.002)*np.exp(-t*9))+.12*np.sin(a*3.004)
            y*=np.minimum(t/.008,1)*np.exp(-3*t/dur)*decay**.55
        elif kind=='soft':
            y=(np.sin(a)+np.sin(a*1.004)*.65+.28*np.sin(2*a)+.2*np.sin(a*.998))
            y*=np.minimum(t/.092,1)*np.sin(np.pi*t/dur)**.7
        else:
            y=(np.sin(a)+.31*np.sin(2*a)*np.exp(-7*t)+.11*np.sin(3*a))
            y*=np.minimum(t/.014,1)*decay**.55*np.exp(-1.95*t)
        add(at,y,vol,pan)
    def perc(at,typ,vol):
        t=times(.36)
        n=rng.normal(0,1,len(t))
        if typ=='kick':
            y=np.sin(tau*(50*t+2.57*(1-np.exp(-t*40))))*np.exp(-t*16)
            add(at,y*np.minimum(t*500,1),vol)
        if typ=='clap':
            env=np.exp(-t*24)+.65*np.exp(-np.abs(t-.014)*87)+.5*np.exp(-np.abs(t-.031)*130)
            f=np.convolve(n,[.3,.21,.23,.11,-.13,-.23,-.24,-.22],mode='same')
            add(at,f*env*np.minimum(t*1800,1),vol)
        if typ=='hat':
            add(at,np.diff(n)*np.exp(-t[:-1]*63),vol,.20)
        if typ=='pop':
            y=np.sin(tau*(410*t+1.78*(np.exp(-48*t)-1)))*np.exp(-t*28)*np.minimum(t/.006,1)
            add(at,y,vol,-.32)
    roots=[[53,48,50,46],[50,46,53,48],[51,46,48,44],[42,45,40,38],[50,47,43,45],[48,44,41,43]][i]
    minor=[[0,0,1,0],[1,0,0,0],[0,0,1,0],[1,0,0,0],[0,1,0,0],[1,0,1,0]][i]
    for bar,(root,m) in enumerate(zip(roots,minor)):
        st=bar*2.5
        chord=[0,4-m,7,11-m,14]
        for j,noteid in enumerate(chord):
            note(st+j*.021,root+noteid,2.48,.047 if group!=2 else .065,'soft',.55*(1 if j%2==0 else -1))
        note(st,root-12,1.22,.21 if group!=2 else .12,'bass')
        if group!=2:
            for sub in (1.5,2.5,3.25):
                note(st+beat*sub,root-12+(7 if sub==2.5 else 0),.39,.147,'bass')
            for sub in (0,2.,2.75) if group==0 else (0.,1.,2.,3.):
                perc(st+beat*sub,'kick',.43)
            for sub in (1,3):
                perc(st+beat*sub,'clap',.081)
            for sub in range(8):
                perc(st+beat*(sub*.5+.004+.022*(sub%2)),'hat',.018 if sub%2==0 else .028)
            if group==0:perc(st+beat*.75,'pop',.125)
        else:
            perc(st+.001,'kick',.102)
            note(st+1.22,root-5,1.23,.082,'bass')
        pat=([2,4,1,3,2,4,0,3] if night==0 else [4,1,3,2,4,3,1,2])
        for j in range(8):
            if group==2 and j not in [0,3,5]:continue
            if group==0 and j in [1,4]:continue
            if bar==3 and j>4: continue
            pitch=root+12+chord[pat[(j+2*bar)%8]]
            when=st+j*beat*.5+.023*(j%2)
            note(when,pitch,1.85 if group==2 else .48,.132 if group!=1 else .101,'bell',-.5+.15*j)
            note(when+beat*.75,pitch,.88,.035,'bell',.65-.16*j)
        if bar>0:
            noise=rng.normal(0,1,len(times(.35)))
            smooth=np.convolve(noise,np.ones(22)/22,mode='same')
            add(st-.22,smooth*np.sin(np.pi*times(.35)/.35)**2,.1)
    T=times(10)
    for delay,level in [(.188,.095),(.376,.06),(.71,.04)]:
        N=int(delay*SR)
        out[N:]+=out[:-N,::-1]*level
    out*=np.minimum(1,T[:,None]/.016)*np.minimum(1,(10-T[:,None])/.39)
    out=np.tanh(out*1.25)
    out*=min(.84/np.max(abs(out)),.146/np.mean(out**2)**.5)
    with wave.open('film/beat-%d.wav'%i,'wb') as f:
        f.setparams((2,2,SR,len(out),'NONE','not compressed'))
        f.writeframes((out*32767).astype('<i2').tobytes())
