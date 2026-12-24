// 独立随题工具。所有事件、数值和 DOM 都属于本次挂载。
(() => {
'use strict';
const ink='var(--lab-fg)', muted='var(--lab-muted)', paper='var(--lab-bg)',
      teal='var(--lab-accent)', red='var(--lab-warn)', rule='var(--lab-line)';
const fmt=(n,d=2)=>String(+n.toFixed(d)).replace('-', '−');
const val=(n,u,d)=>fmt(n,d)+(u?' '+u:'');
const rounded=(n,d=2)=>Math.abs(n-Number(n.toFixed(d)))>1e-8;
const eq=(n,u='',d=2)=>(rounded(n,d)?'≈ ':'= ')+val(n,u,d);
const about=(n,u='',d=2)=>(rounded(n,d)?'约 ':' ')+val(n,u,d);
const component=(point,axis='y')=>`<math><msub><mi>${point}</mi><mi>${axis}</mi></msub></math>`;

const at=(spec,v)=>typeof spec==='function'?spec(v):spec;
const xy=(x,y)=>`${+x.toFixed(3)},${+y.toFixed(3)}`;
const line=(x,y,X,Y,c=ink,w=1.6,d='')=>`<path d="M${xy(x,y)}L${xy(X,Y)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d||'none'}"/>`;
const dot=(x,y,r=3,c=teal,b='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${b}" stroke-width="1.6"/>`;
const box=(x,y,w,h,c,b='none',r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${b}" stroke-width="1.5"/>`;
const label=(x,y,s,c=ink,anchor='middle',sz=14)=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="${anchor}" font-size="${sz}">${s}</text>`;
const fig=(h,title,body)=>`<svg viewBox="0 0 320 ${h}" role="img" aria-label="${title}" xmlns="http://www.w3.org/2000/svg"><title>${title}</title>${body}</svg>`;
function arrow(x,y,X,Y,c=teal,w=2.5){
  const len=Math.hypot(X-x,Y-y);
  if(len<.01)return '';
  const a=Math.atan2(Y-y,X-x),l=Math.min(7+w*.5,len*.68),dx=l*Math.cos(a),dy=l*Math.sin(a);
  return line(x,y,X-dx*.75,Y-dy*.75,c,w)+
   `<path d="M${xy(X,Y)}L${xy(X-dx+dy*.5,Y-dy-dx*.5)}L${xy(X-dx-dy*.5,Y-dy+dx*.5)}Z" fill="${c}"/>`;
}
const key=(name,attrs='')=>`<button type="button" ${attrs}>${name}</button>`;
function field([name,u],i){
  const group=Array.isArray(u);
  const adjust=(d,t)=>key(t,`data-step="${d}" aria-label="${d<0?'减小':'增大'}${name}"`);
  const control=group?u.map((s,j)=>key(s,`data-pick="${j}"`)).join(''):
   adjust(-1,'−')+`<input type="range" aria-label="${name}" autocomplete="off">`+adjust(1,'+');
  return `<div class="sl-field" data-i="${i}" role="group" aria-label="${name}">
    <div class="sl-label">${name}${group?'':'<span></span>'}</div>
    <div class="${group?'sl-options':'sl-range'}">${control}</div></div>`;
}
// 数值项为 [名称,单位,最小,最大,步长]。预设为 [按钮文案,数值与常量,可选题号]。
// 同一模型挂在多个题页时，可由宿主指定本次题号。未提供时使用第一组。
function lab(id,title,ids,fields,presets,solve){
  return {id,title,ids,mount(el){
    const start=presets.find(p=>p[2]&&p[2]===el.dataset.studyQuestion)||presets[0];
    let v=start[1].slice();
    const root=el.ownerDocument.createElement('div');
    root.className='sl-root';
    root.innerHTML=`<div class="sl-intro"></div><div class="sl-layout">
      <div class="sl-plot"></div><div class="sl-panel">${fields.map((spec,i)=>field(at(spec,v),i)).join('')}
      <div class="sl-presets" role="group" aria-label="套用题设">${presets.map(([name],i)=>key(name,`data-case="${i}"`)).join('')}</div></div></div>
      <div class="sl-answer" role="status" aria-atomic="true"></div>
      <ol class="sl-work"></ol><div class="sl-check"></div>`;
    el.replaceChildren(root);
    const find=s=>root.querySelector('.sl-'+s);
    const groups=[...root.querySelectorAll('.sl-field')];
    function render(){
      fields.forEach((spec,i)=>{
        const [name,u,min,max,step,display]=at(spec,v);
        const g=groups[i],r=g.querySelector('input');
        if(g.getAttribute('aria-label')!==name){
          g.setAttribute('aria-label',name);
          g.querySelector('.sl-label').firstChild.nodeValue=name;
          r.setAttribute('aria-label',name);
          g.querySelector('[data-step="-1"]').setAttribute('aria-label','减小'+name);
          g.querySelector('[data-step="1"]').setAttribute('aria-label','增大'+name);
        }
        if(!r){
          g.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(v[i]===j)));
          return;
        }
        r.min=at(min,v);r.max=at(max,v);r.step=step;r.value=v[i];
        v[i]=r.valueAsNumber;
        const text=display?display(v):u==='°'?fmt(v[i])+'°':val(v[i],u,4);
        r.setAttribute('aria-valuetext',text);
        r.disabled=+r.min===+r.max;
        g.querySelector('span').textContent=text;
        const buttons=g.querySelectorAll('button');
        buttons[0].disabled=v[i]<=+r.min;
        buttons[1].disabled=v[i]>=+r.max;
      });
      const [intro,pic,answer,steps,check]=solve(...v);
      find('intro').textContent=intro;
      find('plot').innerHTML=pic;
      find('answer').textContent=answer;
      find('work').innerHTML=steps.map(t=>`<li>${t}</li>`).join('');
      find('check').textContent=check;
    }
    root.addEventListener('input',e=>{
      if(e.target.type!=='range')return;
      v[e.target.closest('.sl-field').dataset.i]=e.target.valueAsNumber;
      render();
    });
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b||!root.contains(b)||b.disabled)return;
      const d=b.dataset;
      if(d.case!==undefined)v=presets[+d.case][1].slice();
      else {
        const g=b.closest('.sl-field'),i=+g.dataset.i;
        if(d.pick!==undefined)v[i]=+d.pick;
        else {
          const r=g.querySelector('input');
          if(+d.step>0)r.stepUp();else r.stepDown();
          v[i]=r.valueAsNumber;
        }
      }
      render();
    });
    render();
  }};
}
const beam=lab('tm-beam','对哪端取矩，先求哪端反力？',['L01'],[
  ['合力距 A 的距离 x','m',v=>v[1]?1.5:0,v=>v[1]?4.5:6,.25],
  ['向下载荷',['集中力','均布在 3 m 上']],['取矩点',['左端 A','右端 B']]
],[['例题',[2,0,0]],['左半段均布',[1.5,1,0]],['移到 B',[6,0,0]]],(x,q,b)=>{
  const B=2*x,A=12-B,arm=b?6-x:x,p=b?280:40,X=40+40*x;
  const first=b?'A':'B',pivot=b?'B':'A',known=b?A:B,other=b?B:A;
  const R=component(first),S=component(pivot);
  const load=q?`均布段从 ${val(x-1.5,'m')} 到 ${val(x+1.5,'m')}。合力 4 × 3 = 12 kN，作用在这段的中点。`:
    `集中力竖直向下，作用线距 ${pivot} 点 ${val(arm,'m')}。`;
  let pic=label(160,16,`对 ${pivot} 取矩　力臂 ${val(arm,'m')}`,teal)+line(p,29,X,29,teal,2)
    +line(p,23,p,35,teal)+line(X,23,X,35,teal)+line(p,35,p,76,muted,1,'3 3');
  if(q){
    pic+=line(X-60,42,X+60,42,red);
    for(let j=-4;j<=4;j++)pic+=arrow(X+j*15,42,X+j*15,75,red,1.6);
    pic+=dot(X,42,3,red);
  }else pic+=arrow(X,38,X,75,red,3);
  pic+=line(40,80,280,80,ink,6);
  for(let j=0;j<=6;j++)pic+=line(40+j*40,77,40+j*40,83,paper,1);
  pic+=`<path d="M40 83L29 104H51Z M280 83L269 99H291Z" stroke="${ink}" stroke-width="1.5" fill="none"/>`
    +dot(274,102,3,paper,ink)+dot(286,102,3,paper,ink)+line(25,105,55,105)+line(265,106,295,106)
    +label(16,96,'A')+label(304,96,'B')+dot(p,80,6,paper,teal)+dot(p,80,2.5,teal)
    +arrow(40,111+3.8*A,40,111)+arrow(280,111+3.8*B,280,111)
    +label(160,121,q?'4 kN·m⁻¹ × 3 m':'12 kN',red)+label(160,145,'梁长 6 m',muted)
    +label(40,178,val(A,'kN'),teal)+label(280,178,val(B,'kN'),teal);
  return ['轻梁长 6 m，A 端铰支，B 端为水平地面上的滚支。梁上每格 1 m，向下载荷共 12 kN。',
    fig(186,`${pivot} 为矩心，载荷力臂 ${arm} 米。左端反力 ${A} 千牛，右端 ${B} 千牛。`,pic),
    `先求 ${first} 端反力 ${val(known,'kN')}，再求 ${pivot} 端反力 ${val(other,'kN')}。`,
    [load+`对 ${pivot} 取矩，该点反力的力臂为零。`,
     `两端反力向上为正，力矩逆时针为正。${b?`12 × ${fmt(arm)} − 6${R}`:`6${R} − 12 × ${fmt(arm)}`} = 0，得 ${R} = ${val(known,'kN')}。`,
     `竖直方向平衡，${S} = 12 − ${fmt(known)} = ${val(other,'kN')}。没有水平外载，${component('A','x')} = 0。`],
    `再对 ${first} 取矩验算，反力与载荷的力矩大小相等，6 × ${fmt(other)} = 12 × ${fmt(6-arm)} = ${val(6*other,'kN·m')}。`+
      (!arm?'载荷通过所选矩心，另一端反力为零。':q?'力臂量到受载段中点。':'试把力移到跨中，看两端是否各承担一半。')];
});

const impact=lab('tm-impact','碰撞反弹时，谁的冲量向左？',['L14'],[
  ['A 向左反弹的速率','m·s⁻¹',0,8,.5],['受撞物',['固定墙','1 kg 球','2 kg 球','4 kg 球']]
],[['撞墙例题',[8,0]],['双球正碰',[8,1]],['A 停下',[0,1]]],(u,k)=>{
  const m=[0,1,2,4][k],J=.2*(12+u),F=J/.02,v=m?J/m:0,loss=14.4-.1*u*u-.5*m*v*v;
  const side=m?'球 B':'墙';
  let pic=label(160,18,'水平速度 / (m·s⁻¹)　向右为正',muted)+line(8,97,312,97,rule,1);
  for(const after of [false,true]){
    const y=after?134:56,a=after?-u:12,b=after?v:0;
    pic+=label(23,y+5,after?'碰后':'碰前',muted)+line(49,y,m?306:239,y,rule,1,'3 4')
      +dot(115,y,12,paper,teal)+label(115,y+5,'A',teal)
      +label(115,y+31,a>0?`+${a}`:fmt(a),teal);
    if(a)pic+=arrow(115+Math.sign(a)*14,y,115+Math.sign(a)*14+6*a,y);
    if(m){
      pic+=dot(240,y,14,paper,red)+label(240,y+5,'B',red)+label(240,y+31,b?'+'+fmt(b,3):'0',red);
      if(b)pic+=arrow(256,y,256+6*b,y,red);
    }else pic+=box(239,y-19,6,38,red,'none',0)+label(257,y+5,'固定墙',red,'start');
  }
  return [
    `${m?'自拟双球变式。':'撞墙模型。'}A 球质量 0.20 kg，以 12 m·s⁻¹ 向右正撞${m?`静止的 ${m} kg 球 B，忽略水平外冲量`:'固定墙'}。接触 0.020 s。`,
    fig(175,`A 从向右 12 变为${u?`向左 ${u}`:'静止'}。${m?`B 向右 ${fmt(v,3)} 米每秒。`:'墙固定。'}`,pic),
    `A 受冲量 ${val(-J,'N·s')}，平均力向左 ${val(F,'N')}。${m?`B 向右 ${val(v,'m·s⁻¹',3)}。`:''}`,
    [`向右为正。A 的速度变化为 ${fmt(-u)} − 12 = ${val(-u-12,'m·s⁻¹')}。`,
     `对 A 用动量定理，I = 0.20 × (${fmt(-u-12)}) = ${val(-J,'N·s')}。平均力为 ${fmt(-J)} ÷ 0.020 = ${val(-F,'N')}。`,
     `${side}受反向冲量 +${val(J,'N·s')}，平均力向右 ${val(F,'N')}。`+
      (m?`B 原来静止，末速率为 ${fmt(J)} ÷ ${m} = ${val(v,'m·s⁻¹',3)}。`:'墙有地面支撑，不能给球和墙直接套水平动量守恒。')],
    m?`两球末动量之和为 ${fmt(-.2*u)} + ${fmt(J)} = 2.4 kg·m·s⁻¹，与碰前相同。${loss<1e-8?'这组速度下，动能也守恒。':`再按 ½mv² 分别计算，两球总动能从 14.4 J 变为 ${val(14.4-loss,'J',5)}，减少了 ${val(loss,'J',5)}。`}`:
      '试换成 1 kg 球。只要 A 的初末速度相同，A 所受冲量就相同。'];
});

const swing=lab('tm-swing','摆球过最低点，绳力比重力大多少？',['L20','L12'],[
  v=>v[3]?['最低点速率 v','m·s⁻¹',0,6,.25]:['与竖直向下的夹角 θ','°',0,90,1],
  ['绳长 L','m',.8,2.4,.1]
],[['L20 例题',[60,1.2,.5]],['绳长加倍',[60,2.4,.5]],['水平释放',[90,.8,1]],['L12 已知速率',[4,2,1,true],'L12']],
 (value,L,m,given)=>{
  const r=given?0:value*Math.PI/180,h=L*(1-Math.cos(r)),v2=given?value**2:20*h;
  const G=10*m,T=G+m*v2/L,scale=given?Math.min(3.6,72/T):2.4/m;
  const R=46*L,x=137-R*Math.sin(r),y=28+R*Math.cos(r),low=28+R;
  let pic=label(255,16,'最低点受力',muted)+line(181,5,181,173,rule,1)
    +arrow(248,103,248,103-scale*T,teal,3)+arrow(248,103,248,103+scale*G,red,3)
    +dot(248,103,5,ink)+label(263,85,'T',teal,'start')+label(263,126,'mg',red,'start')
    +label(252,170,`T ${eq(T,'N',3)}`,teal);
  const answer=`最低点速率${about(Math.sqrt(v2),'m·s⁻¹',3)}，张力${about(T,'N',3)}。`;
  if(given){
    const a=v2/L;
    pic+=label(88,16,'速度与加速度方向',muted)+line(47,28,83,28)+line(65,28,65,low,muted,1.5,'3 3')
      +dot(65,28,3,ink)+arrow(65,low,65+(value?65:0),low,teal)
      +arrow(65,low,65,low-(value?Math.min(.8*R,48):0),red)+dot(65,low,4,ink)
      +label(89,170,`aₙ ${eq(a,'m·s⁻²',3)}`,red);
    if(value)pic+=label(44,low-10,'aₙ',red)+label(143,low+5,'v',teal);
    return ['L12 已给最低点速率。球的质量为 1 kg，g = 10 m·s⁻²。保持速率不变，向左和向右经过这里，张力会变吗？',
      fig(180,`最低点速率 ${value} 米每秒，法向加速度大小 ${fmt(a,3)} 米每二次方秒。绳力向上，重力向下。`,pic),answer,
      [`已知 v，直接沿半径列式。法向加速度大小 aₙ = v² ÷ L = ${fmt(value)}² ÷ ${fmt(L)} ${eq(a,'m·s⁻²',3)}。`,
       `最低点向上为正。受力图只画绳力和重力，T − mg = maₙ。`,
       `T = m(g + aₙ) ${eq(T,'N',3)}。${value?'比重力多出的部分提供向心力。':'此时没有向心加速度。'}`],
      '速度换向，v² 不变，张力也不变。换到 L20，先用释放角和绳长求出最低点速率。'];
  }
  pic+=label(76,16,'下降高度',muted)+line(118,28,156,28)+line(137,28,137,low,muted,1.5,'4 3')+line(137,28,x,y,teal,2)
    +`<path d="M${xy(x,y)}A${R} ${R} 0 0 0 137 ${low}" stroke="${teal}" fill="none" stroke-dasharray="3 3" stroke-width="1.6"/>`
    +line(x,y,168,y,muted,1,'3 3')+line(137,low,168,low,muted,1,'3 3')
    +line(164,y,164,low,red,2.5)+dot(137,28,3,ink)+dot(x,y,6,teal)+dot(137,low,6,paper,teal)
    +label(90,170,`h ${eq(h,'m',4)}`,red);
  if(value>=35&&R*Math.cos(r)>25){
    const point=(s,t)=>xy(137-s*Math.sin(t),28+s*Math.cos(t));
    pic+=`<path d="M137 44A16 16 0 0 1 ${point(16,r)}" fill="none" stroke="${muted}" stroke-width="1.3"/>`
      +label(137-26*Math.sin(r/2),32+26*Math.cos(r/2),'θ',muted);
  }
  return [
    `L20 从静止释放 ${val(m,'kg')} 小球，轻绳不可伸长。忽略阻力，g = 10 m·s⁻²。保持角度不变，只调绳长试试。`,
    fig(180,`摆球下降 ${fmt(h,4)} 米，最低点绳力向上，重力向下。`,pic),answer,
    [`绳长的竖直投影从 L cos θ 变为 L，落差 h = ${fmt(L)} × (1 − cos ${value}°) ${eq(h,'m',4)}。`,
     `绳力始终垂直于位移，不做功。由 mgh = ½mv² 得 v² = 2gh ${eq(v2,'m²·s⁻²',4)}。`,
     `到最低点改用牛顿第二定律。向上为正，T − mg = mv² ÷ L，故 T = mg + mv² ÷ L ${eq(T,'N',3)}。`],
    value===0?`释放点就是最低点，球静止，T = mg = ${val(G,'N')}。`:
     `代回得 T = mg(3 − 2 cos θ)。同一释放角下，绳越长，球到最低点越快，但 v² 和 L 同比例增大，张力不变。${value===90?'此时 T = 3mg。':''}`];
});
const gap=(n,m=1)=>13.6*(1/(m*m)-1/(n*n));
function highest(E){
  let n=1;
  // 此处的能量滑杆低于电离阈值，最高只达 n = 5。
  while(n<5&&gap(n+1)<=E+1e-10)n++;
  return n;
}
const series=['','莱曼','巴耳末','帕邢','布拉开'];
const hydrogen=lab('ph-hydrogen','氢原子能跳多高，能发几条谱线？',['P05','P06'],[
  ['电子入射动能','eV',9.8,13.15,.01],['从最高能级直达的终态 n','',1,v=>Math.max(1,highest(v[0])-1),1,v=>highest(v[0])>1?String(v[1]):'无跃迁']
],[['第三激发态',[13,2]],['12.5 eV',[12.5,1],'P06'],['3 → 2',[12.5,2]],['n = 5',[13.1,2]]],(E,m)=>{
  const n=highest(E),N=n*(n-1)/2,photon=gap(n,m),next=gap(n+1),bal=Math.max(0,n-2);
  const intro='电子碰撞基态氢原子，忽略整体反冲。按玻尔模型，假设各对能级间都能向下跃迁，忽略精细结构。';
  let pic=label(160,15,'光子能量（eV）　一个数字格对应一条谱线',muted,'middle',13)
    +label(30,40,'初态',muted);
  for(let i=1;i<=4;i++){
    const x=28+i*64,y=33+i*29;
    pic+=label(x,40,`→ ${i}`,i===m&&n>1?teal:muted)
      +label(30,y+5,`n = ${i+1}`,n===i+1?teal:muted);
    for(let j=1;j<=i;j++){
      const xx=28+j*64,active=i+1<=n,chosen=i+1===n&&j===m;
      pic+=box(xx-29,y-12,58,24,chosen?teal:paper,chosen?teal:rule,4)
        +label(xx,y+5,active?fmt(gap(i+1,j),3):'·',chosen?paper:active?ink:muted);
    }
  }
  const plot=fig(194,`电子最高可激发到 n = ${n}，共 ${N} 条可能谱线。`+
    (N?`选中 ${n} 到 ${m}。`:'尚不能激发。'),pic+label(160,186,N?`选中 ${n} → ${m}　${series[m]}系`:'未达到第一激发态',teal));
  if(!N)return [intro,plot,'仍在基态，不能产生退激谱线。',
    ['能级 Eₙ = −13.6 ÷ n² eV。最低激发能为 E₂ − E₁ = 10.2 eV。',
     `入射动能 ${val(E,'eV')}，还差 ${val(10.2-E,'eV')}。`],
    '把动能调到 10.20 eV，看第一条谱线何时出现。'];
  return [intro,plot,`最高到 n = ${n}。大量原子最多发出 ${N} 条谱线，巴耳末系 ${bal} 条。`,
    [`从基态到 n 需 13.6 × (1 − 1 ÷ n²) eV。到 ${n} 需${about(gap(n),'eV',4)}，到 ${n+1} 需${about(next,'eV',4)}。若氢原子升至 n = ${n}，入射电子还剩${about(E-gap(n),'eV',4)}。`,
     `n = ${n} 是第 ${n-1} 激发态。大量原子可走不同路径，两两选能级得 ${n} × ${n-1} ÷ 2 = ${N} 条。看终态为 2 的一列，共 ${bal} 条。`,
     `选 ${n} → ${m}，光子能量 E = 13.6 × (1 ÷ ${m}² − 1 ÷ ${n}²) ${eq(photon,'eV',4)}。用 hc = 1240 eV·nm，λ = hc ÷ E ${eq(1240/photon,'nm',1)}。`],
    `单个原子从 n = ${n} 逐级回到基态，途中不再受激，最多发 ${n-1} 个光子，其中落到 n = 2 的最多 ${Math.min(bal,1)} 个。`];
});

const carnot=lab('ph-carnot','卡诺循环反过来，分母换成什么？',['P17'],[
  ['热源温度 T₁','K',v=>Math.max(300,v[1]+10),900,10],
  ['冷源温度 T₂','K',180,v=>Math.min(600,v[0]-10),10],
  ['运行方向',['热机 · 做功','制冷机 · 耗功']]
],[['例题',[600,300,0,1200]],['吸热 1000 J',[500,300,0,1000]],['耗功 100 J',[300,270,1,0]]],(H,C,rev,heat)=>{
  const eta=(H-C)/H,eps=C/(H-C),hot=heat||100/eta,work=heat?heat*eta:100,cold=hot-work;
  const joule=n=>val(n,'J',2),J=n=>eq(n,'J',2);
  const flow=(x,y,X,Y,share,c)=>rev?arrow(X,Y,x,y,c,2+6*share):arrow(x,y,X,Y,c,2+6*share);
  const pic=box(10,4,136,31,paper,red,5)+label(78,25,`热源 ${H} K`,red)
    +box(10,154,136,31,paper,teal,5)+label(78,175,`冷源 ${C} K`,teal)
    +box(23,78,110,33,paper,ink,16)+label(78,100,rev?'制冷机':'热机')
    +flow(78,39,78,74,1,red)+flow(78,115,78,150,C/H,teal)+flow(139,94,288,94,eta,ink)
    +label(99,61,`Q₁ ${J(hot)}`,red,'start')
    +label(99,138,`Q₂ ${J(cold)}`,teal,'start')
    +label(226,84,`${rev?'输入':'输出'}功 ${J(work)}`,ink,'middle',13);
  const balance=heat?`已知热端每轮交换 ${joule(hot)}。Q₂ = Q₁T₂ ÷ T₁ ${J(cold)}，W = Q₁ − Q₂ ${J(work)}。`:
    `已知每轮${rev?'输入':'输出'}功 100 J。Q₂ = WT₂ ÷ (T₁ − T₂) ${J(cold)}，Q₁ = Q₂ + W ${J(hot)}。`;
  return [
    `可逆卡诺循环。${heat?`热端每轮交换 ${joule(hot)}`:`每轮${rev?'输入':'输出'}功 100 J`}。热量和功都取大小，箭头表示能量去向。`,
    fig(190,`${rev?'制冷机从冷源吸热，外界输入功，向热源放热':'热机从热源吸热，对外做功，向冷源放热'}。${balance}`,pic),
    rev?`制冷系数 ε ${eq(eps,'',3)}，每轮从冷源移走${about(cold,'J')}。`:
      `热机效率 η ${eq(eta*100)}%，每轮对外做功${about(work,'J')}。`,
    [`一轮后内能复原，Q₁ = Q₂ + W。可逆循环还满足 Q₂ ÷ Q₁ = T₂ ÷ T₁ = ${C} ÷ ${H}。`,balance,
     rev?`输入 1 J 的功，能从冷源移走多少热量？ε = Q₂ ÷ W = ${C} ÷ (${H} − ${C}) ${eq(eps,'',3)}。`:
       `热机把多少吸热量转化成了功？η = W ÷ Q₁ = 1 − ${C} ÷ ${H} ${eq(eta*100)}%。`],
    rev?`制冷系数可以大于 1。${eps>1?'移走的热量来自冷源，所以可以多于输入功。':'缩小温差，观察每焦耳功搬走的热量。'}反向作热机时，η ${eq(eta*100)}%。`:
      `切到制冷机，三支箭头都反向。制冷系数 ε ${eq(eps,'',3)}，分母是输入功，分子是从冷源吸收的热。`];
});

function gcd(a,b){while(b)[a,b]=[b,a%b];return a;}
const grating=lab('ph-grating','光栅缺级，哪些亮纹要划掉？',['P27'],[
  ['波长 λ','nm',400,700,10],['透光缝宽 a','nm',100,v=>v[2]-100,100]
],[['例题',[500,800,3200]],['隔级消失',[500,1400,2800]],['d/a = 5/2',[550,1200,3000]],['课件例题',[400,800,2400]]],(wave,a,d)=>{
  // 全程用整数 nm 判断 ka = md，避免近似比值误删级次。
  const K=Math.floor(d/wave),g=gcd(d,a),p=d/g,q=a/g,missing=[],kept=[];
  for(let k=1;k<=K;k++)(k*a%d===0?missing:kept).push(k);
  const N=2*kept.length+1,pm=ks=>ks.map(k=>'±'+k).join('、');
  const x=s=>160+140*s,y=s=>{
    const z=Math.PI*a*s/wave;
    return 112-82*(z?Math.sin(z)/z:1)**2;
  };
  let curve='';
  for(let j=-160;j<=160;j++)curve+=(j===-160?'M':'L')+xy(x(j/160),y(j/160));
  let pic=label(160,16,'单缝包络与主极大相对强度',muted)
    +line(20,112,300,112,muted,1)+line(20,30,300,30,rule,1,'4 3')
    +`<path d="${curve}" fill="none" stroke="${muted}" stroke-width="1.25" stroke-dasharray="3 2"/>`;
  for(let k=-K;k<=K;k++){
    const s=k*wave/d,X=x(s),Y=y(s),miss=k!==0&&k*a%d===0;
    if(miss)pic+=line(X-4,108,X+4,116,red,2.4)+line(X+4,108,X-4,116,red,2.4);
    else pic+=line(X,112,X,Y,teal,2)+dot(X,Y,2.8,teal);
    pic+=label(X,134,fmt(k),miss?red:ink,'middle',12);
  }
  pic+=label(160,157,'数字为级次 k，横轴为 sin θ',muted,'middle',13)
    +label(94,179,'● 保留',teal)+label(223,179,'× 缺级',red);
  const edge=d%wave===0?`±${K} 级在 ±90° 掠射方向${K%p===0?'，本身也缺级。':`，本题全角计入。若题目排除掠射，这两条要另扣。`}`:'';
  return [
    `单色光正入射。光栅常数 d = ${val(d,'nm')}，按全角度范围计数，忽略强度阈值。减小缝宽，看看哪些亮纹重新出现。`,
    fig(188,`候选 −${K} 至 ${K} 级。${missing.length?pm(missing)+' 级缺失':'无缺级'}。保留零级和 ${pm(kept)} 级。`,pic),
    `共 ${N} 条主极大。${missing.length?`划掉 ${pm(missing)} 级。`:'范围内没有缺级。'}`,
    [`由 d sin θ = kλ 和 |sin θ| ≤ 1，|k| ≤ ${d} ÷ ${wave} ${eq(d/wave,'',3)}。先列 −${K} 到 ${K}，含零级共 ${2*K+1} 条。`,
     `若同时满足单缝暗纹 a sin θ = mλ（m 为非零整数），就有 k ÷ m = d ÷ a = ${d} ÷ ${a} = ${p} ÷ ${q}。最小正整数解 k = ${p}、m = ${q}。`,
     `删去 ${p} 的非零整数倍。${missing.length?`正级中删 ${missing.join('、')}，负级对称。`:`${p} 超过 ${K}。`}余下 0、${pm(kept)} 级，共 1 + 2 × ${kept.length} = ${N} 条。`],
    edge+(q>1?`不能把 ${p} ÷ ${q} 四舍五入。要到单缝第 ${q} 级暗纹，才与光栅第 ${p} 级重合。`:
      '中央零级对应 m = 0，恰是单缝中央亮纹。再弱的非零主极大，按本题条件仍要计数。')];
});

window.studyLabs={tm:[beam,impact,swing],ph:[hydrogen,carnot,grating]};
})();
