// What stands on each banner. x runs right (0 is the middle of the wide banner), y up, z towards the viewer. The words sit at x < 0.
// U(r, distance, material); mat() then gives each material its colour c, gloss g and glow e.
const cloth = 'float kn=.5+.5*sin(p.y*70.+2.5*abs(fract(p.x*9.)-.5)*6.);c*=.86+.18*kn;g=.05;';
const LINE = (x0, y0, x1, y1) => `U(r,cp(p,vec3(${x0},${y0},-.6),vec3(${x1},${y1},-.6),.022),40.);`;
const put = (k, x, y, z, s, id, tilt = 0) => `{vec3 q=(p-vec3(${x},${y},${z}))/${s};q.xy=rt(q.xy,${tilt});U(r,wear(q,${k})*${s},${id}.);}`;
const pegs = list => `{float d=1e3;${list.map(([x, y]) => `d=min(d,bx(p-vec3(${x},${y},-.52),vec3(.035,.12,.05),.02));`).join('')}U(r,d,41.);}`;
const common = 'else if(id==40){c=#f7ecd9;g=.1;}else if(id==41){c=#d9a05b;g=.15;}';
const tree = (at, size, dots, id, flat = .0) => `{vec3 b=p-vec3(${at});float far=length(b-vec3(0,1.5,0))-1.9;if(far<.3){
  float d=cp2(b,vec3(0,0,0),vec3(.08,.7,0),.11,.085);d=min(d,cp2(b,vec3(.08,.7,0),vec3(-.12,1.5,0),.085,.055));d=min(d,cp2(b,vec3(.08,.7,0),vec3(.65,1.45,.05),.07,.04));d=min(d,cp2(b,vec3(-.12,1.5,0),vec3(-.55,2.25,0),.055,.025));d=min(d,cp2(b,vec3(-.12,1.5,0),vec3(.28,2.45,0),.055,.025));d=min(d,cp2(b,vec3(.02,1.,0),vec3(-.7,1.5,.05),.06,.03));d=min(d,cp2(b,vec3(.65,1.45,.05),vec3(1.,2.05,0),.04,.02));d=min(d,cp2(b,vec3(.65,1.45,.05),vec3(1.15,1.4,.05),.035,.02));U(r,d*.9,${id}.);
  for(int i=0;i<${dots.length};i++){vec3 q=b-FL[i];float l=length(q)-${size}*1.25;if(l>.12){U(r,l,${id + 1}.);continue;}q.xz=rt(q.xz,.35*sin(float(i)*2.4));q.yz=rt(q.yz,-.25-.3*sin(float(i)*1.7));q.xy=rt(q.xy,float(i));U(r,bloom(q,${size}),${id + 1}.);U(r,bloomC(q,${size}),${id + 2}.);}
 }else U(r,far,${id}.);}`;
const SPOTS = [[-.55, 2.3], [-.4, 2.0], [-.72, 1.98], [.3, 2.5], [.05, 2.15], [.42, 2.2], [-.15, 1.75], [1., 2.1], [.8, 1.75], [1.18, 1.45], [.95, 1.3], [-.72, 1.55], [-.45, 1.32], [.55, 1.55], [.3, 1.2], [-.95, 1.75], [.72, 2.38], [.2, 1.75], [-.2, 2.5], [1.3, 1.8], [-.98, 1.35], [.5, 1.9]];
const flowers = `const vec3 FL[${SPOTS.length}]=vec3[](${SPOTS.map(([x, y], i) => `vec3(${x.toFixed(2)},${y.toFixed(2)},${(.12 + .16 * Math.sin(i * 2.1)).toFixed(2)})`).join()});`;
const pot = (at, id) => `U(r,max(cn(p-vec3(${at})-vec3(0,.3,0),.3,.45,.3,.05),-cy(p-vec3(${at})-vec3(0,.62,0),.36,.12,.02)),${id}.);U(r,ty(p-vec3(${at})-vec3(0,.6,0),.43,.05),${id}.);`;
const LANTERN = (at, s = 1) => `{vec3 q=(p-vec3(${at}))/${s.toFixed(2)};U(r,lamp(q)*${s.toFixed(2)},50.);U(r,lampG(q)*${s.toFixed(2)},51.);}`;
const lantern = 'else if(id==50){c=#e0301e;e=#ff4a1c*.32;g=.2;}else if(id==51){c=#f6b52e;g=.6;}';
const CAKE = (at, turn = 0, lie = 0) => `{vec3 q=p-vec3(${at});q.xz=rt(q.xz,${turn});${lie ? 'q.yz=q.zy;' : ''}U(r,cake(q),52.);}`;
const cakes = (ats) => `else if(id==52){c=#2f7d3c;g=.25;${ats}}`;
const strings = (at, turn, lie = 0) => `{vec3 q=p-vec3(${at});q.xz=rt(q.xz,${turn});${lie ? 'q.yz=q.zy;' : ''}if(max(max(abs(q.x)-.42,abs(q.y)-.42),abs(q.z)-.24)<0.){float k=min(abs(abs(q.x)-.14),abs(abs(q.y)-.14));c=mix(#2f7d3c,#e9dcae,smoothstep(.042,.03,k));c*=.93+.07*sin(q.y*60.);}}`;

export const SCENES = {
  plain: {
    duck: { look: 'plain', at: [1.25, 0, .9], h: 3 }, low: '#ffb71f', top: '#ffcb3d',
    map: `U(r,min(cp(p,vec3(2.55,0,-.9),vec3(2.55,3.75,-.9),.06),cp(p,vec3(5.75,0,-.9),vec3(5.75,3.75,-.9),.06)),41.);U(r,cp(p,vec3(2.35,3.75,-.9),vec3(5.95,3.75,-.9),.06),41.);
      ${[[3.15, 1, 1, -.05], [4.15, 0, 2, .03], [5.15, 2, 3, -.03]].map(([x, k, id, a]) => `U(r,hang(p-vec3(${x},2.74,-.9)),42.);` + put(k, x.toFixed(2), '2.74', '-.9', '1.0', id, a.toFixed(2))).join('')}
      {float m;vec3 q=(p-vec3(4.75,0,.75))/.86;q.xz=rt(q.xz,-.3);float d=bear(q,m)*.86;U(r,d,10.+m);}
      U(r,bx(p-vec3(3.05,.3,.75),vec3(.3),.06),20.);{vec3 q=p-vec3(3.72,.3,.45);q.xz=rt(q.xz,.4);U(r,bx(q,vec3(.3),.06),21.);}{vec3 q=p-vec3(3.36,.9,.6);q.xz=rt(q.xz,-.25);U(r,bx(q,vec3(.3),.06),22.);}`,
    mat: `else if(id==1){c=#ff7d92;vec2 q=fract(vec2(p.x*4.6+floor(p.y*4.6)*.5,p.y*4.6))-.5;c=mix(c,#ffffff,smoothstep(.2,.16,length(q)));g=.05;}
      else if(id==2){c=fract(p.y*3.3)<.5?#2d6fe0:#fff6e6;${cloth}}else if(id==3){c=#3f9c6b;${cloth}}
      else if(id==10){c=#b8713a;g=.04;}else if(id==11){c=#f0d2a4;g=.04;}else if(id==12){c=#24140c;g=1.;}
      else if(id==20){c=#ef4b3a;}else if(id==21){c=#3aa0e8;}else if(id==22){c=#45b36b;}else if(id==42){c=#8a93a8;g=1.;}${common}`
  },
  films: {
    duck: { look: 'plain', at: [1.2, 0, 1.0], h: 3 }, low: '#2c3b86', top: '#1b2660',
    head: 'vec3 ph(vec3 p){p-=vec3(3.75,2.1,-.35);p.xz=rt(p.xz,.24);p.xy=rt(p.xy,-.06);return p;}',
    map: `{vec3 q=ph(p);U(r,bx(q,vec3(1.08,1.98,.12),.11),1.);U(r,bx(q-vec3(0,0,.09),vec3(.97,1.84,.05),.04),2.);U(r,wear((q-vec3(0,.18,.32))/1.05,1)*1.05,3.);U(r,hang((q-vec3(0,.18,.3))/1.05)*1.05,42.);
      {vec3 k=q-vec3(-.62,-1.38,.24);U(r,cy(k.xzy,.27,.07,.05),4.);float tr=max(max(-k.x-.09,k.x*.5+abs(k.y)*.87-.075),-9.);U(r,ex(tr,k.z-.07,.06,.03),5.);}
      U(r,bx(q-vec3(.28,-1.38,.18),vec3(.5,.07,.05),.05),6.);}
      ${[[5.35, 3.55, .1, .42, .2], [2.35, 3.75, .1, .3, -.25], [5.45, 1.9, .5, .27, -.2]].map(([x, y, z, s, a]) => `{vec3 q=(p-vec3(${x},${y},${z}))/${s};q.xy=rt(q.xy,${a.toFixed(2)});q.y+=.5;U(r,ex(heart(q.xy)-.05,q.z,.2,.14)*${s}*.9,7.);}`).join('')}
      {vec3 q=p-vec3(4.95,.36,1.);q.xz=rt(q.xz,-.35);U(r,bx(q,vec3(.42,.34,.3),.07),8.);U(r,cy((q-vec3(0,0,.36)).xzy,.22,.12,.04),9.);U(r,cy((q-vec3(0,0,.44)).xzy,.15,.07,.03),12.);U(r,bx(q-vec3(-.2,.4,0),vec3(.12,.08,.1),.03),9.);}`,
    mat: `else if(id==1){c=#f4f1ff;g=.8;}else if(id==2){vec3 q=ph(p);c=mix(#ffb84d,#ff6f91,smoothstep(1.6,-1.6,q.y));e=c*.35;g=.5;}else if(id==3){c=#fff4dc;vec3 q=(ph(p)-vec3(0,.18,.32));vec2 k=fract(vec2(q.x*4.2+floor(q.y*4.2)*.5,q.y*4.2))-.5;c=mix(c,#e8402f,smoothstep(.2,.16,length(k)));g=.05;}
      else if(id==4){c=#ffffff;}else if(id==5){c=#e2382a;}else if(id==6){vec3 q=ph(p);c=q.x<.18?#ffffff:#ffd0b8;}else if(id==7){c=#ff4d6d;e=#ff4d6d*.18;g=.9;}else if(id==8){c=#ffd43b;g=.4;}else if(id==9){c=#2a2f45;g=.8;}else if(id==12){c=#7fd0ff;e=#7fd0ff*.25;g=1.;}else if(id==42){c=#d9d4ea;g=1.;}`
  },
  noel: {
    duck: { look: 'noel', at: [1.2, .15, 1.0], h: 3 }, low: '#1d6a4b', top: '#0f4a35', back: 4.4, ground: '.12+.07*sin(p.x*1.1+1.)*cos(p.z*.9)', floor: 'c=mix(#e3eefa,c,smoothstep(.3,.9,p.y));g=.15;', sun: 'vec3(1.7,1.6,1.5)',
    map: `U(r,fir(p-vec3(2.5,0,-1.9),1.35),1.);U(r,fir(p-vec3(5.75,0,-1.2),1.15),1.);U(r,fir(p-vec3(.45,0,-2.6),1.0),1.);U(r,fir(p-vec3(-4.75,0,-2.9),.8),1.);
      {vec3 q=p-vec3(4.15,0,-.9);q.xz=rt(q.xz,.3);U(r,bx(q-vec3(0,.72,0),vec3(.85,.72,.65),.04),2.);vec3 f=vec3(abs(q.x),q.yz);f-=vec3(0,2.12,0);f.xy=rt(f.xy,-.72);float ro=bx(f-vec3(.72,-.02,0),vec3(.8,.07,.86),.05);U(r,max(abs(q.x)*.66+q.y-2.05,max(1.35-q.y,abs(q.z)-.62))*.8,2.);U(r,ro,3.);U(r,bx(f-vec3(.7,.1,0),vec3(.82,.09+.03*sin(f.x*7.),.9),.08)*.9,4.);
       U(r,bx(q-vec3(0,.48,.66),vec3(.24,.46,.04),.03),5.);U(r,length(q-vec3(.15,.48,.72))-.035,8.);vec3 w=vec3(abs(q.x)-.55,q.y-.85,q.z-.66);U(r,bx(w,vec3(.19,.2,.03),.02),6.);U(r,min(bx(w,vec3(.018,.2,.05),.01),bx(w,vec3(.19,.018,.05),.01)),7.);U(r,bx(w-vec3(0,-.23,.03),vec3(.24,.04,.08),.03),4.);
       U(r,tz(q-vec3(0,1.42,.7),.17,.06),9.);U(r,bx(q-vec3(-.45,2.2,-.2),vec3(.15,.4,.15),.03),10.);U(r,bx(q-vec3(-.45,2.62,-.2),vec3(.19,.07,.19),.06),4.);}
      U(r,gift(p-vec3(2.75,.42,.55),vec3(.36,.32,.32)),11.);U(r,bow(p-vec3(2.75,.42,.55),vec3(.36,.32,.32)),12.);U(r,gift(p-vec3(3.45,.32,1.1),vec3(.26,.22,.26)),13.);U(r,bow(p-vec3(3.45,.32,1.1),vec3(.26,.22,.26)),14.);
      {vec3 q=p-vec3(5.35,.1,.7);float d=cp(q,vec3(0,0,0),vec3(0,1.05,0),.085);vec3 k=q-vec3(-.2,1.05,0);d=min(d,k.y>0.?tz(k,.2,.085):length(vec3(max(abs(abs(k.x)-.2),0.),k.y,k.z))-.085);U(r,d*.9,15.);}
      ${LINE('2.3', '4.35', '7.', '4.2')}${put(0, 3.05, 3.55, -.6, '.92', 16, '-.05')}${put(1, 4.2, 3.48, -.6, '.86', 17, '.04')}${put(0, 5.3, 3.5, -.6, '.88', 18, '-.03')}${pegs([[2.75, 4.12], [3.35, 4.12], [3.98, 4.08], [4.42, 4.07], [5.0, 4.06], [5.58, 4.04]])}`,
    mat: `else if(id==1){c=#2f8f57;g=.05;float h=fract((p.y-.1)*1.45);c=mix(c,#1f6f45,h*.6);float s=smoothstep(.1,.0,abs(fract(p.y*1.42+.06*sin(atan(p.z+2.,p.x)*7.))-.5)-.12);c=mix(c,#f4fafc,s*.92);if(p.y<.27)c=#7a4a28;}
      else if(id==2){c=#c77a45;c*=.82+.2*smoothstep(.0,.12,abs(fract(p.y*4.2)-.5));}else if(id==3){c=#8c3b26;}else if(id==4){c=#f7fbff;g=.1;}else if(id==5){c=#c22f24;}else if(id==6){c=#ffd978;e=#ffb740*1.1;}else if(id==7){c=#fff3dc;}else if(id==8){c=#ffd43b;g=1.;}else if(id==9){c=#2f8f57;}else if(id==10){c=#a7503a;}
      else if(id==11){c=#e23a2c;}else if(id==12){c=#ffe9b8;}else if(id==13){c=#ffd043;}else if(id==14){c=#e23a2c;}else if(id==15){c=fract((p.y+p.x*.8)*3.4)<.5?#e02c22:#ffffff;g=.9;}
      else if(id==16){c=#d92e24;float b=abs(p.y-3.52);if(b<.17)c=b<.12&&sin(p.x*26.)*cos((p.y-3.52)*26.)>.1?#d92e24:#fff6e8;${cloth}}else if(id==17){c=#ffffff;vec2 q=vec2(fract(p.x*4.)-.5,fract(p.y*4.)-.5);c=(abs(q.x)<.25?#d92e24:#fff4e2);c=mix(c,abs(q.y)<.25?#d92e24:#fff4e2,.5);g=.05;}else if(id==18){c=#ffce45;float b=abs(p.y-3.5);if(b<.13)c=sin(p.x*30.)>0.?#2f8f57:#fff6e8;${cloth}}${common}`
  },
  moi: {
    duck: { look: 'moi', at: [1.2, 0, 1.0], h: 3 }, low: '#7a4fc4', top: '#4a2a86', back: 4.6,
    head: `const vec3 BL[7]=vec3[](vec3(3.35,3.25,-.9),vec3(4.1,3.75,-1.1),vec3(4.75,3.15,-.8),vec3(5.4,3.7,-1.),vec3(3.95,2.7,-.55),vec3(5.35,2.65,-.6),vec3(2.7,3.8,-1.2));`,
    map: `for(int i=0;i<7;i++){vec3 q=p-BL[i];float l=length(q)-.62;if(l>.2){U(r,l,1.+float(i));continue;}U(r,sm(el(q,vec3(.42,.5,.42)),el(q-vec3(0,-.52,0),vec3(.07,.06,.07)),.06),1.+float(i));}
      for(int i=0;i<7;i++)U(r,cp(p,BL[i]-vec3(0,.55,0),vec3(4.45,1.05,-.2),.012),40.);
      ${[[2.6, 1.15, .42], [3.35, .8, .38], [5.55, 1.3, .42], [6.3, .9, .4], [.2, .85, .4], [-.7, .6, .36], [-1.55, .95, .4], [-4.6, .75, .42], [-3.75, .45, .36], [-5.4, 1.1, .4]].map(([x, h, w]) => `U(r,bx(p-vec3(${x.toFixed(2)},${h},-2.6),vec3(${w},${h},.4),.1),20.);`).join('')}
      {vec3 q=p-vec3(4.45,.52,.0);U(r,gift(q,vec3(.62,.5,.5)),10.);U(r,bow(q,vec3(.62,.5,.5)),11.);}{vec3 q=p-vec3(3.3,.32,.75);q.xz=rt(q.xz,.3);U(r,gift(q,vec3(.36,.3,.34)),12.);U(r,bow(q,vec3(.36,.3,.34)),13.);}{vec3 q=p-vec3(5.45,.27,.85);q.xz=rt(q.xz,-.3);U(r,gift(q,vec3(.3,.26,.3)),14.);U(r,bow(q,vec3(.3,.26,.3)),11.);}
      ${[[2.55, 2.35, -.3, .3], [6., 2.05, .1, .26], [3.05, 1.75, -.4, .2]].map(([x, y, z, s]) => `U(r,ex(star((p-vec3(${x},${y},${z})).xy,${s})-.04,p.z-${z.toFixed(2)},.09,.06)*.85,15.);`.replace('--', '+')).join('')}
      if(p.y<.12){vec2 i=floor(p.xz*2.6),f=(fract(p.xz*2.6)-.5)/2.6;float h=hs(i+7.);f-=.08*vec2(cos(h*40.),sin(h*40.));vec3 q=vec3(f.x,p.y-.02,f.y);q.xz=rt(q.xz,h*6.);U(r,bx(q,vec3(.055,.014,.03),.01),h>.45?30.+floor(h*18.)-8.:0.);}`,
    mat: `else if(id<=7){c=id==1?#ff5f7e:id==2?#ffd043:id==3?#45b8f2:id==4?#ff8a3c:id==5?#5cc98a:id==6?#ff5f7e:#a98bff;g=1.6;}
      else if(id==20){float t=hs(floor(vec2(p.x*1.1,3.)));c=mix(#6a49b8,#8a64d6,t);vec2 q=fract(p.xy*vec2(4.6,3.6))-.5;vec2 k=floor(p.xy*vec2(4.6,3.6));if(p.z>-2.25&&max(abs(q.x)-.22,abs(q.y)-.27)<0.){float o=hs(k);if(o>.38){c=#ffe08a;e=#ffc04a*.8;}else c=#5d40a4;}}
      else if(id==10){c=#ffd043;}else if(id==11){c=#e8402f;}else if(id==12){c=#ff6f91;}else if(id==13){c=#fff4dc;}else if(id==14){c=#45b8f2;}else if(id==15){c=#ffd65a;e=#ffc23a*.3;g=1.;}
      else if(id>=30&&id<40){int k=id%5;c=k==0?#ffd043:k==1?#ff5f7e:k==2?#45b8f2:k==3?#ffffff:#5cc98a;}${common}`
  },
  sam: {
    duck: { look: 'tet', at: [1.2, 0, 1.0], h: 3 }, low: '#ff9fb4', top: '#ffd9cf', head: flowers,
    map: `U(r,min(cp(p,vec3(2.5,0,-.9),vec3(2.5,3.8,-.9),.06),cp(p,vec3(4.95,0,-.9),vec3(4.95,3.8,-.9),.06)),41.);U(r,cp(p,vec3(2.3,3.8,-.9),vec3(5.15,3.8,-.9),.06),41.);
      ${[[3.1, 3, 1, -.03], [4.2, 3, 2, .03]].map(([x, k, id, a]) => `U(r,hang(p-vec3(${x},2.8,-.9)),42.);` + put(k, x, '2.8', '-.9', '1.05', id, a)).join('')}
      ${tree('5.35,.55,-.9', '.17', SPOTS, 5)}${pot('5.35,0,-.9', 8)}
      {vec3 q=p-vec3(3.05,.52,.6);q.xz=rt(q.xz,.25);U(r,max(bx(q,vec3(.42,.52,.24),.03),-bx(q-vec3(0,.3,0),vec3(.38,.5,.2),.02)),10.);U(r,tz(vec3(q.x,max(q.y-.5,0.),abs(q.z)-.22),.17,.025),12.);U(r,ex(b2(q.xy-vec2(0,-.02),vec2(.15))-.02,q.z-.245,.012,.01),13.);}
      {vec3 q=p-vec3(4.1,.4,.95);q.xz=rt(q.xz,-.25);U(r,max(bx(q,vec3(.34,.4,.2),.03),-bx(q-vec3(0,.3,0),vec3(.3,.4,.16),.02)),11.);U(r,tz(vec3(q.x,max(q.y-.38,0.),abs(q.z)-.18),.14,.022),12.);}
      ${CAKE('5.05,.42,.85', '-.3')}`,
    mat: `else if(id==1||id==2){c=id==1?#d92e24:#ffb52e;vec2 q=vec2(p.x*3.6+floor(p.y*3.6)*.5,p.y*3.6);q=fract(q)-.5;float a=atan(q.y,q.x);c=mix(c,id==1?#ffd45e:#fff3cf,smoothstep(.03,.0,length(q)-.17-.07*cos(a*5.)));g=.25;}
      else if(id==5){c=#6b4028;}else if(id==6){c=#ff8fab;g=.1;}else if(id==7){c=#ffd043;}else if(id==8){c=#3a78c2;g=.9;}else if(id==10){c=#e2382a;}else if(id==11){c=#3f9c6b;}else if(id==12){c=#fff1d0;}else if(id==13){c=#ffd45e;}else if(id==42){c=#8a93a8;g=1.;}${lantern}${cakes(strings('5.05,.42,.85', '-.3'))}${common}`
  },
  tao: {
    duck: { look: 'tet', at: [1.15, .3, 1.0], h: 2.85 }, low: '#2f97de', top: '#6cc4f5', back: 4.6, floor: 'float w=sin(length(p.xz-vec2(3.75,.2))*9.);c=mix(c,#c9efff,smoothstep(.75,.98,w)*smoothstep(3.2,.6,length(p.xz-vec2(3.75,.2)))*smoothstep(.3,.0,p.y));g=1.6;',
    head: `float carp(vec3 p,out float m){m=0.;p-=vec3(3.8,1.75,0);float R=1.15,a=atan(p.x+.25,p.y+.55);vec3 q=vec3(a*R,length(p.xy+vec2(.25,.55))-R,p.z);float u=q.x+.15;
      float w=mix(.47,.13,smoothstep(.1,-1.5,u))*sqrt(clamp((1.28-u)/.75,0.,1.));float d=(length(vec2(q.y,q.z*1.25))-w)*.6;d=max(d,max(u-1.28,-1.6-u));d=sm(d,el(q-vec3(.75,-.02,0),vec3(.5,.42,.36)),.12);
      vec3 t=q-vec3(-1.62,0,0);t.y=abs(t.y);t.xy=rt(t.xy,-.62);float f=el(t-vec3(-.38,.0,0),vec3(.5,.19,.06));t=q-vec3(-.15,.5,0);t.xy=rt(t.xy,.25);f=min(f,el(t,vec3(.55,.24,.05)));t=vec3(q.x-.35,q.y+.3,abs(q.z)-.3);t.xy=rt(t.xy,.7);t.yz=rt(t.yz,.5);f=min(f,el(t+vec3(.2,.1,0),vec3(.36,.15,.045)));if(f<d){d=f;m=1.;}
      f=length(vec3(q.x-.86,q.y-.1,abs(q.z)-.3))-.115;if(f<d){d=f;m=2.;}f=length(vec3(q.x-.9,q.y-.11,abs(q.z)-.375))-.065;if(f<d){d=f;m=3.;}f=cp(vec3(q.xy,abs(q.z)),vec3(1.12,-.12,.12),vec3(1.3,-.42,.2),.025);if(f<d){d=f;m=1.;}return d*.8;}
      float leaf(vec3 p,float s){float d=cy(p,s,.045,.03);return max(d,-(ex(max(abs(p.z)-.3*max(p.x,0.),-p.x),p.y,.3,.01)));}
      float lotus(vec3 p){float d=1e3;for(int k=0;k<3;k++){float n=8.,a=atan(p.z,p.x)+float(k)*.4,w=6.28318/n;a=mod(a+w*.5,w)-w*.5;float l=length(p.xz);vec3 q=vec3(l*cos(a)-.13-.1*float(k),p.y-.22+.05*float(k),l*sin(a));q.xy=rt(q.xy,.45+.33*float(k));d=min(d,el(q,vec3(.075,.27,.13)));}return d*.7;}`,
    map: `{float m,l=length(p-vec3(3.6,1.9,0))-2.3;if(l<.2){float d=carp(p,m);U(r,d,1.+m);}else U(r,l,1.);}
      U(r,leaf(p-vec3(1.15,.22,1.),1.12),5.);U(r,cy(p-vec3(1.15,.08,1.),.9,.12,.05),6.);U(r,leaf(p-vec3(5.25,.06,1.),.62),5.);U(r,leaf(p-vec3(2.75,.05,1.35),.42),5.);U(r,leaf(p-vec3(-.9,.05,-.9),.6),5.);U(r,leaf(p-vec3(-4.2,.05,-1.2),.7),5.);
      U(r,lotus(p-vec3(5.25,.12,1.)),7.);U(r,lotus((p-vec3(-4.2,.1,-1.2))/.9)*.9,7.);U(r,length(p-vec3(5.25,.36,1.))-.1,8.);
      ${[[2.7, .5, -.2, .12], [2.45, 1.05, 0, .08], [3.0, .95, .3, .07], [2.2, .55, .3, .07], [5.0, .55, .1, .1], [5.35, 1.15, 0, .08], [4.75, .95, .4, .06], [2.75, 1.5, .1, .06], [5.6, .7, -.2, .07]].map(([x, y, z, s]) => `U(r,el(p-vec3(${x},${y},${z}),vec3(${s},${(s * 1.25).toFixed(3)},${s})),9.);`).join('')}
      {vec3 q=p-vec3(2.55,.02,0);U(r,ty(q,.42,.06),9.);q=p-vec3(5.05,.02,.1);U(r,ty(q,.42,.06),9.);}
      ${[[5.2, 3.55, -2.2, .95], [2.3, 3.9, -2.8, .75], [-4.6, 1.1, -3.1, .8], [-.6, .95, -3.2, .7], [6.2, 1.1, -2.6, .9]].map(([x, y, z, s]) => `U(r,cloud(p-vec3(${x.toFixed(2)},${y},${z}),${s}),10.);`).join('')}`,
    mat: `else if(id==1){vec3 k=p-vec3(3.8,1.75,0);float R=1.15,a=atan(k.x+.25,k.y+.55);vec2 q=vec2(a*R,length(k.xy+vec2(.25,.55))-R);c=mix(#ff9a2e,#e8321f,smoothstep(-.12,.2,q.y));if(q.x<.55){vec2 s=vec2(q.x*6.5,q.y*7.);s.x+=.5*mod(floor(s.y),2.);float l=length(fract(s)-vec2(.75,.5));c=mix(c,#ffd257,smoothstep(.1,.0,abs(l-.5))*.75);}c=mix(c,#fff0d2,smoothstep(-.2,-.38,q.y));g=1.;}
      else if(id==2){c=#ffbf3f;g=.8;}else if(id==3){c=#ffffff;g=.8;}else if(id==4){c=#1a1012;g=1.2;}else if(id==5){c=#3fa35c;vec2 q=p.xz-(p.x<0.?(p.x<-2.?vec2(-4.2,-1.2):vec2(-.9,-.9)):p.x>4.?vec2(5.25,1.):p.z>.0&&p.x>2.33?vec2(2.75,1.35):vec2(1.15,1.));c=mix(c,#7cc874,smoothstep(.12,.0,abs(fract(atan(q.y,q.x)*2.07)-.5)));g=.5;}else if(id==6){c=#2f7d47;}else if(id==7){c=mix(#ff6f9c,#fff0f4,smoothstep(.5,.05,p.y));g=.2;}else if(id==8){c=#ffd043;}else if(id==9){c=#dff5ff;g=1.4;}else if(id==10){c=#ffffff;g=.05;}`
  },
  tatnien: {
    duck: { look: 'tet', at: [1.2, 0, 1.0], h: 3 }, low: '#ef9436', top: '#ffbf57', head: flowers, sun: 'vec3(1.7,1.45,1.1)',
    floor: 'if(p.y<.12){vec2 q=p.xz*1.15;q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);c=mix(#d9793f,#c4622f,hs(floor(q)));c=mix(c,#f0b27a,smoothstep(.47,.49,max(f.x,f.y)));g=.25;c=mix(c,#f0a24a,smoothstep(-1.4,-3.2,p.z));}',
    map: `{vec3 q=p-vec3(4.05,0,-.35);U(r,max(cy(q-vec3(0,1.28,0),.88,.72,.14),-cy(q-vec3(0,1.75,0),.78,.6,.1)),1.);U(r,ty(q-vec3(0,1.98,0),.86,.075),1.);vec3 h=vec3(abs(q.x)-1.,q.y-1.55,q.z);U(r,tz(h.zyx,.17,.05),1.);U(r,cy(q-vec3(0,1.82,0),.8,.05,.02),2.);
       ${[[-.32, .1, .3], [.36, .15, -.35], [.02, -.42, .15]].map(([x, z, a], i) => `{vec3 k=q-vec3(${x},${1.95 + i * .05},${z});k.xz=rt(k.xz,${a});k.yz=rt(k.yz,${(.45 - i * .3).toFixed(2)});U(r,cake(k),53.);}`).join('')}
       ${[0, 2.1, 4.2].map(a => `U(r,bx(q-vec3(${(Math.sin(a + .5) * .75).toFixed(2)},.26,${(Math.cos(a + .5) * .75).toFixed(2)}),vec3(.24,.3,.24),.08),3.);`).join('')}
       for(int i=0;i<5;i++){float a=float(i)*1.256+.3;vec3 k=q-vec3(.42*sin(a),.12,.3*cos(a)+.55);k.x+=.05*sin(k.y*9.+a*3.);float h=.24+.1*sin(a*5.);U(r,cn(k-vec3(0,h,0),.15,.015,h,.012)*.7,4.);}
       U(r,cp(q,vec3(-.7,.1,.75),vec3(.55,.1,.95),.095),5.);U(r,cp(q,vec3(-.45,.1,1.05),vec3(.75,.1,.6),.09),5.);U(r,cp(q,vec3(-.55,.26,.8),vec3(.55,.25,.88),.085),5.);
       {float d=length(q-vec3(-.3,2.7,-.45))-.2;d=sm(d,length(q-vec3(.02,2.95,-.45))-.3,.18);d=sm(d,length(q-vec3(-.22,3.3,-.45))-.24,.2);d=sm(d,length(q-vec3(.1,3.6,-.45))-.27,.2);d=sm(d,length(q-vec3(.38,3.85,-.45))-.16,.2);U(r,d,6.);}}
      ${tree('5.7,.55,-1.3', '.17', SPOTS, 7)}${pot('5.7,0,-1.3', 10)}
      ${CAKE('2.6,.42,1.05', '.25')}${CAKE('5.45,.22,.9', '.2', 1)}${CAKE('5.4,.64,.88', '-.15', 1)}
      ${LANTERN('2.65,3.35,-.8', .95)}${LANTERN('5.35,3.7,-.4', .8)}${LANTERN('-.45,3.9,-2.2', .7)}`,
    mat: `else if(id==1){c=#8b8f9c;g=1.8;}else if(id==2){c=#cfa45a;g=1.;}else if(id==3){c=#9c5a3c;g=.05;}else if(id==4){c=#ffb03a;e=mix(#ffd257,#ff5a14,smoothstep(.1,.7,p.y))*1.5;}else if(id==5){c=#7a4a28;g=.05;}else if(id==6){c=#fff6ea;g=.0;}
      else if(id==7){c=#5f3a22;}else if(id==8){c=#ffc928;g=.1;}else if(id==9){c=#e0701c;}else if(id==10){c=#b23a26;g=.9;}else if(id==53){c=#2f7d3c;c*=.9+.1*sin(p.x*50.);}${lantern}${cakes(strings('2.6,.42,1.05', '.25') + strings('5.45,.22,.9', '.2', 1) + strings('5.4,.64,.88', '-.15', 1))}`
  },
  tet: {
    duck: { look: 'tet', at: [1.2, 0, 1.0], h: 3 }, low: '#d42d1f', top: '#a81712', head: flowers, back: 4.4,
    map: `U(r,tz(p-vec3(4.05,2.15,-2.3),1.95,.09),1.);U(r,cy((p-vec3(4.05,2.15,-2.55)).xzy,1.95,.06,.04),2.);
      ${tree('4.2,.6,-1.', '.2', SPOTS, 5)}${pot('4.2,0,-1.', 8)}
      {vec3 q=p-vec3(5.75,1.0,-.5);U(r,(length(q-vec3(0,.35,0))-.72+.05*sin(q.x*17.)*sin(q.y*16.)*sin(q.z*17.))*.75,10.);float l=length(q-vec3(0,.35,0))-.95;if(l<.2){float f=1e3;for(int i=0;i<34;i++){float y=1.-(float(i)+.5)/17.,a=float(i)*2.39996;f=min(f,length(q-vec3(0,.35,0)-.74*vec3(sqrt(1.-y*y)*cos(a),y,sqrt(1.-y*y)*sin(a)))-.1);}U(r,f,11.);}else U(r,l,10.);}${pot('5.75,0,-.5', 12)}
      ${[[2.75, .55, .55, .22, .1], [3.25, .5, .95, -.2, -.12]].map(([x, y, z, a, b]) => `{vec3 q=p-vec3(${x},${y},${z});q.xz=rt(q.xz,${a});q.xy=rt(q.xy,${b});U(r,fold(q/1.1)*1.1,13.);U(r,cy((q-vec3(0,.05,.045)).xzy,.15,.02,.01),14.);U(r,bx(q-vec3(0,.36,.04),vec3(.31,.1,.014),.01),15.);}`).join('')}
      ${CAKE('4.5,.42,.75', '-.2')}${CAKE('5.3,.22,1.05', '.15', 1)}
      ${LANTERN('2.75,3.55,-.6', .95)}${LANTERN('5.55,3.75,-.9', .85)}${LANTERN('-.4,3.95,-2.4', .7)}${LANTERN('-5.1,3.6,-2.4', .8)}`,
    mat: `else if(id==1){c=#ffc23a;g=1.2;}else if(id==2){c=#e8432f;}else if(id==5){c=#5f3a22;}else if(id==6){c=#ffcb2b;g=.1;}else if(id==7){c=#e0701c;}else if(id==8){c=#f4efe4;float b=abs(p.y-.32);if(b<.12)c=sin(p.x*22.)*cos((p.y-.32)*22.)>.0?#2f62b5:#f4efe4;g=1.;}else if(id==10){c=#2f8544;g=.2;}else if(id==11){c=#ff9a1f;g=.8;}else if(id==12){c=#2f62b5;g=1.;}
      else if(id==13){c=#e8281c;g=.25;}else if(id==14){c=#ffd257;g=1.;}else if(id==15){c=#c91f16;}${lantern}${cakes(strings('4.5,.42,.75', '-.2') + strings('5.3,.22,1.05', '.15', 1))}`
  }
};
