// The distances and drawings of chapter 2 (and of skipping on water, chapter 3): node tools/book/ball.cjs D:/scratch
// Shots on a flat field of 40 x 25 squares, built in a copy of the US cart in memory, in the ball simulator. Prints the distances; the three
// figures come out as power.html, side.html and fly.html, to be put into 02-the-ball.html by hand.
const fs=require('fs'),B=require('../../docs/js/ballsim.js'),HW=require('../../docs/js/holewrite.js'),to=process.argv[2];
if(!to){ console.log('where to?'); process.exit(1); }
const w=40,d=25,n=w*d;
function rig(put){ const S=new Uint8Array(n).fill(1),O=new Uint8Array(n),H=new Uint8Array(n).fill(2),E=new Uint8Array(n);
 const T=12*w+3; O[T]=0x0C; if(put) put(O,H,S,E,w);
 const rom=new Uint8Array(0x200000); rom.set(fs.readFileSync(__dirname+"/../../roms/Kirby's Dream Course (USA).sfc").subarray(0,0x100000));
 let at=0x100000; const put3=(l,b)=>{ rom.set(b,at); const a=(at>>15)<<16|at&0x7FFF|0x8000|0x800000; const p=(0x08*0x8000+0x2770)+l*0x300+200*3; rom[p]=a&255;rom[p+1]=a>>8&255;rom[p+2]=a>>16; at+=0x8000; };
 put3(0,HW.header({w,d,S,O,H,E,name:'FLAT'})); [S,O,H,E].forEach((x,i)=>put3(i+1,HW.pack(x)));
 return B.create(rom,'us',200); }
const shot=(sim,o)=>{ sim.reset(); sim.launch(o); const p=[]; let s; for(let i=0;i<4000;i++){ s=sim.step(); p.push(s); if(s.end)break;} return p; };
const f=x=>+x.toFixed(1);
const out=(n,label,vb,body,cap)=>fs.writeFileSync(to+`/${n}.html`,`<figure><svg viewBox="0 0 ${vb}" width="${vb.split(' ')[0]}" role="img" aria-label="${label}" font-size="13" fill="currentColor">${body}</svg><figcaption>${cap}</figcaption></figure>`);
const line=(p,c,x='')=>`<path d="M${p.map(q=>q.map(f).join(' ')).join('L')}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"${x}/>`;
const thin=(p,k=6)=>p.filter((s,i)=>i%k===0||i===p.length-1), sim=rig();
const go=o=>shot(sim,{aim:0,spin:[6,6],fly:false,...o});
{ // bars: gauge step -> squares
  let b=''; const P=[10,20,30,40,50,60,63],X=v=>60+v*34;
  for(let i=0;i<=15;i+=5) b+=`<path d="M${X(i)} 8V330" stroke="currentColor" opacity=".25"/><text x="${X(i)}" y="348" text-anchor="middle">${i}</text>`;
  P.forEach((p,i)=>{ const y=14+i*45; b+=`<text x="50" y="${y+22}" text-anchor="end">${p}</text>`;
    [false,true].forEach((fly,k)=>{ const e=go({power:p,fly}).pop(),L=e.x-3.5; console.log(p,fly,L.toFixed(2)); b+=`<rect x="60" y="${y+k*17}" width="${f(L*34)}" height="14" rx="3" fill="${fly?'var(--pink)':'currentColor'}"${fly?'':' opacity=".55"'}/><text x="${f(X(L)+6)}" y="${y+k*17+12}">${L.toFixed(1)}</text>`; }); });
  out('power','Bars for seven strengths of shot. At gauge step 10 a ground shot rolls 1.1 squares and a fly shot goes 2.6; at step 63 it is 14.6 against 7.0.','640 372',b+'<text x="60" y="366">squares from the tee to where the ball stops</text>','Grey: a ground shot. Pink: a fly shot. The numbers on the left are steps of the power gauge.');
}
{ // side spin, from above
  const Z=34,X=x=>90+(x-3.5)*Z,Y=y=>305+(y-12.5)*Z; let b='';
  for(let i=-2;i<=15;i++) b+=`<path d="M${X(3.5+i)} 10V310" stroke="currentColor" opacity=".13"/>`; for(let i=0;i<=8;i++) b+=`<path d="M22 ${Y(12.5-i)}H${X(18.5)}" stroke="currentColor" opacity=".13"/>`;
  for(const [s,c,o] of [[6,'currentColor',.6],[7,'var(--pink)',1],[8,'var(--star)',1],[9,'var(--pink)',.6],[12,'var(--star)',.6]]){ const p=go({power:63,spin:[s,6]}); const e=p[p.length-1],far=Math.max(...p.map(q=>q.x-3.5)),turn=p.length; console.log('side',s,'end',(e.x-3.5).toFixed(2),(e.y-12.5).toFixed(2),'far',far.toFixed(2),'ymin',Math.min(...p.map(q=>q.y-12.5)).toFixed(2),turn);
    b+=line(thin(p,4).map(q=>[X(q.x),Y(q.y)]),c,` opacity="${o}"`); }
  b+=`<circle cx="90" cy="305" r="5"/><text x="510" y="324">no side spin: 14.6</text><text x="384" y="60">1 step</text><text x="262" y="150">2 steps</text><text x="92" y="165">3 steps</text><text x="8" y="286">6 steps</text>`;
  out('side','Paths of five full-power ground shots seen from above. Without side spin the ball rolls straight on. With one step of it the path bends round in a wide arc; with two, three and six steps it winds into smaller and smaller curls near the tee.','640 332',b,'The same full-power ground shot with no side spin and with one, two, three and six steps of it, seen from above. The dot is the tee, the squares are squares of the course. Spin the other way gives the mirror image.');
}
{ // fly shot from the side
  const Z=42,X=x=>20+(x-3.5)*Z,Y=z=>150-(z-1.06)*Z; let b=`<path d="M10 154H590" stroke="currentColor" opacity=".5"/>`;
  for(const [s,c] of [[2,'var(--star)'],[6,'currentColor'],[10,'var(--pink)']]){ const p=go({power:63,spin:[6,s],fly:true}); const e=p[p.length-1]; const m=p.map((q,i)=>i>1&&p[i-1].vz<=0&&q.vz>0?+(q.x-3.5).toFixed(2):0).filter(Boolean); console.log('top',s,'end',(e.x-3.5).toFixed(2),'top',Math.max(...p.map(q=>q.z)).toFixed(2),'bounces',m.join()); b+=line(thin(p,3).map(q=>[X(q.x),Y(q.z)]),c); }
  b+=`<circle cx="20" cy="154" r="5"/>`;
  out('fly','Three fly shots seen from the side. All three rise and come down on the same spot. Then the one with top spin hops on to the right, the one without spin hops a little further, and the one with back spin hops back toward the tee.','500 170',b+[['back spin: 3.0','var(--pink)',70],['no spin: 7.0','currentColor',235],['top spin: 10.7','var(--star)',375]].map(([t,c,x])=>`<text x="${x}" y="169" fill="${c}">${t}</text>`).join(''),'Three full-power fly shots from the side: the same flight, the same first landing, and three different places to stop, in squares from the tee. The two spun shots have four of the six steps.');
}

{ const sea=rig((O,H,S,E,w)=>{ for(let y=0;y<25;y++) for(let x=6;x<16;x++) O[y*w+x]=0x61; });
  for(const s of [0,1,2,3,6]) for(const p of [40,50,63]) for (const fly of [true]){ const q=shot(sea,{aim:0,power:p,spin:[6,s],fly}); const e=q[q.length-1]; console.log('water',s,p,(e.x-3.5).toFixed(2),e.end,sea.events.map(v=>Object.keys(v)[1]+v.pass).join()); } }
