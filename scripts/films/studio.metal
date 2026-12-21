#include <metal_stdlib>
using namespace metal;
typedef float2 V2; typedef float3 V;
constant float pi=3.14159265359;
constant float tau=6.28318530718;
float sat(float f){return saturate(f);}
float sq(float x){return x*x;}
float gauss(float x){return exp(-x*x);}
float hash(V2 a) { V h=fract(a.xyx * V(.1031,.1030,.0973)); h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
V2 rot(V2 v,float a){return V2(v.x*cos(a)-v.y*sin(a),v.y*cos(a)+v.x*sin(a));}
V rot3(V v,V angle){
    v.xy=rot(v.xy,-angle.z);v.yz=rot(v.yz,-angle.x);v.xz=rot(v.xz,-angle.y);return v;
}
V unrot3(V v,V angle){
    v.xz=rot(v.xz,angle.y);v.yz=rot(v.yz,angle.x);v.xy=rot(v.xy,angle.z);return v;
}
float box2(V2 p,V2 b,float k){
  V2 q=abs(p)-b+k;
  return length(max(q,0.0))+min(max(q.x,q.y),0.0)-k;
}
float rbox(V p,V b,float k){
  V q=abs(p)-b+k;
  return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0)-k;
}
float cyl(V p,float r,float h,float k){
    V2 q=V2(length(p.xz),abs(p.y))-V2(r,h)+k;
    return length(max(q,0.0))+min(max(q.x,q.y),0.0)-k;
}
float ring(V p,float r,float t){return length(V2(length(p.xz)-r,p.y))-t;}
V2 hit(V2 a,float d,float mat){return d<a.x?V2(d,mat):a;}
float profile(float y){return .535-.075*smoothstep(1.063,1.237,y)-.055*smoothstep(1.10,1.223,-y);}
V2 can(V p) {
    float ay=abs(p.y),r=length(p.xz);
    V2 z=V2(max((r-profile(p.y))*.87,ay-1.229),1);
    if(ay>0.59){
        z=hit(z,length(V2(r-.455,p.y-1.239))-.023,2);
        z=hit(z,length(V2(r-.455,p.y+1.220))-.026,2);
        z=hit(z,length(V2(r-.390,p.y-1.230))-.010,3);
        z=hit(z,cyl(p-V(0,1.229,0),.448,.005,.002),3);
        V tab=p-V(0,1.244,-.057);
        float d=max(box2(tab.xz,V2(.087,.164),.065),abs(tab.y)-.009);
        float hole=box2(tab.xz+V2(0,.052),V2(.059,.070),.047);
        z=hit(z,max(d,-hole)-.002,2);
        z=hit(z,cyl(tab-V(0,.012,.079),.027,.011,.007),3);
        z=hit(z,max(abs(length(V2(p.x*1.18,p.z-.187))-.139)-.004,abs(p.y-1.235)-.001),9);
    }
    return z;
}
V ear(V p){V a=V(abs(p.x)-.764,p.y+.48,p.z);a.xy=rot(a.xy,.244);a.yz=rot(a.yz,.11);return a;}
V2 phones(V p) {
    V a=ear(p);
    float r=length(V2(a.y,a.z*1.223));
    float k=length(V2(abs(p.x),max(p.y-.24,0.)));
    V2 z=V2(box2(V2(k-.950,p.z),V2(.044,.143),.034),4);
    z.x=max(z.x,.13-p.y);
    z=hit(z,max(box2(V2(k-.908,p.z),V2(.064,.125),.048),.57-p.y),5);
    z=hit(z,max(box2(V2(k-.946,p.z),V2(.049,.148),.032),abs(p.y-.575)-.022),2);
    z=hit(z,max(box2(V2(k-.949,p.z),V2(.049,.144),.035),abs(p.y-.154)-.033),7);
    V bridge=V(abs(p.x)-.95,p.y-.079,p.z);
    z=hit(z,cyl(bridge,.043,.165,.022),2);
    z=hit(z,cyl(bridge,.071,.06,.023),7);
    float cup=length(V2(r-.353,a.x+.15))-.133;
    z=hit(z,cup*.81,5);
    z=hit(z,box2(V2(r,a.x+.06),V2(.39,.033),.018)*.81,8);
    z=hit(z,box2(V2(r,a.x+.008),V2(.483,.046),.028)*.81,7);
    z=hit(z,box2(V2(r,a.x-.117),V2(.501,.117),.101)*.81,4);
    z=hit(z,box2(V2(r,a.x-.228),V2(.340,.015),.012)*.81,6);
    z=hit(z,length(V2(r-.355,a.x-.228))-.0075,2);
    z=hit(z,length(V2(r-.468,a.x+.055))-.012,2);
    z=hit(z,length(V2(r-.307,a.x-.244))-.002,7);
    z=hit(z,cyl(a-V(.127,.473,.007),.081,.054,.015),2);
    if (p.x>0.) {
        z=hit(z,rbox(a-V(.143,-.478,0),V(.031,.025,.078),.018),7);
        z=hit(z,length(a-V(.165,-.446,.105))-.020,11);
    }
    return z;
}
V2 perfume(V p) {
    V b=p+V(0,.36,0);
    V2 z=V2(rbox(b,V(.738,.795,.392),.122),12);
    z=hit(z,rbox(b-V(0,.018,.392),V(.445,.421,.004),.003),13);
    z=hit(z,cyl(p-V(0,.440,0),.244,.057,.030),12);
    z=hit(z,cyl(p-V(0,.540,0),.185,.106,.017),14);
    z=hit(z,cyl(p-V(0,.590,0),.251,.015,.010),14);
    z=hit(z,cyl(p-V(0,.829,0),.350,.228,.041),15);
    z=hit(z,cyl(p-V(0,.639,0),.352,.016,.008),14);
    z=hit(z,cyl(p-V(0,1.056,0),.226,.006,.004),14);
    return z;
}
V2 scene(V p, int type) {
    if(type==0) return can(p);
    if(type==1) return phones(p);
    return perfume(p);
}
V normalAt(V p,int type){
    V2 e=V2(.00072,0.);
    return normalize(V(scene(p+e.xyy,type).x-scene(p-e.xyy,type).x,scene(p+e.yxy,type).x-scene(p-e.yxy,type).x,scene(p+e.yyx,type).x-scene(p-e.yyx,type).x));
}
float volumeShadow(V p,V n,int type){
    float occ=0.,s=1.;
    for(int j=0;j<5;j++){float h=.015+.048*float(j);occ+=s*sat(1.-scene(p+n*h,type).x/h);s*=.68;}
    return clamp(1.-.34*occ,.22,1.);
}
V studioMap(V q,float time, V tint){
    float x=atan2(q.x,q.z), y=q.y, a=x+.31*sin(.9*time);
    float grad=.13+.17*smoothstep(-.6,.96,y);
    V c=V(grad)*mix(V(1.),tint,.32);
    float t=gauss((a+1.15)*2.6)*gauss((y-.34)*1.25);
    float b=gauss((a-1.83)*4.4)*gauss(y*1.8);
    float c1=gauss((abs(a+.24)-1.10)*42.)*gauss(y*1.4);
    float edge=smoothstep(2.56,2.945,abs(x))*gauss((y-.22)*1.72);
    c+=V(1.0,.98,.96)*t*1.04+mix(tint,V(1.),.67)*b*.98;
    c+=V(1.18)*gauss((y-.84)*6.)*.8;
    c+=V(.88,.93,1.)*c1*.54;
    c+=mix(tint,V(1.),.30)*edge*1.25;
    c+=V(.99,.92,.85)*gauss((y+.69)*10.)*.41;
    c+=V(.55)*gauss((a-.04)*7.)*smoothstep(.04,.58,y);
    return c;
}
float ink(texture2d<float> tex, V2 uv){
    constexpr sampler linearClamp(coord::normalized, address::clamp_to_zero, filter::linear);
    return tex.sample(linearClamp,uv,level(0)).r;
}
float slices(V2 uv,thread V& albedo){
    float dist=length(uv);
    float a=atan2(uv.x,uv.y);
    float noise=hash(floor(uv*110.));
    float l=abs(sin(5.*a)*dist);
    V fruit=mix(V(1.,.55,.33),V(1.,.24,.195),.5+.33*cos(floor(a*5./pi)*5.)+.17*noise);
    fruit+=.05*sin((a+dist*.05)*100.)*sin(l*90.);
    fruit=mix(fruit,V(1.,.91,.75),sat(1.-smoothstep(.011,.023,l)+smoothstep(.846,.87,dist)));
    fruit=mix(fruit,V(1.,.61,.11),smoothstep(.93,.948,dist));
    albedo=mix(albedo,fruit,1.-smoothstep(.994,1.001,dist));
    return dist;
}
V2 dewdrop(V2 uv,float f,float amount){
   V2 pt=uv*f;
   V2 tile=floor(pt);
   float h=hash(tile+41.);
   if(h>amount)return V2(0.);
   V2 xy=fract(pt)-.5+(V2(hash(tile+15.),hash(tile+96.))-.5)*.49;
   float r=mix(.047,.23,sq(hash(tile+5.)));
   float rr=length(xy)/r;
   return xy/max(r,.001)*(1.-smoothstep(.55,1.01,rr));
}
V shade(V p,V d,V n,V ang,float mat,int type,bool night,float t,V tint,texture2d<float> letters) {
    V base=V(.78);
    float shine=.13, metal=0., ao=1.;
    float grain=hash(floor((p.xy+p.z*.17)*590.))-.5;
    float a=atan2(p.x,p.z), y=p.y;
    V view=-d;
    if(mat==1.){
        V2 uv=V2(.5+a/2.47,.5-y/2.10);
        float band=sin(1.36*a-1.*y+.20);
        base=mix(V(.985,.213,.087),V(1.,.572,.127),smoothstep(-1.0,.93,-y+.14*cos(2.*a)));
        base=mix(base,V(1.,.296,.275),1.-smoothstep(-.16,-.154,y-.125*sin(2.*a+.3)));
        base=mix(base,V(1.,.716,.079),1.-smoothstep(-.83,-.82,y-.3*cos(a-.69)));
        if(abs(a)<1.75){
            V2 citrus=V2((a-.27)*.535,y+.58)/.39;
            slices(citrus,base);
            base=mix(base,V(.96,.125,.101),.93*(1.-smoothstep(-.772,-.765,y+.04*sin(3.*a))));
            base=mix(base,y>.15||abs(y)>.75?V(1.,.993,.869):V(.302,.073,.116),ink(letters,uv));
        }
        else{
            float stripe=step(.5,fract(a*31.3))*step(abs(y+.49),.17)*step(abs(a-2.59),.34);
            float print=step(.72,fract(y*33.4))*step(abs(y-.36),.41)*step(abs(a-2.43),.61);
            base=mix(base,V(.94,.89,.79),max(stripe,print));
        }
        float rim=smoothstep(1.172,1.232,abs(y));
        base=mix(base,V(.78,.79,.84),rim);
        base+=.026*grain;
        V2 bead=dewdrop(V2(a*.53,y)+22.,8.,.61)+dewdrop(V2(a*.53,y)+11.,18.,.36);
        float wet=smoothstep(.07,.44,length(bead));
        V bn=V(bead.x*cos(a),bead.y,-bead.x*sin(a));
        n=normalize(n+bn*.77);
        base*=1.-wet*.14;
        shine=.19+wet*.64;
        metal=.13+.72*rim;
    }else if(mat==2. || mat==3. || mat==14.){
        base=mat==14.?V(1.,.793,.474):(mat==3.?V(.58,.62,.68):V(.87,.881,.897));
        base+=.03*grain;
        shine=mat==3.?.42:.83; metal=mat==3.?.64:.87;
    }else if(mat==9.)return V(.07,.046,.039);
    else if(mat==11.) return V(.46,1.,.83);
    else if(type==1) {
        V localP=ear(p);
        V2 q=localP.zy;
        float s=length(V2(q.x*1.223,q.y));
        float b=atan2(q.y,q.x);
        ao=volumeShadow(p,n,type);
        if(mat==4.||mat==6.){
            base=night?V(.201,.219,.284):V(.786,.839,.924);
            float engraving=ink(letters,V2(.5-localP.z*sign(p.x)/.66,.5-localP.y/.68));
            if(mat==6.&&abs(localP.x)>.18){
                float rings=sin(920.*s);
                base+=.042*cos(3.*b+t*.77)+rings*.014;
                base=mix(base,night?V(.72,.88,.99):V(.225,.298,.423),engraving*.93);
            }
            base+=grain*.022;
            shine=night?.20:.30;
            metal=night?.22:.29;
        }else if(mat==5.){
            base=night?V(.056,.060,.093):V(.50,.573,.713);
            float f=cos(190.*localP.x+sin(b*16.))*cos(159.*b+s*99.);
            base*=.874+.074*f+.146*grain;
            shine=.076;
            metal=.059;
        }else if(mat==8.){
            base=night?V(.024,.027,.056):V(.179,.187,.261);
            base+=.05*grain;
            shine=.03;
        }else {
            base=night?V(.062,.065,.108):V(.153,.21,.311);
            shine=.20; metal=.2;
        }
    } else if(mat==13.) {
        V2 uv=V2(.5+p.x/.89,.5-(y+.342)/.842);
        float frame=box2(uv-.5,V2(.465,.46),0.);
        float mask=max(ink(letters,uv),1.-smoothstep(.0019,.0043,abs(frame)));
        base=mix(V(1.,.946,.839)+.022*grain,V(.168,.069,.036),mask);
        shine=.039;
    } else if(mat==12.) {
        V ray=refract(d,n,.68);
        V q=p+ray*.235;
        float edge=length((p+V(0,.36,0)).xz);
        float fac=1.-abs(dot(n,d));
        float thick=smoothstep(.47,.82,edge);
        float glow=.5+.5*sin(18.*q.x+3.*q.z+2.6*cos(6.*q.y)+t*.83);
        float floorGlow=gauss((p.y+1.01)/.070);
        float band=gauss((p.y-.235)/.022);
        V amber=night?V(.768,.182,.113):V(1.,.605,.241);
        V clear=night?V(.93,.582,.63):V(1.,.877,.724);
        base=mix(amber,clear,smoothstep(.19,.22,p.y+.017*sin(t*2.))+(1.-smoothstep(-1.068,-1.,p.y)));
        base*=.74+.195*glow+.039*sin(q.x*61.);
        base+=floorGlow*V(.55,.34,.212)+band*V(.33,.23,.2);
        base+=thick*V(.133,.142,.187)*sin(12.*q.x+t*.31);
        base+=V(.41,.21,.14)*gauss((p.x+.49-.06*sin(t))/.046);
        base+=V(.32,.12,.058)*gauss((p.x-.54)/.021);
        base=mix(base,clear,.4*smoothstep(.015,.48,fac));
        base+=V(.193,.102,.04)*gauss((abs(p.x)-.628)/.017);
        base*=.968-.34*smoothstep(.59,.693,abs(p.x));
        shine=.27; metal=.043;
    } else if(mat==15.) {
        base=night?V(.043,.022,.036):V(.163,.069,.058);
        float wave=sin(a*88.);
        n=normalize(n+V(wave*cos(a),0.,-wave*sin(a))*.45*(1.-abs(n.y)));
        shine=.16; metal=.16;
    }
    V norm=unrot3(n,ang);
    V dir=unrot3(d,ang);
    float nv=sat(dot(n,-d));
    V ref=reflect(dir,norm);
    V li=normalize(V(-.62+.14*sin(.8*t),.75,.70));
    float k=dot(norm,li);
    V diffuse=base*(.54+.48*sat(k*.88+.18)+.105*norm.y);
    diffuse+=base*tint*.09*sat(-norm.y+.3);
    if(night)diffuse*=V(.80,.81,.894)+tint*.103;
    if(type==2&&mat==12.)diffuse=mix(diffuse,base,.75);
    if(type==2&&mat==13.)diffuse=base*(.86+.125*k);
    float fresnel=pow(1.-nv,3.4);
    V env=studioMap(ref,t,tint);
    V c=mix(diffuse,base*(.198+env*.78),metal);
    c+=(env-.16)*shine*(1.-metal*.66);
    c=mix(c,mix(env,tint*.5+.5,.47),(.46+shine*.41)*fresnel);
    c+=V(1.,.92,.906)*shine*pow(sat(dot(ref,li)),32.)*.61;
    c+=tint*shine*pow(sat(dot(ref,normalize(V(.86,.1,-.52)))),55.)*.64;
    return max(c*ao,V(.005));
}
V bg(V2 xy,float t,int type,bool night) {
    float r=length(xy);
    float sweep=xy.x-.3*xy.y+.14*sin(t*1.1);
    V c;
    if(type==0){
        if(night) c=mix(V(.351,.016,.087),V(.988,.189,.312),.5+.5*cos(sweep*2.+.82));
        else c=mix(V(.992,.437,.096),V(1.,.827,.463),sat(.52+.34*xy.y-.24*xy.x));
        c+=V(.113,.154,.084)*gauss(r*1.1);
        c+=V(.11,.10,.05)*smoothstep(.35,.36,xy.x-.36*xy.y+.14*sin(t));
        c+=V(.013,.063,.05)*smoothstep(.62,.645,abs(xy.x+.42*xy.y+.25*cos(t*.57)));
        c*=1.-.07*sq(r*.71);
    }else if(type==1){
        c=night?mix(V(.015,.019,.077),V(.228,.206,.73),gauss(r*.90)):mix(V(.422,.558,.84),V(.91,.957,1.),sat(.82-.4*xy.y+.21*xy.x));
        float u=length((xy-V2(.08*cos(t*1.31),.1*sin(.41*t)))*V2(.95,1.12));
        for(int i=0;i<3;i++){
            float a=u-(.685+.14*float(i)+.065*sin(t*2.51-float(i)*.53));
            c+=(night?V(.36,.59,1.):V(.14,.18,.2))*(.83*gauss(a*122.)+.24*gauss(a*16.))*(.58+.38*sin(xy.y*4.+float(i)*1.7));
        }
        c+=V(.25,.37,.52)*gauss(sweep*1.5)*gauss((xy.y+.22)*1.61);
        if(night)c+=V(.58,.102,.389)*gauss((sweep+.57)*4.);
    }else{
        c=night?mix(V(.116,.015,.097),V(.773,.109,.313),gauss(r*1.12)):mix(V(.94,.53,.39),V(1.,.89,.777),sat(xy.y*.273+.65-.19*xy.x));
        float h=xy.x+.098*xy.y+.05*sin(.61*t);
        float a=sin(34.*h+sin(1.91*xy.y+t*.56));
        c+=(night?V(.43,.178,.084):V(.106,.134,.117))*(.24*a+.42*gauss(a*2.-.86))*smoothstep(.11,.82,abs(h));
        c+=V(.134,.16,.119)*gauss(1.22*r);
        c+=V(.15,.099,.054)*gauss(5.*(sweep+.58));
        c*=.95+.059*sin(4.*sweep+.61*t);
    }
    return c;
}
V bubbles(V col,V2 xy,float t,bool front,bool night) {
    for(int i=0;i<3;i++) {
        float layer=float(i);
        float f=1.76+layer*1.5;
        V2 v=xy*f + V2(4.*layer+.218*sin(t*.7+layer+3.*xy.y),-.65*t-layer*.6*t+19.*layer);
        V2 cell=floor(v); V2 st=fract(v)-.5;
        float h=hash(cell+15.);
        st+=.42*(V2(hash(cell+.03),hash(cell+.67))-.5);
        float r=(.052+.159*h*h);
        st/=r;
        float d=length(st);
        if(d>1.07 || h<.20 || (front && abs(xy.x)<.48)) continue;
        V light=night?V(1.,.75,.80):V(1.,1.,.92);
        float border=gauss((d-.90)*13.);
        float hot=gauss(length(st-V2(-.32,.52))*4.4);
        float glint=gauss((d-.79)*10.)*(1.-smoothstep(.04,.64,abs(st.x+.27)))*smoothstep(.03,.51,st.y);
        col+=light*(.41*border*sat((st.x-st.y)*.9)+.72*hot+.54*glint);
        col*=1.-.16*gauss((d-.73)*6.)*sat(st.y-st.x);
    }
    return col;
}

V product(V2 xy,float time,int film,texture2d<float> letters){
    int type=film/2; bool night=(film%2)==1;
    int shot=int(floor(time/2.5));
    float u=fract(time/2.5);
    float g=mix(u,smoothstep(0.,1.,u),.66);
    float z=1.;
    V ang=V(0);
    V aim=V(0);
    float s=night?-1.:1.;
    V tint=V(1.,.483,.295);
    float life=sin(time*1.256637);
    if(type==0){
        if(shot==0){
            ang=V(.30-.29*g,s*(-1.04+1.21*g),s*(.48-.32*g));
            z=mix(2.53,1.77,g);
        }else if(shot==1) {
            ang=V(.015+g*.13,s*(.59-.83*g),s*(-.46+.21*g));
            aim=V(0,.41-.80*g,0);
            z=night?.84:.89;
        }else if(shot==2) {
            ang=V(1.02-.79*g,s*(.86-1.3*g),s*(-.16+.45*g));
            aim=V(0,.44-.38*g,0);
            z=1.12+.56*g;
        }else{
            ang=V(.114-.134*g,s*(-.27+.36*g),s*(.20-.20*g));
            z=mix(1.68,1.94,g);
        }
        ang.y+=.034*life;
    }else if(type==1){
        tint=night?V(.328,.548,1.):V(.604,.78,1.);
        if(shot==0){
            ang=V(.09+.23*g,s*(1.51-1.04*g),.31-.37*g);
            z=mix(1.63,2.11,g);
        }else if(shot==1) {
            ang=V(.27-.37*g,s*(1.14+.67*g),-.22+.36*g);
            z=1.005+.13*g;aim=V(0,-.31-.11*g,0);
        }else if(shot==2) {
            ang=V(-.38+.86*g,s*(-.61+1.46*g),.19-.22*g);
            z=mix(2.00,1.67,g);aim.y=.32-.49*g;
        }else{
            ang=V(.26-.16*g,s*(-1.12+.58*g),-.28+.17*g);
            z=mix(1.85,2.23,g);
        }
        if(night)ang.x+=.13;
    }else{
        tint=night?V(1.,.286,.236):V(1.,.783,.55);
        if(shot==0){
            ang=V(.18-.28*g,s*(-1.27+1.41*g),s*(-.17+.155*g));
            z=mix(2.39,1.81,g);
        }else if(shot==1) {
            ang=V(.72-.57*g,s*(.99-.57*g),s*(-.30+.24*g));
            z=.87+.27*g;aim=V(-.05,.672-.37*g,0);
        }else if(shot==2) {
            ang=V(.009+.08*g,s*(-.52+.80*g),.166-.27*g);
            z=1.017+.12*g;aim=V(0,-.28-.23*g,0);
        }else{
            ang=V(.08-.09*g,s*(.63-.69*g),s*(.07-.07*g));
            z=1.5+.36*g;
        }
    }
    ang.z+=.022*sin(time*2.513);
    float bob=.046*sin(time*2.513-1.);
    aim.y+=bob-.06;
    if(night&&shot!=3){ang.z-=.16;aim.x+=.049;}
    V ori=rot3(V(0,0,5.7)+aim,ang);
    V dir=rot3(normalize(V(xy*z,-5.7)),ang);
    V c=bg(xy,time,type,night);
    if(type==0)c=bubbles(c,xy,time,false,night);
    if(shot==0||shot==3){
        float sh=xy.y+(type==0?1.49:1.34)/z;
        c*=1.-exp(-sq(sh*20.)-sq(xy.x*3.4))*.24;
        c*=1.-exp(-sq(sh*10.)-sq(xy.x*2.5))*.12;
    }
    float h=4.0;
    V2 r=V2(100.,0.);
    V p=ori;
    for(int j=0;j<118;j++){
        p=ori+dir*h; r=scene(p,type);
        if(r.x<.00029 || h>7.6)break;
        h+=r.x*.916;
    }
    if(h<7.6&&r.x<.0005){
        V norm=normalAt(p,type);
        c=shade(p,dir,norm,ang,r.y,type,night,time,tint,letters);
    }
    if(type==0&&shot!=1)c=bubbles(c,xy,time+.61,true,night);
    float sweep=xy.x-.55*xy.y-6.0*u+.44;
    c+=V(.081,.069,.083)*gauss(sweep*4.)*(1.-smoothstep(.12,.54,u));
    c*=1.-.054*dot(xy,xy);
    return saturate(c);
}
kernel void studio(texture2d<float,access::write> frame [[texture(0)]],
                   texture2d<float> letters [[texture(1)]],
                   constant int4& settings [[buffer(0)]],
                   uint2 i [[thread_position_in_grid]]) {
    V2 wh=V2(frame.get_width(),frame.get_height());
    int film=settings.x, f=settings.y, spp=settings.z;
    V col=V(0.);
    for(int j=0;j<spp;j++){
        V2 off=spp==1?V2(.5):fract(V2(.125,.375)+float(j)*V2(.25,.5)+V2(0,.25*float(j/2)));
        V2 xy=(V2(i)+off-wh*.5)*V2(2.,-2.)/wh.y;
        float t=(float(f)+.25+.46*float(j)/float(spp))/24.;
        col+=product(xy,t,film,letters);
    }
    col/=float(spp);
    col+=(hash(V2(i)+float(f)*.53)-.5)*.014;
    frame.write(float4(col,1.),i);
}
