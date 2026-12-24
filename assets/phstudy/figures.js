/* 大学物理 B2 · course.json 中的配套例题，段号从 1 起。只返回静态标记。 */
;(() => {
  'use strict';
  const ink='var(--ink)', sea='var(--sea)', sub='var(--sub)', hot='var(--accent,var(--ink))';
  const line='var(--line)', soft='var(--soft)', card='var(--card)', PI=Math.PI;
  const fmt=v=>Math.round(v*100)/100;
  const path=(d,c=ink,w=1.6,dash='',fill='none')=>
    `<path d="${d}" stroke="${c}" stroke-width="${w}"${dash?` stroke-dasharray="${dash}"`:''} fill="${fill}"/>`;
  const seg=(x,y,u,v,c=ink,w=1.6,dash='')=>path(`M${x} ${y}L${u} ${v}`,c,w,dash);
  const guide=(x,y,u,v,c=sub)=>seg(x,y,u,v,c,1.35,'4 4');
  const box=(x,y,w,h,c=soft,r=0)=>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const spot=(x,y,r=4,c=sea,edge='none',w=1.8)=>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${edge}" stroke-width="${w}"/>`;
  const label=(x,y,s,c=ink,size=16,a='middle',weight=500)=>
    `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${size}" font-weight="${weight}" fill="${c}">${String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</text>`;
  const bold=(x,y,s,c=sea,size=17)=>label(x,y,s,c,size,'middle',700);
  // 用局部坐标绘制箭头。同页显示多张图时，不会重复定义标记 ID。
  function tip(x,y,dx,dy,c=ink,len=8) {
    const f=len/Math.hypot(dx,dy),u=dx*f,v=dy*f;
    return path(`M${x} ${y}l${fmt(-u+v*.48)} ${fmt(-v-u*.48)}l${fmt(-v*.96)} ${fmt(u*.96)}Z`,'none',0,'',c);
  }
  const arrow=(x,y,u,v,c=ink,w=1.9,l=8)=>
    seg(x,y,fmt(u-(u-x)*.05),fmt(v-(v-y)*.05),c,w)+tip(u,v,u-x,v-y,c,l);
  const axis=(x,y,u,v)=>seg(x,y,u,v,sub,1.55)+tip(u,v,u-x,v-y,sub,7);
  const trace=(f,start,end,steps=104)=>{
    let s='';
    for(let j=0;j<=steps;j++) {
      const [x,y]=f(start+(end-start)*j/steps);
      s+=(j?'L':'M')+fmt(x)+' '+fmt(y);
    }
    return s;
  };
  function fig(h,title,desc,caption,body) {
    return `<figure class="conceptFig"><svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}" width="100%" viewBox="0 0 344 ${h}" style="display:block;max-width:520px;height:auto;margin:0 auto;font-family:system-ui,'Microsoft YaHei',sans-serif;background:${card};border-radius:12px" stroke-linecap="round" stroke-linejoin="round"><title>${title}</title><desc>${desc}</desc><rect x=".8" y=".8" width="342.4" height="${h-1.6}" rx="11" stroke="${line}" stroke-width="1.4" fill="${card}"/>${body}</svg><figcaption style="max-width:520px;margin:6px auto 0;color:${sub};text-wrap:balance;line-height:1.55">${caption}</figcaption></figure>`;
  }

  function phase() {
    // 半径 60√2，横、纵坐标每 20 个绘图单位代表 1 cm。
    const r=60*Math.SQRT2;
    return fig(231,'同一位置的两个相位',
      '横轴为位移 x，纵轴为负速度除以角频率。实心点和空心点都投影到右侧 3 厘米。初速度为每秒负 6 厘米，纵坐标为正 3 厘米，应取第一象限的实心点。矢量逆时针转动，投影向左。',
      '两点的横坐标都是 3 cm。由 −v₀/ω = 3 cm 可知，起点在横轴上方。',
      spot(105,120,r,'none',line,2.4)+axis(12,120,207,120)+axis(105,215,105,21)+
      label(93,23,'−v/ω',sub,16,'end')+label(207,108,'x',sub,17)+
      path('M75 40.63 A84.853 84.853 0 0 0 34.4 72.94',sea,2.7)+tip(33.7,74.02,-46,71,sea,9)+
      label(62,99,'逆时针',sea,15)+
      guide(105,120,165,180)+guide(165,60,165,180)+seg(105,120,165,60,sea,2.8)+
      path('M128 120 A23 23 0 0 0 121.26 103.74',sea,1.9)+label(142,111,'φ',sea,17)+
      arrow(165,120,132,120,hot,3.5,10)+spot(165,120,4.5,hot)+
      seg(170,60,211,60,sea)+spot(165,60,5.6,sea)+
      seg(171,180,211,180,sub,1.45,'4 4')+spot(165,180,5,card,sub,2.2)+
      box(215,16,118,84,soft,9)+bold(274,38,'起点向左')+
      label(274,63,'φ = π/4',sea)+label(274,88,'v₀ < 0',sea)+
      bold(274,126,'x₀ = 3 cm',hot)+label(274,175,'另一次经过',sub)+label(274,198,'向右，v > 0',sub));
  }

  function wave() {
    // x 方向每米 65，y 方向每厘米 28.5。两条曲线在同一个 x=1 处读位移。
    const curve=t=>trace(x=>[38+65*x,129-57*Math.cos(2*PI*(t-x/4))],0,4,96);
    let ticks='';
    for(let i=0;i<=4;i++) ticks+=label(38+i*65,213,i,i===1?hot:sub);
    return fig(226,'向右传的波和向上动的纸片',
      '实线为零秒时的波形，虚线为四分之一秒后的波形。波峰从原点向右移动一米。固定在一米处的纸片起初位移为零，速度向上，四分之一秒后升到最高点，位移为两厘米。',
      '先看实线。纸片在 1 m 处向上动。过 0.25 s，波峰到达，纸片升到最高点。',
      seg(13,21,35,21,sea,2.9)+label(57,27,'0 s',sea)+
      seg(88,21,113,21,sub,2.2,'5 4')+label(147,27,'0.25 s',sub)+
      arrow(207,21,261,21,ink,2.1)+bold(297,27,'波向右',ink,16)+
      axis(38,195,38,46)+axis(38,129,328,129)+label(50,53,'y / cm',sub,15,'start')+
      label(332,115,'x / m',sub,15,'end')+
      label(27,77,'2',sub,15,'end')+label(27,134,'0',sub,15,'end')+label(27,191,'−2',sub,15,'end')+
      guide(103,135,103,195,hot)+path(curve(.25),sub,2.15,'5 5')+path(curve(0),sea,3)+
      arrow(103,129,103,78,hot,3,10)+spot(103,129,5,hot)+spot(103,72,4.3,card,hot,2.3)+
      bold(122,56,'纸片',hot,15)+ticks);
  }

  function doubleSlit() {
    // 光路仅表示几何关系。屏上每 35 单位对应一格，(1.50-1)×2.16 μm = 2λ。
    let screen=seg(232,19,232,195,sub,3.2);
    for(let j=0;j<5;j++) screen+=seg(226,46+35*j,238,46+35*j,j===0?hot:sea,j===0?5:3);
    return fig(218,'上缝盖片后的零级亮纹',
      '两束光从相距 0.30 毫米的双缝射向屏幕同一点。上缝玻璃多出两个波长的光程。屏上每格 2.70 毫米，新的零级向上移动两格，共 5.40 毫米。原几何中心仍是亮纹。',
      '新零级处，上路比下路短 2λ，补偿玻璃增加的光程。原中心仍亮。图中角度已放大。',
      box(33,59,16,34,soft,2)+path('M33 59H49V93H33Z',hot,1.9)+
      path('M55 30V70M55 82V150M55 162V193',ink,4.4)+
      label(44,24,'玻璃片',hot)+seg(41,32,41,54,hot)+
      arrow(8,76,53,76,hot,2.1)+arrow(8,156,53,156,sea,2.1)+
      guide(55,116,232,116)+label(140,136,'中轴线',sub,15)+
      seg(55,76,232,46,hot,2.5)+seg(55,156,232,46,sea,2.5)+
      label(92,51,'上缝',hot,15)+label(89,177,'下缝',sea,15)+
      spot(55,76,3.3,hot)+spot(55,156,3.3,sea)+screen+
      arrow(251,116,251,46,hot,2.4,9)+bold(297,44,'新零级',hot,16)+
      label(296,87,'5.40 mm',hot,15)+label(296,122,'原中心',sub,16)+
      label(296,157,'一格',sea,15)+bold(296,177,'2.70 mm',sea,15)+
      path('M55 201h177M55 197v8M232 197v8',sub,1.4)+label(152,193,'D = 1.5 m',sub,15));
  }

  function film() {
    // 两种反射分栏画。相邻竖箭头表示同一法线上的去、回光。
    const pair=(x,y)=>arrow(x,39,x,y,sea,2.6,10)+arrow(x+16,y,x+16,39,hot,2.6,10);
    return fig(224,'有基底的薄膜在正入射下的两束反射光',
      '空气、薄膜和基底的折射率分别是 1.00、1.40 和 1.60。两束反射光在各自的反射面都产生 π 的相位突变。膜厚为 100 纳米，第二束在膜内往返的光程是真空波长的一半。',
      '往返箭头错开画。两次反射各添 π，光程差只算膜内往返的 280 nm，反射最弱。',
      box(10,88,324,74)+seg(10,88,334,88,sub)+seg(10,162,334,162,sub)+
      label(45,44,'空气')+label(45,69,'1.00',sub)+label(45,116,'膜')+label(45,141,'1.40',sub)+
      label(45,185,'基底')+label(45,210,'1.60',sub)+
      bold(147,25,'上表面反射',ink,16)+bold(274,25,'下表面反射',ink,16)+
      pair(134,88)+pair(261,162)+bold(180,79,'+π',hot)+bold(308,152,'+π',hot)+
      path('M96 89V161M90 89H102M90 161H102',sub,1.6)+label(157,131,'e = 100 nm',ink,16)+
      label(269,185,'膜内走两次',sea,16)+label(269,210,'2ne = λ₀/2',sea,16));
  }


  function diffraction() {
    // 近轴焦面，u=x/(1.50 mm)。单缝相对光强为 [sin(πu)/(πu)]²。
    const pattern=trace(u=>[172+70*u,158-117*(u?Math.sin(PI*u)/(PI*u):1)**2],-2,2,200);
    return fig(233,'单缝中央亮纹的两个边界',
      '横轴为焦面上距中心的有向距离，纵轴为相对光强。中央峰的两侧各有一个第一暗纹，位置为负 1.50 和正 1.50 毫米。两处光强都降为零，中间亮纹全宽为 3.00 毫米。',
      '从中心量到第一暗纹只有半宽。换成光栅后，主极大若落在单缝暗纹上，这一级就会缺失。',
      box(102,41,140,117,soft,3)+axis(21,158,327,158)+axis(21,158,21,22)+
      label(31,27,'相对光强',sub,15,'start')+label(336,181,'x / mm',sub,15,'end')+
      guide(172,41,172,158)+path(pattern,sea,2.75)+bold(172,28,'中央亮纹',sea,16)+
      label(75,104,'第一暗纹',hot,15)+label(269,104,'第一暗纹',hot,15)+
      arrow(83,113,101,150,hot)+arrow(261,113,243,150,hot)+
      spot(102,158,3.8,hot)+spot(242,158,3.8,hot)+
      label(102,181,'−1.50',hot)+label(172,181,'0',sub)+label(242,181,'+1.50',hot)+
      path('M102 194V205H242V194',sub,1.55)+bold(172,225,'全宽 3.00 mm'));
  }

  function polarizers() {
    // 透振轴按迎光正视图绘制，角度自水平轴逆时针量。虚线只沿上一片的透振轴。
    function dial(x,deg,prev,rate,out) {
      const vector=(a,r)=>[r*Math.cos(a*PI/180),-r*Math.sin(a*PI/180)];
      const diameter=(a,c,w,dash='')=>{
        const [u,v]=vector(a,36);
        return seg(fmt(x-u),fmt(108-v),fmt(x+u),fmt(108+v),c,w,dash);
      };
      let compare='';
      if(prev!==null) {
        const [u,v]=vector(prev,25),[s,t]=vector(deg,25);
        compare=diameter(prev,sub,1.7,'4 4')+
          path(`M${fmt(x+u)} ${fmt(108+v)}A25 25 0 0 0 ${fmt(x+s)} ${fmt(108+t)}`,hot,2.6);
      }
      return bold(x,54,deg+'°',sea,17)+spot(x,108,42,soft,line,1.8)+compare+
        diameter(deg,sea,3)+spot(x,108,3.5,sea)+label(x,177,rate,hot,16)+bold(x,204,out,ink,19);
    }
    return fig(218,'三片偏振片要逐片量角',
      '三片透振轴相对水平方向分别为零度、三十度和九十度。第一片使自然光强度减半。第二、三片分别与前一片夹三十度和六十度。光强从 80 依次降到 40、30 和 7.5 瓦每平方米。',
      '实线是本片的透振轴，虚线是上一片的透振轴。最后一片与中间一片夹 60°，仍有光透过。',
      label(172,25,'自然光入射 80　·　光强单位 W·m⁻²',ink,16)+
      dial(57,0,null,'取一半','40')+dial(172,30,0,'× cos² 30°','30')+dial(287,90,30,'× cos² 60°','7.5')+
      arrow(104,108,125,108,sub,1.8,7)+arrow(219,108,240,108,sub,1.8,7));
  }

  function speeds() {
    // 只给了区间平均值。选一条在 [380,420] 上积分为 0.080 的归一化麦克斯韦曲线作示意。
    const vp=413.543554;
    const point=v=>{
      const q=(v/vp)**2;
      return [33+.24*v,171-58000*4*q*Math.exp(-q)/(Math.sqrt(PI)*vp)];
    };
    const band=trace(point,380,420,20)+'L133.8 171H124.2Z';
    return fig(227,'速率区间内的分子比例',
      '横轴为速率，纵轴为麦克斯韦速率分布密度。曲线先升高，再向右拖出长尾。380 到 420 米每秒之间的窄带宽 40 米每秒，平均高度约 0.0020 秒每米，面积约 0.080。',
      '窄带面积约占全图的 8%，对应 5000 个分子中的约 400 个。曲线按例题读数示意。',
      axis(33,171,326,171)+axis(33,171,33,20)+label(43,26,'f(v) / (s·m⁻¹)',sub,15,'start')+
      label(20,177,'0',sub,15)+label(129,195,'400',sub,15)+label(225,195,'800',sub,15)+
      label(326,217,'v / (m·s⁻¹)',sub,15,'end')+
      seg(129,171,129,177,sub)+seg(225,171,225,177,sub)+
      path(band,'none',0,'',hot)+path(trace(point,0,1160,145),sea,2.7)+
      path('M129 94L164 49H183',hot,1.6)+spot(129,94,3.2,card,hot,1.6)+
      bold(252,44,'380–420 m·s⁻¹',hot,16)+label(252,68,'面积 ≈ 0.080',ink,16)+
      box(206,83,97,34,soft,8)+bold(254,106,'约 400 个',sea,16));
  }

  function pvAxes(ticks,volumes) {
    let g=axis(50,192,329,192)+axis(50,192,50,15)+
      label(63,24,'p / kPa',sub,15,'start')+label(332,216,'V / L',sub,15,'end')+
      label(39,214,'0',sub,15,'end');
    for(const [p,y] of ticks) g+=label(40,y+5,p,sub,15,'end')+seg(45,y,50,y,sub);
    for(const v of volumes) g+=label(50+79*v,215,v,sub)+seg(50+79*v,192,50+79*v,197,sub);
    return g;
  }
  function work() {
    // x=50+79V，y=192−0.7p。两条路径共享起点 (2,120) 和终点 (3,120)。
    const a=208,b=287,top=52,base=108;
    return fig(228,'相同端点之间的两条膨胀路径',
      '横轴为体积，纵轴为压强。气体从 2 升、120 千帕出发，到达 3 升、120 千帕。直接等压膨胀做功 120 焦耳。先等容升到 200 千帕、膨胀后再等容降压，做功 200 焦耳。',
      '直接膨胀看下方的面积。先升压再膨胀会多出上方一块。两段竖线都没有体积变化，做功为零。',
      box(a,base,79,84,soft)+`<g opacity=".14">${box(a,top,79,56,hot)}</g>`+
      pvAxes([[200,top],[120,base]],[1,2,3])+
      guide(51,top,a,top)+guide(51,base,a,base)+guide(a,base,a,192)+guide(b,base,b,192)+
      path('M208 108V52H287V108',hot,2.9)+tip(a,74,0,-1,hot,9)+tip(255,top,1,0,hot,10)+tip(b,90,0,1,hot,9)+
      seg(a,base,b,base,sea,3.1)+tip(255,base,1,0,sea,10)+
      spot(a,base,4.3,ink)+spot(b,base,4.3,ink)+
      label(144,45,'先升压再膨胀',hot,15)+label(144,100,'直接膨胀',sea,15)+
      label(180,129,'起点',ink,15)+label(310,129,'终点',ink,15)+
      bold(248,86,'+80 J',hot,16)+bold(248,156,'120 J',sea,17));
  }

  function cycle() {
    // x=50+79V，y=192−0.48p。顺时针绕行，向右为正功。
    return fig(228,'顺时针矩形循环的净功',
      '气体在 300 千帕下从 1 升膨胀到 3 升，做功 600 焦耳。定容降至 100 千帕，压回 1 升，做功负 200 焦耳。最后定容升压，回到起点。顺时针围出的矩形面积对应 400 焦耳净功。',
      '上边膨胀，下边压缩，两条竖边不做功。框内面积就是气体一圈对外做的净功。',
      box(129,48,158,96)+pvAxes([[300,48],[100,144]],[1,2,3])+
      guide(51,48,129,48)+guide(51,144,129,144)+guide(129,144,129,192)+guide(287,144,287,192)+
      seg(129,48,129,144,sub,2.3)+seg(287,48,287,144,sub,2.3)+
      tip(129,91,0,-1,sub,10)+tip(287,101,0,1,sub,10)+
      seg(129,48,287,48,sea,3.3)+tip(215,48,1,0,sea,11)+
      seg(129,144,287,144,hot,3.3)+tip(201,144,-1,0,hot,11)+spot(129,48,4.3,sea)+
      bold(208,34,'膨胀 +600 J',sea,16)+bold(208,174,'压缩 −200 J',hot,16)+
      label(208,88,'顺时针',ink,16)+bold(208,114,'净功 400 J',ink,18));
  }


  function scattering() {
    // 两次独立观测。只画光子方向，不把方向线长度当作动量的大小。
    function view(x,name,deg,delta) {
      const th=deg*PI/180,cs=Math.cos(th),sn=Math.sin(th);
      const u=fmt(x+76*cs),v=fmt(121-76*sn);
      return bold(x,26,name+'　'+deg+'°',ink,17)+
        arrow(x-66,121,x-5,121,sea,2.7,9)+guide(x,121,x+69,121)+
        arrow(x,121,u,v,hot,2.7,10)+spot(x,121,4,ink)+
        path(`M${x+28} 121A28 28 0 0 0 ${fmt(x+28*cs)} ${fmt(121-28*sn)}`,hot,2)+
        label(x+(deg===60?-18:18),76,'散射',hot,15)+label(x-39,145,'入射',sea,15)+label(x+39,145,'原方向',sub,15)+
        label(x,179,'Δλ = '+delta+' pm',ink,15);
    }
    return fig(195,'从入射光子原方向量散射角',
      '分别观察两次散射。入射光子沿水平方向向右，虚线表示继续前进的方向。甲向右上方偏转 60 度，波长增加 1.213 皮米。乙向左上方偏转 120 度，波长增加 3.639 皮米。',
      '从入射光的前进方向量到散射光。乙的波长增量是甲的 3 倍，偏转角是甲的 2 倍。',
      seg(172,13,172,181,line,1.6)+view(86,'甲',60,'1.213')+view(258,'乙',120,'3.639'));
  }

  function probability() {
    // u=x/L；纵坐标依次为 ψ 和 |ψ|²，两个面板的横坐标严格对齐。
    const psi=u=>Math.sin(2*PI*u);
    const amplitude=u=>[56+252*u,70-43*psi(u)];
    const density=u=>[56+252*u,221-63*psi(u)**2];
    let ticks='';
    for(const [j,s] of ['0','L/4','L/2','3L/4','L'].entries())
      ticks+=seg(56+j*63,221,56+j*63,226,sub)+label(56+j*63,247,s,j===3?hot:sub,15);
    return fig(260,'同一横坐标处的波函数和概率密度',
      '上图的波函数为一整周期正弦，在右半段为负。下图的概率密度是波函数的模平方，两峰一样高。沿四分之三处的竖虚线，波函数为负 A，概率密度仍为 2 除以 L。下图右半段的阴影面积是二分之一。',
      '在 3L/4 处，−A 取模平方得到 2/L。下图整个右半段的阴影面积是 1/2。',
      path(trace(density,.5,1,72)+'Z','none',0,'',soft)+
      axis(56,122,56,14)+axis(56,70,329,70)+axis(56,221,56,139)+axis(56,221,329,221)+
      label(12,23,'ψ',ink,17,'start')+label(44,32,'A',sub,15,'end')+label(44,118,'−A',hot,15,'end')+
      label(11,140,'|ψ|²',ink,16,'start')+label(45,164,'2/L',hot,15,'end')+
      label(329,59,'x',sub)+label(329,209,'x',sub)+
      guide(56,27,119,27)+guide(56,113,245,113)+guide(56,158,245,158)+
      guide(245,70,245,221,hot)+path(trace(amplitude,0,1,128),sea,2.9)+
      path(trace(density,0,1,144),sea,2.9)+
      spot(245,113,4.5,hot)+spot(245,158,4.5,hot)+
      bold(121,93,'ψ > 0',sea,15)+bold(245,49,'ψ < 0',hot,15)+ticks);
  }

  // 不从题号、视频分 P 或章节内部的 j 推算段号，也不读取练习与学习状态。
  const diagrams={1:phase,2:wave,3:doubleSlit,4:film,5:diffraction,6:polarizers,
    13:speeds,17:work,23:cycle,39:scattering,44:probability};
  window.physicsSketch=function physicsSketch(n) {
    return Number.isInteger(n) && Object.prototype.hasOwnProperty.call(diagrams,n) ? diagrams[n]() : '';
  };
})();
