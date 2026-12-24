import{V as C0,F as Y0,C as i0,D as M0,P as Z0,H as q0,S as A0,T as K0,b as f0,B as J0,I as Q0,c as v0,d as S0,M as r0,e as p0,f as n0,L as R0,g as $0,h as tt,R as et,i as ot,j as nt,k as u0,l as y0,m as st,n as z0,o as j0,p as at,q as rt,r as it,s as ct,A as g0,t as lt,u as ft,E as pt,v as ut}from"./index-Bd1BzWfe.js";const L=Math.PI,E0=2*L,mt=[["مختبر الطاقة","ARC LAB"],["شارع النور","NOVA WAY"],["بوابة الطاقة","PULSE GATE"],["جسر الموصلات","ION BRIDGE"],["نفق التوالي","SERIES TUNNEL"],["حي التوازي","PARALLEL DISTRICT"],["مصنع الروبوتات","ROBOT WORKS"],["مركز المقاومة","OHM LAB"],["مركز الفحص","GRID SERVICE"],["محطة القطار","MAGLEV"],["مستشفى المدينة","MEDICAL CENTER"],["محطة الطاقة","CENTRAL CORE"]],t0=[5565695,16759654,12489215,5373925,6729215,16752570,16754010,9633486,16768115,576255,7208945,5479679],U=3729663,E=16756038,o0=13892351,u=4346729,T=9745609,S=1451323,Q=1517891,_=660774;function x0(v){return()=>(v=1664525*v+1013904223>>>0,v/4294967296)}function dt(){const v=x0(7168),y=Uint8Array.from({length:256*256},()=>Math.floor(v()*256)),m=new tt(y,256,256,et);return m.wrapS=m.wrapT=ot,m.minFilter=m.magFilter=nt,m.needsUpdate=!0,m}function vt(v,y,m,i){const p=new u0(new A0(1,32,16),new y0({uniforms:{clock:y,noiseMap:{value:m},progress:i},side:st,depthWrite:!1,fog:!1,vertexShader:`
      varying vec3 sky;
      void main(){
        sky=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }
    `,fragmentShader:`
      uniform sampler2D noiseMap;
      varying vec3 sky;
      uniform float clock,progress;
      float randomDot(vec2 p){return fract(sin(dot(p,vec2(382.37,92.81)))*42321.97);}
      void main(){
        vec3 ray=normalize(sky);
        vec2 uv=ray.xz/(max(ray.y,.0)+.17);
        float y=max(0.,ray.y);
        float horizon=pow(1.-y,4.);
        vec3 base=mix(vec3(.008,.013,.058),vec3(.036,.228,.395),horizon);
        base+=vec3(.137,.034,.205)*horizon*(.5+.5*ray.x);
        vec2 a=uv*.032+vec2(clock*.0008,0.);
        float cloud=texture2D(noiseMap,a).r*.48+texture2D(noiseMap,a*2.31).r*.25+
          texture2D(noiseMap,a*5.87).r*.16+texture2D(noiseMap,a*11.29).r*.11;
        float d=distance(ray,normalize(vec3(-.48,.48,-1.)));
        float veil=smoothstep(.27,.74,cloud);
        float wave=.5+.5*sin(uv.x*3.1+uv.y*1.7+clock*.12);
        base+=vec3(.017,.19,.16)*wave*progress*pow(1.-abs(y-.5),6.);
        base+=vec3(.18,.52,.86)*pow(.028/(.025+d),1.45);
        base+=vec3(.65,1.,1.2)*(1.-smoothstep(.056,.058,d));
        vec2 p=uv*62.;
        float k=randomDot(floor(p));
        base+=vec3(.8,.82,1.)*step(.985,k)*(1.-smoothstep(.015,.1,length(fract(p)-.5)))*
          (.5+.5*sin(clock*.9+k*1522.))*smoothstep(.15,.45,y);
        base=mix(base,vec3(.014,.027,.08)+vec3(.022,.063,.111)*horizon,veil*.67);
        base+=vec3(.012,.094,.12)*exp(-abs(cloud-.46)*23.)*horizon;
        gl_FragColor=vec4(base,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}));p.frustumCulled=!1,p.renderOrder=-10,v.add(p)}function yt(v,y,m,i,p){const k=new z0({color:3691384,metalness:.52,roughness:.48,envMapIntensity:.33});k.onBeforeCompile=C=>{Object.assign(C.uniforms,{cityClock:y,cityRand:{value:m},cityLevels:{value:i},cityAccent:{value:t0.map(g=>new i0(g))},scan:p}),C.vertexShader=`varying vec3 vStreet;
`+C.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vStreet=(modelMatrix*vec4(transformed,1.)).xyz;
    `),C.fragmentShader=`
      varying vec3 vStreet;
      uniform float cityClock,cityLevels[12],scan;
      uniform vec3 cityAccent[12];
      uniform sampler2D cityRand;
      float strip(float d,float w){float s=max(.012,fwidth(d)*.6);return 1.-smoothstep(w-s,w+s,abs(d));}
    `+C.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec2 st=vStreet.xz;
      vec2 sector=mod(st+vec2(0.,15.),30.)-15.;
      int slot=int(clamp(floor(st.x/30.+2.),.0,3.)+4.*clamp(floor(1.5-st.y/30.),.0,2.));
      float power=cityLevels[slot];
      float d=min(15.-abs(sector.x),15.-abs(sector.y));
      float asphalt=1.-smoothstep(2.68,2.75,d);
      float grain=texture2D(cityRand,st*.28).r;
      float puddle=texture2D(cityRand,st*.0019).r*.7+texture2D(cityRand,st*vec2(.005,.063)).r*.3;
      vec2 seam=abs(mod(st,vec2(1.5))-.75)-.75;
      float grout=strip(max(seam.x,seam.y),.014);
      float track=strip(abs(sector.x)-2.37,.025)*step(-1.,sector.y)*step(sector.y,10.8);
      float runner=strip(abs(sector.x)-2.52,.06)*step(0.,sector.y)*step(sector.y,10.8);
      float dist=length(sector*vec2(1.,.76));
      float ring=strip(dist-1.66,.026)+strip(dist-1.91,.012);
      float dash=step(1.45,mod(abs(sector.x)>abs(sector.y)?st.y:st.x,3.));
      float marking=strip(d,.062)*dash+strip(d-2.42,.04);
      float contact=smoothstep(.68,1.24,length(sector))*mix(1.,.36,smoothstep(4.15,6.6,abs(sector.x))*
        (1.-smoothstep(9.,10.8,abs(sector.x)))*(1.-smoothstep(8.,10.3,abs(sector.y))));
      diffuseColor.rgb*=mix(.75-.64*grout,.25,asphalt)*(.65+.15*grain+.4*puddle)*contact;
      diffuseColor.rgb+=vec3(.36,.39,.38)*marking*.53;
      float wet=smoothstep(.38,.78,puddle);
      float sheen=exp(-abs(abs(sector.x)-3.9+puddle-.5)*3.)*exp(-abs(mod(sector.y+3.,6.)-3.)*.57);
      float panel=exp(-abs(sector.x+.62*grain-.31)*1.8)*exp(-abs(sector.y)*.63);
      vec3 glow=vec3(.05,.58,.94)*(sheen*(.12+.66*power)*(wet+.13)+.5*panel*(.26+power));
      vec3 mirror=reflect(normalize(vStreet-cameraPosition),vec3(0.,1.,0.));
      vec2 slope=mirror.xz/max(.13,mirror.y)+vec2(grain-.5,puddle-.5)*.24;
      vec2 lampHit=sector+slope*4.4;
      vec2 offset=abs(lampHit)-vec2(3.47,5.62);
      float lamp=exp(-3.8*max(abs(offset.x)-.33,0.)-1.7*abs(abs(offset.y)-3.34));
      vec2 coreHit=sector+slope*1.47;
      float reflection=exp(-3.74*length(coreHit));
      vec2 plate=sector+slope*3.75+vec2(0.,1.68);
      float line=exp(-5.*max(0.,abs(plate.x)-2.39)-2.4*abs(plate.y));
      glow+=cityAccent[slot]*(lamp*power+reflection+.19*line)*(.05+.68*wet)*smoothstep(.08,.36,mirror.y);
      glow+=vec3(.09,.72,1.)*(track+runner*.14+.8*ring)*(.16+power*1.1+scan*.7);
      glow+=vec3(.06,.59,1.)*strip(d-2.8,.035)*(.1+.58*power);
      glow+=vec3(.01,.71,.95)*runner*pow(.5+.5*sin(sector.y*1.1+cityClock*3.),8.)*power;
    `).replace("#include <roughnessmap_fragment>",`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.62,.21,wet);
    `).replace("#include <emissivemap_fragment>",`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=glow;
    `)};const R=new u0(new j0(330,330),k);R.rotation.x=-L/2,R.position.y=-.008,R.receiveShadow=!0,v.add(R)}function gt(v,y,m){const i=new z0({metalness:.62,roughness:.35,envMapIntensity:.55});return i.onBeforeCompile=p=>{Object.assign(p.uniforms,{cityClock:v,cityLevels:{value:y},scan:m}),p.vertexShader=`
      attribute vec3 cityAttrs;
      varying vec3 vCityPos,vCityAttr;
      varying vec2 vDisplayUv;
      uniform float cityLevels[12];
    `+p.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vCityPos=(instanceMatrix*vec4(transformed,1.)).xyz;
      vDisplayUv=uv;
      float cityP=cityAttrs.x < -.5 ? 1. : cityLevels[int(max(cityAttrs.x,0.))];
      vCityAttr=vec3(cityP,cityAttrs.yz);
    `),p.fragmentShader=`
      varying vec3 vCityPos,vCityAttr;
      varying vec2 vDisplayUv;
      uniform float cityClock,scan;
      float cityHash(vec2 p){
        vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
    `+p.fragmentShader.replace("#include <emissivemap_fragment>",`
      #include <emissivemap_fragment>
      vec3 pCity=vCityPos;
      float prop=vCityAttr.z,brightness=vCityAttr.y;
      float charge=vCityAttr.x;
      vec3 lamp=diffuseColor.rgb;
      if(brightness>0.){
        totalEmissiveRadiance+=lamp*brightness*(.021+.979*charge);
        diffuseColor.rgb*=.11;
      }
      if(prop>.5 && prop<1.5){
        vec2 f=vec2((pCity.x+pCity.z)*1.28,pCity.y/1.03);
        vec2 cell=fract(f);
        float state=cityHash(floor(f));
        float strip=step(.095,cell.x)*step(cell.x,.904)*step(.25,cell.y)*step(cell.y,.88);
        float lod=smoothstep(26.,66.,distance(cameraPosition,pCity));
        float blinds=1.-.38*step(.89,fract(f.y*5.))*(1.-lod);
        float lit=step(.53,state)*(.135+1.65*charge)+step(.962,state)*.46;
        vec3 pane=mix(vec3(.19,.55,.93),vec3(.04,.84,1.),state*2.-1.);
        if(state>.85)pane=vec3(1.,.56,.22);
        vec3 env=mix(pane*(.033+lit)*blinds*strip,vec3(.38,.61,.87)*(.056+.39*charge),lod*.62);
        totalEmissiveRadiance+=env*max(0.,1.-abs(normal.y)*.43);
        diffuseColor.rgb*=mix(.22,1.,strip);
      }
      if(prop>1.5 && prop<2.5){
        float pulse=.5+.5*cos(pCity.y*5.-cityClock*2.9);
        totalEmissiveRadiance+=lamp*(.27+charge*2.1+scan*.6)*(.55+.45*pulse);
      }
      if(prop>2.5 && prop<3.5){
        totalEmissiveRadiance+=lamp*(.47+2.4*charge)*(.5+.5*abs(sin(cityClock*3.2+pCity.x)));
      }
      if(prop>3.5){
        vec2 panel=vDisplayUv;
        vec2 grid=fract(panel*vec2(18.,7.));
        float lines=step(.964,max(grid.x,grid.y));
        float border=step(.47,max(abs(panel.x-.5),abs(panel.y-.5)));
        float wave=.5+.24*sin(panel.x*19.-cityClock*3.)+.079*sin(panel.x*44.+cityClock*2.);
        float scope=1.-smoothstep(.013,.045,abs(panel.y-wave));
        float sweep=pow(fract(panel.x-cityClock*.31),8.);
        diffuseColor.rgb*=.026;
        totalEmissiveRadiance+=lamp*(.46+charge*1.17)*(.083+lines*.18+border*.6+scope*1.74+sweep*.27);
      }
      totalEmissiveRadiance+=vec3(.02,.44,.7)*scan*(.16+.25*step(.85,fract(pCity.y*2.)));
    `)},i}function xt(v,y,m){const i=new ut,p=new j0(1,1);i.setIndex(p.index),i.setAttribute("position",p.attributes.position);const k=[],R=[];for(const[g,B,F,I,G,x]of y)k.push(g,B,F,I),R.push(...new i0(G).toArray(),x);i.instanceCount=y.length,i.setAttribute("glowPos",new v0(new Float32Array(k),4)),i.setAttribute("glowCol",new v0(new Float32Array(R),4));const C=new u0(i,new y0({uniforms:{levels:{value:m}},transparent:!0,depthWrite:!1,blending:g0,vertexShader:`
      attribute vec4 glowPos,glowCol;
      uniform float levels[12];
      varying vec2 coord;
      varying vec3 rgb;
      void main(){
        coord=position.xy*2.;
        vec4 center=modelViewMatrix*vec4(glowPos.xyz,1.);
        center.xy+=position.xy*glowPos.w;
        center.z+=min(.35,.12*glowPos.w);
        float light=glowCol.w<0.?1.:levels[int(max(glowCol.w,0.))];
        rgb=glowCol.rgb*(.045+.955*light)*smoothstep(0.,2.,-center.z)*exp(.009*center.z);
        gl_Position=projectionMatrix*center;
      }
    `,fragmentShader:`
      varying vec2 coord;
      varying vec3 rgb;
      void main(){
        float r=length(coord);
        float a=.26*pow(max(0.,1.-r),3.)+.48*exp(-r*24.);
        gl_FragColor=vec4(rgb,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}));C.frustumCulled=!1,C.renderOrder=2,v.add(C)}function bt(v,y){const m=document.createElement("canvas");m.width=1024,m.height=1536;const i=m.getContext("2d"),p=new at(m);p.colorSpace=rt;let k="";function R(){const I=document.documentElement.lang||"ar";if(k===I)return;k=I;const G=I.startsWith("ar");for(let x=0;x<12;x++){const A="#"+t0[x].toString(16).padStart(6,"0");i.save(),i.translate(0,x*128),i.fillStyle="#071629",i.fillRect(0,0,1024,128),i.fillStyle=A,i.fillRect(5,4,1014,3),i.fillRect(5,121,1014,3),i.fillRect(6,6,154,116),i.font="900 88px monospace",i.fillStyle="#092039",i.textAlign="center",i.fillText(String(x+1).padStart(2,"0"),82,96),i.direction=G?"rtl":"ltr",i.fillStyle="#e4f7ff",i.font="bold 62px Arial, sans-serif",i.fillText(mt[x][G?0:1],550,84,730),i.fillStyle=A;for(let D=0;D<5;D++)i.fillRect(932+D*15,40,7,48);i.restore()}p.needsUpdate=!0}const C=[],g=[],B=[];y.forEach(({x:I,z:G},x)=>{const A=x===3?2.6:2.45,D=A/8,H=3.75,z=G-1.68;C.push(I-A,H-D,z,I+A,H-D,z,I+A,H+D,z,I-A,H+D,z);const V=1-x/12-.001,O=1-(x+1)/12+.001;g.push(0,O,1,O,1,V,0,V);const W=x*4;B.push(W,W+1,W+2,W,W+2,W+3)});const F=new p0;return F.setAttribute("position",new n0(C,3)),F.setAttribute("uv",new n0(g,2)),F.setIndex(B),v.add(new u0(F,new it({map:p,toneMapped:!1}))),R(),R}function ht(v,y,m){const i=new p0,p=x0(32494),k=[],R=[],C=[];for(let B=0;B<20;B++){const F=-60+p()*118,I=-67+p()*99,G=12+p()*20,x=new i0(t0[B%12]);for(let A=0;A<(m?50:116);A++){const D=p()*E0,H=p()*2-1,z=(4+p()*5)*Math.sqrt(1-H*H);k.push(F,G,I),C.push(Math.sin(D)*z,H*8,Math.cos(D)*z,B*.171),R.push(...x.toArray())}}i.setAttribute("position",new n0(k,3)),i.setAttribute("launch",new n0(C,4)),i.setAttribute("tint",new n0(R,3));const g=new ct(i,new y0({transparent:!0,depthWrite:!1,blending:g0,uniforms:{clock:y},vertexShader:`
      attribute vec4 launch;
      attribute vec3 tint;
      varying vec4 particle;
      uniform float clock;
      void main(){
        float age=mod(clock+launch.w,3.42);
        vec3 at=position+launch.xyz*(1.-exp(-age*1.9));
        at.y-=age*age*1.42;
        particle=vec4(tint*2.,1.-smoothstep(.25,2.25,age));
        vec4 mv=modelViewMatrix*vec4(at,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(168./max(1.,-mv.z),2.,10.);
      }
    `,fragmentShader:`
      varying vec4 particle;
      void main(){
        gl_FragColor=vec4(particle.rgb,particle.a*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}));return g.frustumCulled=!1,v.add(g),g}function wt(v,y,m){const i=m?12:22,p=m?3:6,k=new lt(new Float32Array(i*p*6),3);k.setUsage(S0);const R=new p0;R.setAttribute("position",k);const C=new ft({color:U,transparent:!0,blending:g0,depthWrite:!1}),g=new R0(R,C);return g.frustumCulled=!1,v.add(g),(B,F,I)=>{if(g.visible=F>=0&&F<y.length,!g.visible)return;const G=F===11;g.position.copy(y[F]),C.color.setHex(t0[F]),C.opacity=.43+.47*I;let x=0;for(let A=0;A<p;A++){const D=A*E0/p+B*.73,H=Math.sin(D*1.3);for(let z=0;z<=i;z++){const V=z/i,O=Math.sin(L*V)*(.048*Math.sin(z*3.19+B*4.86+A*2.15)+.027*Math.sin(z*2.17-B*6.26)),W=G?1.5+V*1.56+O*4:.16+V*.3+O,s0=D+.31*Math.sin(V*L)+O,N=G?4.75+V*1.89*H+O*4:1.47-.5*V+O,X=Math.sin(s0)*W,r=Math.cos(s0)*W-(G?6.76:0);k.setXYZ(x++,X,N,r),z>0&&z<i&&k.setXYZ(x++,X,N,r)}}k.needsUpdate=!0}}function Ct(v,y){const m=Array.from({length:12},(o,e)=>new C0(-45+30*(e%4),0,30-30*Math.floor(e/4))),i=new Float32Array(12),p=new Float64Array(12),k={value:0},R={value:0},C={value:0},g=x0(212451),B=dt();v.fog=new Y0(1851755,y?.013:.0108),v.background=new i0(1518670),vt(v,k,B,R),yt(v,k,B,i,C);const F=bt(v,m),I=ht(v,k,y),G=wt(v,m,y),x=new M0(13428479,2.45);x.castShadow=!y,x.shadow.mapSize.set(1024,1024),Object.assign(x.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.5,far:105}),x.shadow.camera.updateProjectionMatrix(),x.shadow.bias=-34e-5,x.shadow.normalBias=.026;const A=new Z0(U,17,10,1.75),D=new M0(8225791,1.42);D.position.set(-10,3,-13);const H=new q0(11531263,6245270,.88);v.add(x,x.target,H,A,D);const z=y?10:16,V={box:new J0,cylinder:new f0(1,1,1,z),taper:new f0(.7,1,1,z),octagon:new f0(1,1,1,8),prism:new f0(.7,1,1,8),ring:new K0(1,.035,y?4:6,y?22:36),orb:new A0(1,z,y?6:10)},O=new Map,W=[],s0=[];let N=0,X=0,r=-1;function M(o,e,t,n,s,c,d,l,f=0,P=r,w=0,a0=0,j=0,q=0,$){const J=new r0().makeRotationFromEuler(new pt(a0,j,q));J.scale(new C0(s,c,d)),J.setPosition(e+N,t,n+X),O.has(o)||O.set(o,[]),O.get(o).push({matrix:J,color:l,zone:P,kind:w,emissive:f,motion:$})}function a(o,e,t,n,s,c,d,l=0,f=r,P=0,w){M("box",o,e,t,n,s,c,d,l,f,P,0,0,0,w)}function h(o,e,t,n,s,c,d=0,l=r,f="cylinder",P){M(f,o,e,t,n,s,n,c,d,l,0,0,0,0,P)}function Y(o,e,t,n,s,c=0,d=r,l=L/2,f){M("ring",o,e,t,n,n,n,s,c,d,0,l,0,0,f)}function Z(o,e,t,n,s,c=r){W.push([N+o,e,X+t,n,s,c])}function b(o,e,t,n,s=-1){s0.push([N+o-t/2,N+o+t/2,X+e-n/2,X+e+n/2,s])}function e0(o,e,t,n,s){const c=new r0().makeTranslation(o+N,e,t+X),d=new r0().makeTranslation(-o-N,-e,-t-X),l=new r0;return(f,P,w)=>{n==="x"?l.makeRotationX(s(P,w)):n==="y"?l.makeRotationY(s(P,w)):l.makeRotationZ(s(P,w)),f.premultiply(d).premultiply(l).premultiply(c)}}function m0(o,e,t,n,s,c,d=!1){const l=t0[r],f=c===1||c===3,P=f?"octagon":"box";function w(j,q,$,J,N0=0,V0=0,X0=r){M(P,o,j,e,$*t*(f?.5:1),q,$*n*(f?.5:1),J,N0,X0,V0,0,f?L/8:0)}if(w(s*.49,s*.98,1,Q,0,1),w(s*.97,.2,1.025,l,1.36),w(s*.98+.53,1.05,.84,u),d&&y||((c===0||c===3)&&(w(s*1.05,.124*s,.61,Q,0,1),w(s*1.11,.22,.65,U,1.74),w(s*1.11+1.33,2.54,.08,u),w(s*1.11+2.68,.25,.068,16734549,0,3,-1)),d))return;w(1.37,2.75,1.075,S),w(2.83,.13,1.103,l,1.45);for(let j=1;j<=3;j++)w(j*s*.226,.3,1.043,u),w(j*s*.226+.19,.07,1.024,l,.7);const a0=f?.443:.502;for(const j of[-1,1])for(const q of[-1,1]){const $=o+j*t*a0,J=e+q*n*(f?.2:.47);a($,s*.5,J,.24,s,.24,u),a($+j*.12,s*.61,J,.06,s*.69,.18,l,.86)}for(const j of[-1,1]){a(o,1.46,e+j*n*.54,t*.64,2.8,.11,_);for(let q=-2;q<=2;q++)a(o+q*t*.12,1.46,e+j*n*.56,t*.087,2,.12,l,.55);a(o,2.48,e+j*n*.64,t*.77,.12,1.35,u)}b(o,e,t*1.12,n*1.12)}for(let o=0;o<(y?1:2);o++)for(let e=0;e<4;e++)for(let t=-7;t<=7;t++){const n=t*12+g()*2,s=60+g()*7+o*17+(e%2===1?14:0),c=e%2===0?n:e===1?s:-s,d=e%2===1?n:e===0?s:-s;r=Math.max(0,Math.min(3,Math.floor(c/30+2)))+4*Math.max(0,Math.min(2,Math.floor(1.5-d/30))),m0(c,d,6+g()*5,7+g()*6,11+g()*42,Math.floor(g()*4),!0)}function d0(o,e,t,n=4.5){const s=r===1?E:U;h(o,.36,e,.27,.72,u,0,r,"prism"),h(o,n/2,e,.085,n,u),h(o,.69,e,.21,.07,s,1.5),a(o+t*.58,n,e,1.43,.17,.38,S),a(o+t*.72,n-.1,e,1.04,.09,.26,s,4.4),a(o+t*.087,n*.78,e,.035,n*.32,.07,s,2),Z(o+t*.74,n-.24,e,3.7,s),b(o,e,.36,.36)}function c0(o,e,t,n){for(const s of[-1,1])a(e*s,t/2,o,.4,t,.56,u),a((e-.205)*s,t/2,o,.052,t*.95,.32,n,1.6),a(e*s,.43,o,.69,.85,.86,S),M("box",(e-.49)*s,t-.55,o,.24,1.64,.44,T,0,r,0,0,0,-s*L/4),b(e*s,o,.54,.64);a(0,t,o,e*2+.41,.44,.57,u),a(0,t-.233,o,e*1.8,.068,.21,n,2.1)}function _0(o){h(0,.09,0,.92,.18,S,0,r,"octagon"),h(0,.21,0,.79,.095,o,1.1,-1,"octagon"),h(0,.51,0,.7,.59,u,0,r,"prism"),h(0,.834,0,.75,.15,_,0,r,"octagon"),h(0,.92,0,.55,.04,o,1.3,-1),Y(0,.95,0,.46,o0,2.1,-1);for(const t of[-1,1])a(.55*t,.7,.34,.105,.66,.17,T),a(.55*t,.72,.43,.052,.48,.025,o,1.6,-1);M("box",0,.84,.661,.78,.35,.095,_,0,r,0,-.49);for(let t=0;t<7;t++)M("box",-.275+t*.09,.85,.729,.058,.113+.07*Math.cos(t),.025,t===0?E:o,1.44,-1,0,-.49);const e=e0(0,1.47,0,"y",t=>t*1.36);M("box",0,1.47,0,.34,.34,.34,o,.7,-1,2,L/4,0,.615,e),Y(0,1.31,0,.42,o,.8,-1,L*.45,e0(0,1.4,0,"y",t=>t*1.5)),Z(0,1.45,.06,1.65,o,-1),Y(0,.021,0,1.2,o,1.07,-1),a(0,3.75,-1.77,5.28,.87,.12,S);for(const t of[-1,1])a(2.54*t,3.75,-1.68,.065,.67,.09,o,.64,-1),a(2.5*t,3.27,-1.77,.195,.26,.12,T);for(let t=0;t<6;t++)a(-2.18+t*.18,3.29,-1.7,.093,.044,.13,o,1.1)}function P0(o){for(const e of[-1,1]){a(5.22*e,3.15,-.87,.25,6.3,19.15,Q),b(5.22*e,-.87,.44,19.2);for(let t=0;t<=6;t++){const n=-9+t*2.8;a(5*e,3,n,.28,6,.19,u),a(4.84*e,2.84,n,.065,5.45,.09,o,1.55),a(4.84*e,.72,n+1.3,.68,1.44,2.21,S),M("box",4.49*e,1.21,n+1.3,.09,.55,1.65,t%3===0?E:o,0,r,4,0,0,-.23*e),t%2===0&&(a(5.02*e,2.77,n+1.35,.12,1.28,2.21,_),a(4.94*e,2.77,n+1.35,.06,1.08,2.05,o,0,r,4)),a(4.9*e,4.49,n+1.31,.28,1.1,1.8,u);for(let s=0;s<3;s++)a(4.74*e,4.16+s*.27,n+1.31,.09,.11,1.52,_)}b(4.87*e,-.31,.81,19.2),a(3.5*e,6.05,-1.1,.32,.11,18,o,2.2),a(1.49*e,6.05,-1.1,.08,.09,18,o,.78,-1)}a(0,6.34,-1.08,10.65,.33,19.2,S),a(0,3.11,-10.34,10.38,6.21,.36,Q),b(0,-10.34,10.38,.36);for(const e of[-8.85,-4.5,.2,5.65])c0(e,4.52,5.78,o),a(0,5.58,e,2.5,.14,.72,o0,2.2);h(0,.42,-6.1,2.06,.81,S),h(0,.88,-6.1,1.81,.12,o,2.03),h(0,1.08,-6.1,1.96,.31,u),b(0,-6.1,3.82,3.82);for(let e=0;e<4;e++)Y(0,1.62+e*.76,-6.1,1.38,o,e%2?.55:1.3,e%2?-1:r);M("orb",0,2.85,-6.1,.83,.83,.83,o,.26,r,2),Z(0,2.84,-5.71,5.3,o),a(9,1.75,1.9,4,3.5,.38,u),b(9,1.9,4,.38),a(9,3.44,4,4,.17,4,S),a(9,2.46,6,4,1.92,.3,u),b(9,6,4,.3,-2);for(const e of[-1,1])a(9+e*1.89,1.75,4,.22,3.5,4,u),b(9+e*1.89,4,.22,4),a(9+e*1.42,.75,6,1.14,1.5,.3,S),b(9+e*1.42,6,1.14,.3),a(9+e*.87,.74,6.18,.06,1.5,.04,E,1.8,-1),a(9+e*1.52,2.44,6.18,.56,.079,.05,E,1.6,-1);a(9,1.54,6.16,1.81,.08,.08,E,1.75,-1);for(let e=0;e<5;e++)a(9,2.21+.125*e,6.16,1.93,.056,.05,_);Z(9,.77,6.29,2.4,E,-1)}function D0(o){c0(-4.13,3.61,6.18,o);for(const t of[-1,1]){a(t*4.5,3.21,-4.13,1.3,6.42,2.2,S),a(t*4.47,5.6,-2.98,.91,.94,.12,o,1.49),b(t*4.5,-4.13,1.3,2.2);for(let n=0;n<7;n++)a(t*4.5,.84+.58*n,-3,1.06,.14,.12,T)}const e=t=>{t.elements[13]+=5.15*i[2]};a(0,2.77,-4.13,6.78,5.57,.36,u,0,r,0,e);for(let t=0;t<9;t++)a(0,.33+t*.61,-3.92,6.64,.51,.09,S,0,r,0,e);a(0,.14,-3.825,6.55,.11,.1,E,1.6,-1,0,e),Y(0,2.77,-3.79,1.53,o,2.1,r,0,e),Y(0,2.77,-3.78,1.27,T,0,r,0,e),b(0,-4.13,6.78,.53,2)}function L0(o){a(0,.005,-6.39,10.7,.025,7.24,_),b(0,-6.39,10.7,7.24,3);for(const e of[-1,1]){b(e*4.16,-6.39,2.42,7.24);const t=e===1?-2.8:-9.98,n=e0(0,0,t,"x",(s,c)=>e*(1-c)*1.31);a(0,-.11,t-1.795*e,5.4,.316,3.58,u,0,r,0,n);for(let s=0;s<9;s++)a(0,.058,t-(s+.5)*.4*e,5.39,.019,.324,S,0,r,0,n);for(const s of[-1,1])a(2.63*s,.57,t-1.8*e,.077,1.16,3.58,u,0,r,0,n),a(2.63*s,1.16,t-1.8*e,.095,.09,3.58,o,2,r,0,n),a(1.95*s,.072,t-1.8*e,.056,.024,3.58,o,1.2,r,0,n),M("cylinder",3.16*s,.23,t,.53,1.03,.53,T,0,r,0,0,0,L/2),a(3.41*s,2.42,t,.29,4.84,.49,S),a(3.41*s,4.32,t,.32,.75,.52,o,2.77),Z(3.41*s,4.32,t,2.7,o)}for(let e=0;e<10;e++)a(0,.022,-3.11-e*.72,10.6,.016,.035,U,.29,-1);Y(0,.054,-10.86,1.05,o,1.67)}function B0(o){a(0,.56,-5.66,10.1,1.12,2.12,u),a(0,1.18,-5.66,10.1,.12,1.88,_),b(0,-5.66,10.1,2.31);const e=N;for(let t=0;t<20;t++){const n=s=>{s.elements[12]=e+(t*.5+p[6]*1.34)%10-5};a(0,1.25,-5.66,.4,.034,1.74,u,0,r,0,n),t%5===0&&(a(0,1.59,-5.66,.64,.65,.73,T,0,r,0,n),a(0,1.59,-5.284,.5,.1,.034,o,1.7,r,0,n))}for(const t of[-1,1]){h(t*3.57,.67,-7.61,.87,1.34,_),h(t*3.57,1.35,-7.61,.86,.17,o,1.7),h(t*3.57,2.46,-7.61,.48,2.12,u),b(t*3.57,-7.61,1.54,1.54);const n=e0(t*3.57,3.3,-7.61,"z",()=>t*Math.sin(p[6]*2.1+t)*.42);M("cylinder",t*3.57,3.3,-7.61,.69,1.04,.69,E,0,r,0,L/2),a(t*2.43,3.3,-7.61,2.51,.5,.65,E,0,r,0,n),a(t*1.27,3.3,-6.66,.49,.49,2.48,u,0,r,0,n),h(t*1.27,2.92,-5.65,.33,.83,E,0,r,"taper",n),h(t*1.27,2.46,-5.65,.2,.19,o,1.7,r,"cylinder",n);for(const s of[-.24,.24])a(t*1.27+s,2.26,-5.65,.086,.51,.12,T,0,r,0,n);for(let s=0;s<2;s++){const c=t*(3.93-s*2.72);h(c,4.4,-10.38,.85,8.8,u),h(c,10.45,-10.38,.69,3.31,S,0,r,"taper");for(let d=0;d<5;d++)h(c,2.5+d*1.47,-10.38,.89,.11,o,1.46);b(c,-10.38,1.75,1.75)}}}function F0(o){for(const e of[-1,1])a(e*4.09,2.32,-6.31,.47,4.65,.71,u),M("cylinder",e*3.37,3.18,-6.31,.12,1.6,.12,o,1.55,r,0,0,0,L/2);M("cylinder",0,3.18,-6.31,1.2,5.41,1.2,14399878,0,r,0,0,0,L/2);for(const[e,t]of[5842971,15222076,_,16366144].entries())M("cylinder",-1.82+[0,.84,1.68,3.55][e],3.18,-6.31,1.23,.29,1.23,t,.61,r,0,0,0,L/2);a(0,.31,-6.31,9.59,.63,3.44,S),b(0,-6.31,9.59,3.44);for(let e=0;e<23;e++)a(-4+e*.36,.31,-4.56,.24,.34,.09,o,0,r,3)}function I0(o){a(0,3.56,-7.05,9.4,7.12,.82,u),a(0,3.56,-6.55,9.16,6.88,.24,_),b(0,-7.05,9.4,1.45),Y(0,3.04,-6.33,2.74,o,1.36,r,0);for(let t=0;t<27;t++){const n=-2.02+t*.155;M("box",-2.24*Math.sin(n),3.04+2.24*Math.cos(n),-6.24,.082,t%5===0?.46:.22,.092,t<5?16735062:U,.76,-1,0,0,0,n)}const e=e0(0,3.04,-6.16,"z",(t,n)=>1.94-n*2.71+.035*Math.cos(t*3.2));a(0,4.14,-6.16,.1,2.2,.12,E,1.5,-1,0,(t,n)=>e(t,n,i[8])),M("cylinder",0,3.04,-6.11,.37,.35,.37,T,0,r,0,L/2);for(const t of[-1,1])for(let n=0;n<10;n++)a(t*3.76,1.14+n*.47,-6.26,.62,.24,.18,o,.25,r,3)}function T0(o){b(0,-6.76,7.63,7.63);for(let t=0;t<4;t++)h(0,t*.35+.18,-6.76,3.87-t*.25,.34,t===2?o:u,t===2?1.75:0,r,"octagon");for(let t=0;t<5;t++){const n=e0(0,4.75,-6.76,t%2?"y":"z",c=>t*.78+c*.07+p[11]*(.28+.085*t)),s=3.1-t*.27;Y(0,4.75,-6.76,s,t%2?E:T,.15,r,t*.46,n),Y(0,4.75,-6.76,s-.12,o,1.65,r,t*.46,n);for(let c=0;c<8;c++){const d=c*L*.25,l=s*Math.sin(d);M("box",s*Math.cos(d),4.75+l*Math.cos(t*.46),-6.76+l*Math.sin(t*.46),.34,.36,.33,t%2?E:u,.21,r,0,t*.46,0,d,n)}}M("orb",0,4.75,-6.76,1.58,1.58,1.58,U,1.32,r,2),Z(0,4.75,-6.76+1.51,12,U);for(const t of[-1,1])for(const n of[-1,1]){h(t*3.85,5.49,-6.76+n*2.52,.41,11,S);for(let s=0;s<9;s++)h(t*3.85,2.7+s*.95,-6.76+n*2.52,.52,.13,s%2?E:U,1.47)}h(0,19.6,-6.76,.19,28.9,o,3.47,r,"cylinder",(t,n,s)=>{t.elements[0]*=s+.001,t.elements[10]*=s+.001})}function U0(o){for(const e of[-1,1]){const t=2.87*e;a(t,2.33,-6.84,4.86,4.66,4.04,u),b(t,-6.84,4.86,4.04),a(t,2.29,-4.74,4.47,4.29,.24,_),a(t,1.1,-4.57,1.17,2.18,.25,Q),a(t+.37,1.12,-4.412,.09,.45,.05,o,1.37);for(const n of[1.13,3.28])for(const s of[-1.41,0,1.41])n<2&&s===0||(a(t+s,n,-4.57,1.047,1.23,.13,E,1.85),a(t+s,n,-4.47,.052,1.23,.12,_));for(const n of[2.22,4.62])a(t,n,-6.41,5.08,.19,5.27,T),a(t,n,-3.74,4.95,.08,.07,o,.92);Z(t,3.17,-4.35,4.68,E);for(let n=0;n<5;n++)M("box",t,4.93+.136*n,-5.11-.65*n,3.67,.11,.6,3102610,0,r,0,.215)}}function G0(o){a(0,4.71,-7.23,10.54,9.42,5.82,Q,0,r,1),b(0,-7.23,10.54,5.82),a(0,4.74,-4.26,3.69,9.56,.73,u),a(0,7.23,-3.86,3.32,3.45,.19,_),a(0,7.23,-3.72,2.53,.76,.14,o,2.5),a(0,7.23,-3.72,.76,2.53,.14,o,2.5),Z(0,7.23,-3.58,7,o),a(0,1.59,-3.86,3.07,3.18,.28,_);for(const e of[-1,1]){a(e*.77,1.59,-3.67,1.33,2.85,.14,U,.48),a(e*5.08,4.76,-4.27,.32,9.52,.23,T);for(let t=1;t<=4;t++)a(e*3.39,2*t,-4.24,3.34,.21,.26,T)}a(0,3.39,-3.21,6.41,.21,1.45,T),a(0,3.39,-2.47,6.39,.1,.045,o,1.27)}function H0(o){for(let e=0;e<3;e++)c0(-3.26-e*3.37,4.56,6.2,o),a(0,5.97,-3.26-e*3.37,4.51,.11,.57,o,2.4);for(const e of[-1,1]){for(let t=0;t<6;t++)a(e*3.3,.62,-4-t,1.23,1.22,.97,S),a(e*3.3,1.3,-4-t,1.24,.13,.98,T);b(e*3.3,-6.5,1.23,6)}a(2.61,3.28,-5.29,.56,1.73,.49,_),h(2.61,1.4,-5.29,.081,2.8,u),b(2.61,-5.29,.38,.38);for(let e=0;e<3;e++){const t=n=>{const s=i[9];n.elements[14]-=e===0?.38*s:e===2?.38*(1-s):.38*Math.abs(s*2-1)};M("cylinder",2.61,3.81-e*.51,-4.99,.205,.18,.205,[16733788,E,6815631][e],2.62,-1,0,L/2,0,0,t)}}for(r=0;r<12;r++){N=m[r].x,X=m[r].z;const o=t0[r];for(const e of[-1,1]){m0(e*9.07,-5.01,5.8,7.43,9+g()*19,Math.floor(g()*4)),r===0&&e===1||m0(e*9.07,5.86,5.24,6.74,8+g()*17,Math.floor(g()*4)),r!==0&&d0(e*4.19,8.96,-e),r!==0&&r!==4&&d0(e*4.19,2.28,-e);for(let t=0;t<6;t++){const n=e*(6.68+t*.98);a(n,.26,11.66,.8,.52,.35,u),a(n,.38,11.85,.62,.067,.06,o,.85)}b(e*9.13,11.66,5.72,.35)}switch(_0(o),r){case 0:P0(o);break;case 1:for(const e of[-1,1])for(const t of[-10.8,-5.9,-1.4,5.63])d0(e*4.19,t,-e);for(let e=0;e<7;e++)a(0,.01,-5.7+.55*e,6.1,.014,.23,6518667);break;case 2:D0(o);break;case 3:L0(o);break;case 4:for(let e=0;e<9;e++){const t=-10.45+e*2.24;c0(t,4.1,5.53,o),a(0,5.83,t,8.82,.21,2.23,S),a(0,5.29,t,1.47,.11,.42,o0,2.1),Z(0,5.19,t,2.57,o);for(const n of[-1,1])a(n*4.33,2.93,t,.23,5.86,2.24,Q),a(n*4.16,1.11,t,.18,.082,2.24,o,e%2===1?1.8:.48,e%2===1?r:-1)}for(const e of[-1,1])b(e*4.33,-1.49,.27,20.16);break;case 5:U0(o);break;case 6:B0(o);break;case 7:F0(o);break;case 8:I0(o);break;case 9:H0(o);break;case 10:G0(o);break;case 11:T0(o);break}}N=X=0,r=9,a(0,3.82,-42,150,.54,3.06,u);for(const o of[-1,1])a(0,3.79,-42+o*1.58,150,.1,.07,U,1.64),a(0,4.11,-42+o*.78,150,.21,.2,S);for(let o=-4;o<=4;o++){const e=o*15;h(e,1.92,-42,.54,3.84,u,0,r,"octagon"),h(e,3.3,-42,.93,.62,S,0,r,"octagon"),b(e,-42,1.08,1.08)}const K=o=>{o.elements[12]+=(p[9]*12+75)%188-75};for(let o=0;o<4;o++){const e=-28+o*8.7;a(e,5.62,-42,8.55,2.43,2.35,10796758,0,r,0,K),a(e,4.53,-42,8.41,.69,2.24,_,0,r,0,K),a(e,6.91,-42,7.95,.29,1.94,u,0,r,0,K);for(const t of[-1,1]){a(e,5.98,-42+1.18*t,8.55,1.18,.07,_,0,r,0,K),a(e,5.09,-42+1.18*t,8.55,.11,.085,U,2.03,r,0,K);for(let n=0;n<6;n++)a(e-3.47+1.35*n,5.98,-42+1.22*t,1.18,.83,.06,o0,.83,r,0,K);o===3&&(a(e+4.47,5.02,-42+t*.79,.36,.21,.49,o0,2.8,r,0,K),M("box",e+4.51,5.85,-42+t*.48,.59,1.82,.98,Q,0,r,0,0,0,.41,K))}}for(let o=0;o<(y?8:14);o++){r=[1,5,7,9,10,11][o%6];const e=g()*154,t=o%2===0?-1:1,n=5.8+g()*6.41,s=2.51+.43*(o%4),c=(o%4<2?15:-15)+t*1.31,d=r,l=f=>{f.elements[12]+=t*((e+p[d]*n)%154-77),f.elements[13]+=.08*Math.sin(p[d]*2.11+o)};a(0,s,c,2.99,.45,1.43,o%3===0?E:T,0,r,0,l),a(-.25*t,s+.39,c,1.92,.46,1.29,_,0,r,0,l),a(-.26*t,s+.64,c,1.54,.08,1.24,u,0,r,0,l),a(0,s-.25,c,2.48,.1,1.24,U,1.71,r,0,l);for(const f of[-1,1])a(1.51*t,s,c+f*.49,.09,.14,.43,o0,2.73,r,0,l),a(-1.51*t,s,c+f*.49,.08,.16,.37,16731730,2.03,r,0,l)}xt(v,W,i);const O0=gt(k,i,C),b0=[];for(const[o,e]of O){e.sort((l,f)=>+!!f.motion-+!!l.motion);const t=e.filter(l=>l.motion).length,n=V[o],s=new Q0(n,O0,e.length),c=new Float32Array(e.length*3),d=new i0;if(e.forEach(({matrix:l,color:f,zone:P,emissive:w,kind:a0},j)=>{s.setMatrixAt(j,l),s.setColorAt(j,d.setHex(f)),c.set([P,w,a0],j*3)}),n.setAttribute("cityAttrs",new v0(c,3)),s.name="City / "+o,s.frustumCulled=!1,s.receiveShadow=!y,s.castShadow=!y&&(o==="box"||o==="octagon"||o==="cylinder"),v.add(s),t){s.instanceMatrix.setUsage(S0);const l=new r0;b0.push(f=>{for(let P=0;P<t;P++){const w=e[P];l.copy(w.matrix),w.motion(l,f,i[w.zone]??1),s.setMatrixAt(P,l)}s.instanceMatrix.clearUpdateRanges(),s.instanceMatrix.addUpdateRange(0,t*16),s.instanceMatrix.needsUpdate=!0})}}const h0=[];for(let o=0;o<12;o++){const e=m[o];for(const t of[1,4]){if(t===1&&o%4===3||o+t>=12)continue;const n=m[o+t];for(const s of[-.17,.17])h0.push(e.x+s,.22,e.z+s,n.x+s,.22,n.z+s)}}const w0=new p0;w0.setAttribute("position",new n0(h0,3));const l0=new R0(w0,new $0({color:U,linewidth:1,dashSize:.54,gapSize:.17,transparent:!0,opacity:.64,depthWrite:!1,depthTest:!1}));l0.computeLineDistances(),l0.renderOrder=3,v.add(l0);function k0(o,e,t,n,s,c){k.value=o;let d=0;for(let f=0;f<12;f++)i[f]=Math.min(1,Math.max(0,t[f]||0)),p[f]+=i[f]*e,d+=i[f];R.value=d/12,C.value=c?1:0,l0.visible=c,I.visible=s;const l=m[n]||m[5];x.target.position.copy(l),x.position.set(l.x+18,38,l.z+24),H.intensity=.88+.76*R.value,A.position.set(l.x,3.61,l.z+2.27),A.color.setHex(t0[n]??U),A.intensity=12+(i[n]||0)*42+Math.cos(o*2)*1.4;for(const f of b0)f(o);G(o,n,i[n]||0),F()}function W0(o,e,t){if(Math.abs(o)>61||Math.abs(e)>46)return!1;const n=t?.18:.29;for(const[s,c,d,l,f]of s0)if(!(o<s-n||o>c+n||e<d-n||e>l+n)&&!(f===-2&&t)&&!(f>=0&&i[f]>.85))return!1;return!0}return k0(0,0,[],-1,!1,!1),{sites:m,update:k0,canWalk:W0}}export{Ct as createCity};
