(function(){
  'use strict';
  // 本页只服务于 tmteach 的配套例题。段号从 1 开始，补看内容没有图。
  // 所有坐标均按 360 单位宽的画布给出。不同子图的比例尺相互独立。
  const ink='var(--ink)', sea='var(--sea)', sub='var(--sub)', accent='var(--accent,var(--sea))';
  const line='var(--line)', soft='var(--soft)', card='var(--card)';
  const rad=Math.PI/180, round=x=>Math.round(x*100)/100;
  function path(d,c=ink,w=2,fill='none',dash=''){
    return `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}"${dash?` stroke-dasharray="${dash}"`:''}/>`;
  }
  function circle(x,y,r=4,fill=card,c=ink,w=2){
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`;
  }
  const pin=(x,y)=>circle(x,y,5)
        + circle(x, y, 1.6, ink, 'none');
  const dashed=d=>path(d,sub,1.35,'none','5 5');
  const rule=d=>path(d,line,1.6);
  const label=(x,y,s,c=ink,size=17)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}">${s}</text>`;
  const sym=(v,i='')=>`<tspan font-family="Cambria,serif" font-style="italic" font-size="1.14em">${v}</tspan>${i?`<tspan dy="4" font-size=".94em">${i}</tspan>`:''}`;
  // 箭头随线段一起缩放。直接画三角形，同一页重复插图也不需要共享 marker ID。
  function head(x,y,angle,c,k=1){
    return `<path transform="translate(${round(x)} ${round(y)}) rotate(${round(angle)}) scale(${k})" fill="${c}" d="M0 0L-10 -4.3L-8.7 0L-10 4.3Z"/>`;
  }
  function arrow(x,y,X,Y,c=sea,k=1){
    const a=Math.atan2(Y-y,X-x);
    return path(`M${round(x)} ${round(y)}L${round(X-6*k*Math.cos(a))} ${round(Y-6*k*Math.sin(a))}`,c,2.8*k)
      +head(X,Y,a/rad,c,k);
  }
  // 以下角度按数学正向给出。SVG 的 y 轴向下，故纵坐标和弧线扫向都要换号。
  function turn(x,y,r,a,b,c=sea){
    const sign=Math.sign(b-a), end=b-sign*6/(r*rad);
    const pos=t=>[round(x+r*Math.cos(t*rad)),round(y-r*Math.sin(t*rad))];
    return path(`M${pos(a)}A${r} ${r} 0 ${Math.abs(end-a)>180?1:0} ${sign<0?1:0} ${pos(end)}`,c,2.65)
      +head(...pos(b),-b-sign*(90-3/(r*rad)),c);
  }
  // 尺寸线在数字两侧留空。窄屏下也不用实色衬底遮挡图线。
  function dim(a,b,y,s,vertical=false){
    const m=(a+b)/2,g=vertical?14:22;
    const d=vertical?`M${y-5} ${a}h10M${y-5} ${b}h10M${y} ${a}V${m-g}M${y} ${b}V${m+g}`
                    :`M${a} ${y-5}v10M${b} ${y-5}v10M${a} ${y}H${m-g}M${b} ${y}H${m+g}`;
    return path(d,sub,1.45)
        + label(vertical?y:m, vertical?m:y, s, sub, 16.5);
  }
  function floor(x,y,end){
    let d='';
    for(let t=x+8;t<=end;t+=12)d+=`M${t} ${y+1}l-6 7`;
    return rule(d)
        + path(`M${x} ${y}H${end}`, sub);
  }
  const rod=d=>path(d,ink,8)
        + path(d, soft, 4);
  function figure(h,alt,caption,drawing){
    const box='display:block;width:100%;max-width:520px;margin:0 auto';
    return `<figure class="conceptFig"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 ${h}" role="img" aria-label="${alt}" preserveAspectRatio="xMidYMid meet" style="${box};height:auto;background:${card};font-family:system-ui,'Microsoft YaHei',sans-serif;-webkit-text-size-adjust:none" text-anchor="middle" dominant-baseline="central" font-weight="500" shape-rendering="geometricPrecision" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg><figcaption style="${box};padding-top:5px;color:${sub};font-size:14px;line-height:1.55;text-align:center;text-wrap:balance;line-break:strict">${caption}</figcaption></figure>`;
  }
  window.mechanicSketch=function(n){
    switch(n){

    // AB = 160，AC = 120。过 B 的撑力箭头 (80, −60) 与 CB 共线，
    // 其竖直投影与向下的重物拉力等长。这里只画 B 处，不另列墙铰反力。
    case 1:
      return figure(229,'搁板 AB 向右伸出 4 米，墙铰 C 在 A 下方 3 米。5 米长的斜撑沿 CB 向右上推 B。虚线标出两个分量，竖直分量抵消向下的 30 牛拉力。',
        '斜撑沿 CB 推 B，竖直分量抵住重物的拉力。',
        rule('M84 42V76M244 42V77M35 88H71M35 208H71')
        + dim(84, 244, 35, '4 m')
        + dim(88, 208, 35, '3 m', true)
        + path('M75 63V218', sub, 2.6)
        + rule('M75 76l-9 9M75 96l-9 9M75 116l-9 9M75 136l-9 9M75 156l-9 9M75 176l-9 9M75 196l-9 9')
        + rod('M84 88H244L84 208')
        + path('M76 81L86 88L76 95ZM76 201L86 208L76 215Z', ink, 2, soft)
        + dashed('M244 88H324V28')
        + arrow(244, 88, 324, 28)
        + arrow(244, 88, 244, 148, accent)
        + pin(84, 88)
        + pin(84, 208)
        + pin(244, 88)
        + label(102, 68, 'A')
        + label(224, 68, 'B')
        + label(110, 208, 'C')
        + label(142, 138, '5 m', sub)
        + label(285, 22, '撑力', sea)
        + label(283, 134, '30 N', accent));

    // 每米 56 单位，x = 206、262、318 分别对应距 A 为 3、4、5 米。
    // 下图的三支力箭头长 18、72、90，对应 2.4、9.6、12 牛。
    case 2:
      return figure(291,'5 米简支梁左端 A 为铰，右端 B 为滚支。右端 2 米内每米向下载荷 6 牛。下图把这段载荷替换成距 A 为 4 米的 12 牛竖直向下合力，A、B 的支反力均向上。',
        '上下两图等效。合力穿过受载段中点，距 B 还有 1 m。',
        path('M206 85V40H318V85Z', 'none', 0, soft)
        + path('M206 40H318', accent, 2.1)
        + Array.from({length:7},(_, i)=>arrow(206+i*112/6, 40, 206+i*112/6, 85, accent,.8)).join('')
        + label(262, 18, '6 N·m⁻¹', accent)
        + label(99, 47, '均布载荷', sub)
        + path('M38 90l-13 17h26ZM318 90l-12 13h24Z', ink, 1.8, soft)
        + floor(18, 108, 58)
        + circle(311, 107, 3)
        + circle(325, 107, 3)
        + floor(300, 111, 336)
        + rod('M38 90H318')
        + pin(38, 90)
        + pin(318, 90)
        + label(17, 87, 'A')
        + label(342, 87, 'B')
        + rule('M38 119V131M206 98V131M318 121V131')
        + dim(38, 206, 132, '3 m')
        + dim(206, 318, 132, '2 m')
        + dashed('M262 99V116M262 148V154')
        + label(130, 190, '等效合力', sub)
        + rod('M38 244H318')
        + arrow(38, 244, 38, 226)
        + arrow(318, 244, 318, 172)
        + arrow(262, 154, 262, 244, accent)
        + label(38, 206, sym('R', 'A'), sea)
        + label(318, 153, sym('R', 'B'), sea)
        + label(227, 191, '12 N', accent)
        + label(17, 244, 'A')
        + label(342, 244, 'B')
        + rule('M38 252V273M262 252V273M318 252V273')
        + dim(38, 262, 273, '4 m')
        + dim(262, 318, 273, '1 m'));

    // 沿坡单位向量 (0.8, −0.6)，外法线 (−0.6, −0.8)。物块底边落在
    // y = 270 − 0.75x 上。按平动问题统一力的起点，不据此讨论翻倒。
    case 3:
      return figure(249,'斜面向右上升，坡角正弦为 0.6、余弦为 0.8。物块重 50 牛，重力竖直向下，支持力垂直斜面向外。推力为 34 牛时物块有上滑趋势，静摩擦沿坡向下。',
        '箭头只表示方向。推力大于重力的下滑分量，静摩擦沿坡向下。',
        path('M50 232.5H340V15Z', 'none', 0, soft)
        + path('M50 232.5H340', sub, 1.6)
        + path('M50 232.5L340 15', ink, 2.5)
        + path('M100 232.5A50 50 0 0 0 90 202.5', sub, 1.7)
        + label(122, 210, sym('α'), sub)
        + path('M127 99L184.6 55.8L220.6 103.8L163 147Z', ink, 2.1, card)
        + arrow(173.8, 101.4, 253.8, 41.4)
        + arrow(173.8, 101.4, 115.4, 145.2, accent)
        + arrow(173.8, 101.4, 119.8, 29.4, ink)
        + arrow(173.8, 101.4, 173.8, 207, ink)
        + circle(173.8, 101.4, 3, ink)
        + label(225, 27, '34 N', sea)
        + label(74, 143, '静摩擦', accent)
        + label(78, 26, '支持力')
        + label(205, 185, '50 N')
        + label(283, 161, 'sin α = 0.6', sub)
        + label(283, 201, 'cos α = 0.8', sub));

    // 顶点切线水平，法线指向 (180, 191)。加速度按 25 单位对应 1 m·s⁻²。
    case 4:
      return figure(223,'车在半径 4 米的圆弧顶端向右减速。切向加速度向左，大小为 3，法向加速度向下指向圆心，大小为 4。虚线补齐矩形，向左下的对角线给出合加速度 5，单位均为米每二次方秒。',
        '减速时切向加速度与车速反向。图中的加速度单位为 m·s⁻²。',
        path('M42.07 167A140 140 0 0 1 317.93 167', line, 10)
        + path('M42.07 167A140 140 0 0 1 317.93 167', sub, 1.4, 'none', '7 7')
        + dashed('M105 51V151H180V191L301.24 121')
        + path('M191 51V62H180', sub, 1.4)
        + arrow(180, 51, 310, 51, ink)
        + arrow(180, 51, 105, 51)
        + arrow(180, 51, 180, 151)
        + arrow(180, 51, 105, 151, accent)
        + circle(180, 51, 4, card)
        + label(278, 26, '速度')
        + label(128, 26, '切向 3', sea)
        + label(222, 102, '法向 4', sea)
        + label(112, 172, '合成 5', accent)
        + circle(180, 191, 3, ink)
        + label(180, 209, '圆心', ink, 16)
        + label(282, 181, 'R = 4 m', sub));

    // 两张图共用同一槽位。速度分量长 45 和 108，对应 0.5 和 1.2。
    // 加速度改用另一把尺，牵连向心项和科氏项的长度比为 79.2 ∶ 66。
    case 5:
      return figure(230,'直槽从 O 向右，珠子距 O 为 0.6 米。左图中外滑速度向右，逆时针转动带来的牵连速度向上，对角线指向右上。右图中牵连加速度向左指向 O，科氏加速度向上。',
        '左图斜箭头是合速度。把外滑方向按槽的转向转 90°，就得到科氏加速度的方向。',
        rule('M185 12V212')
        + label(92, 19, '速度（m·s⁻¹）', sub)
        + label(273, 19, '加速度（m·s⁻²）', sub)
        + path('M26 154H168M209 154H340', sub, 17)
        + path('M26 154H168M209 154H340', soft, 13)
        + pin(26, 154)
        + pin(209, 154)
        + label(26, 181, 'O')
        + label(209, 181, 'O')
        + turn(26, 154, 32, 22, 111, ink)
        + label(27, 101, sym('ω'))
        + dashed('M115 46H160V154')
        + arrow(115, 154, 160, 46, accent)
        + arrow(115, 154, 115, 46)
        + arrow(115, 154, 160, 154)
        + circle(115, 154, 6, card, ink)
        + label(67, 68, '牵连 1.2', sea)
        + label(135, 181, '外滑 0.5', sea)
        + dim(26, 115, 211, '0.6 m')
        + arrow(298, 154, 218.8, 154)
        + arrow(298, 154, 298, 88, accent)
        + circle(298, 154, 6)
        + label(251, 129, '向心 2.4', sea)
        + label(298, 66, '科氏 2', accent)
        + label(298, 181, '珠子'));

    // 轮心和轮顶速度长 78、156。轮底两项速度沿公切线反向，
    // 竖直箭头是轮缘点的法向加速度，不能同两项速度相加。
    case 6:
      return figure(233,'半径 0.4 米的轮向右匀速纯滚。轮心速度为每秒 1.2 米，轮顶速度为每秒 2.4 米。轮底绕 C 向左的速度与平移速度抵消，轮底加速度沿半径向上。',
        '轮底两项速度抵消，加速度 a 仍指向 C。图中速度单位为 m·s⁻¹。',
        floor(22, 184, 340)
        + circle(134, 108, 76, soft)
        + turn(134, 108, 92, 163, 119, ink)
        + label(38, 50, sym('ω'))
        + dashed('M134 32V108')
        + label(99, 81, '0.4 m', sub)
        + arrow(134, 32, 290, 32)
        + circle(134, 32, 3.5)
        + label(253, 14, '轮顶 2.4', sea)
        + arrow(134, 108, 212, 108)
        + pin(134, 108)
        + label(113, 109, 'C')
        + label(273, 108, '轮心 1.2', sea)
        + arrow(134, 184, 56, 184)
        + arrow(134, 184, 212, 184)
        + arrow(134, 184, 134, 122, accent)
        + label(162, 141, sym('a'), accent)
        + circle(134, 184, 4)
        + label(74, 211, '绕 C 转动', sea)
        + label(206, 211, '随 C 平移', sea)
        + label(274, 162, '轮底速度为零'));

    // 左图 T 和 mg 按 16 ∶ 10 作图。右图比较碰前、碰后两个时刻，
    // 速度箭头同尺度，向右为正，不能把两行理解为两只不同的球。
    case 7:
      return figure(214,'左图为摆球经过最低点，张力沿绳向上，重力向下，速度水平。右图是同一只球在碰撞前后的速度，撞墙前向右每秒 7 米，弹回后向左每秒 3 米。',
        '左图沿绳向上列受力方程。右图取向右为正，算动量变化时要保留负号。',
        rule('M177 12V204')
        + label(85, 17, '过最低点', sub)
        + label(268, 17, '撞墙前后', sub)
        + path('M17 99.31A86 86 0 0 0 147 99.31', line, 2)
        + path('M61 43H103M82 43V129', sub, 2)
        + pin(82, 43)
        + arrow(82, 129, 82, 57, sea)
        + arrow(82, 129, 82, 174, accent)
        + arrow(82, 129, 158, 129, ink)
        + circle(82, 129, 8, soft)
        + label(61, 82, sym('T'), sea)
        + label(53, 160, sym('mg'), accent)
        + label(136, 149, sym('v'))
        + path('M329 41V198', sub, 3)
        + rule('M329 53l12-9M329 69l12-9M329 85l12-9M329 101l12-9M329 117l12-9M329 133l12-9M329 149l12-9M329 165l12-9M329 181l12-9M329 197l12-9')
        + label(260, 59, '碰前 +7 m·s⁻¹', sea)
        + arrow(232, 87, 316, 87)
        + circle(232, 87, 9, soft)
        + label(260, 136, '碰后 −3 m·s⁻¹', accent)
        + arrow(232, 164, 196, 164, accent)
        + circle(232, 164, 9, soft));

    // 左图只标加速度。右图把绳对盘的力放在两处切点，力臂均为 R，
    // 两支向下的箭头长 90 和 70，左侧产生的逆时针力矩较大。
    case 8:
      return figure(234,'绳跨过质量 2 千克的均质圆盘。左侧 3 千克重物向下加速，右侧 1 千克重物向上加速。绳在圆盘左右两切点都向下拉，左侧张力较大，角加速度逆时针。',
        '绳向上拉重物，向下拉圆盘。两侧张力对盘心的力矩方向相反。',
        rule('M185 12V219')
        + label(94, 19, '重物的运动', sub)
        + label(272, 19, '绳对盘的拉力', sub)
        + circle(94, 86, 38, soft)
        + pin(94, 86)
        + path('M56 155V86A38 38 0 0 1 132 86V155', ink, 3)
        + label(94, 105, '2 kg', sub, 16)
        + path('M27 155H85V197H27ZM106 155H158V189H106Z', ink, 2, soft)
        + label(56, 176, '3 kg')
        + label(132, 172, '1 kg')
        + arrow(15, 135, 15, 195)
        + arrow(171, 195, 171, 135)
        + label(28, 123, sym('a'), sea)
        + label(158, 123, sym('a'), sea)
        + circle(272, 105, 52, soft)
        + dashed('M220 105H324')
        + pin(272, 105)
        + turn(272, 105, 38, 18, 162)
        + label(272, 84, sym('α'), sea)
        + label(297, 121, sym('R'), sub)
        + arrow(220, 105, 220, 195, accent)
        + arrow(324, 105, 324, 175, accent)
        + circle(220, 105, 3, accent, accent)
        + circle(324, 105, 3, accent, accent)
        + label(220, 211, sym('T', '左'), accent)
        + label(324, 193, sym('T', '右'), accent));

    // 两次轮心相差 (176, 52.8)，斜率 0.3 仅用于排图，并非题设坡度。
    // 半径 44，高差 52.8，比例等于 0.25 ∶ 0.3。两圆到斜面距离相等。
    case 9:
      return figure(228,'同一均质圆盘从左上方静止释放，沿斜面向右下纯滚。两条水平虚线穿过初末轮心，高差为 0.3 米。末态速度沿坡，圆盘顺时针转，底部标出瞬时接触点。',
        '重力做功看轮心的竖直落差。接触点相对斜面瞬时静止，静摩擦不做功。',
        path('M15 104.84L344 203.54V215H15Z', 'none', 0, soft)
        + path('M15 104.84L344 203.54', ink, 2.3)
        + dashed('M52 70L228 122.8')
        + circle(52, 70, 44, soft, sub)
        + circle(228, 122.8, 44, soft)
        + dashed('M52 70H328M228 122.8H328')
        + dim(70, 122.8, 325, '0.3 m', true)
        + path('M228 122.8L215.36 164.95', sub, 1.8)
        + arrow(228, 122.8, 318, 149.8)
        + turn(228, 122.8, 31, 156, 22, sea)
        + circle(52, 70, 3, ink)
        + circle(228, 122.8, 3, ink)
        + circle(215.36, 164.95, 3.5, accent, accent)
        + label(144, 43, '静止释放', sub)
        + label(228, 107, sym('ω'), sea)
        + label(298, 163, sym('v'), sea)
        + label(193, 192, '接触点', accent));

    // 摆球两位置相对悬点的向量为 (−120, 90)、(0, 150)，
    // 落差为 60，等于绳长的 0.4 倍。最低点张力和重力按 18 ∶ 10 画。
    case 10:
      return figure(252,'两次摆球位置都距悬点 2 米。摆球从左侧比最低点高 0.8 米处静止释放。过最低点时速度向右，张力竖直向上与速度垂直，重力竖直向下。',
        '先用竖直落差求速率。到最低点时，速度沿切线，张力沿绳指向悬点。',
        path('M149 26H201', sub, 3)
        + path('M55 116L175 26V176', ink, 2.3)
        + pin(175, 26)
        + path('M55 116A150 150 0 0 0 175 176', sub, 1.9, 'none', '6 5')
        + dashed('M55 116H316M175 176H316')
        + dim(116, 176, 316, '0.8 m', true)
        + label(54, 66, '静止释放', sub)
        + circle(55, 116, 9, soft, sub)
        + label(128, 88, '2 m', sub)
        + arrow(175, 176, 175, 68, sea)
        + arrow(175, 176, 175, 236, accent)
        + arrow(175, 176, 267, 176, ink)
        + path('M175 160h16v16', sub, 1.6)
        + circle(175, 176, 9, soft)
        + label(197, 87, sym('T'), sea)
        + label(208, 215, sym('mg'), accent)
        + label(249, 153, sym('v'))
        + label(124, 198, '最低点', sub));

    // 两幅图是同一个圆盘。仅比较水平力，拉力、静摩擦力及惯性力
    // 按 81 ∶ 27 ∶ 54 画。左图画角加速度，右图画方向相反的惯性力偶。
    case 11:
      return figure(236,'左图中均质圆盘受水平向右的轮心拉力和接触点向左的静摩擦力，轮心向右加速，角加速度顺时针。右图只画加在质心的向左惯性力和逆时针惯性力偶。',
        '惯性力与轮心加速度反向。惯性力偶与角加速度反向。',
        rule('M183 13V222')
        + label(92, 18, '水平外力与运动', sub)
        + label(274, 18, '惯性力系', sub)
        + floor(10, 187, 174)
        + circle(92, 127, 60, soft)
        + circle(274, 127, 60, soft)
        + arrow(92, 127, 173, 127, ink)
        // 摩擦力的作用线恰好与地面重合，给箭头留出轮廓，保留起点。
        + path('M92 187H65', card, 10)
        + arrow(92, 187, 65, 187, ink)
        + circle(92, 187, 2.7, ink, ink, 1)
        + pin(92, 127)
        + label(133, 145, sym('F'))
        + label(78, 212, sym('f'))
        + arrow(92, 47, 155, 47)
        + label(64, 47, sym('a', 'C'), sea)
        + turn(92, 127, 44, 159, 22)
        + label(92, 103, sym('α'), sea)
        + turn(274, 127, 44, 22, 159, accent)
        + label(274, 103, sym('M', '惯'), accent)
        + arrow(274, 127, 220, 127, accent)
        + pin(274, 127)
        + label(254, 151, sym('F', '惯'), accent)
        + label(274, 212, '绕轮心逆时针', accent));

    // AB = (160, −120)，切向虚位移放大画作 (−60, −80)，点积为零。
    // δθ 圆弧只标转向；虚位移按一阶切线画，不把它当作有限转角的弦。
    case 12:
      return figure(263,'A 到 B 向右 4 米、向上 3 米。去掉水平托面的限制，B 受向右 40 牛推力和向上未知反力 N。杆绕 A 逆时针虚转，B 沿切线向左上移动，虚线投影给出两个一阶分量。',
        '撤去托面，保留反力 N。B 的虚位移垂直于 AB，向左 3δθ m、向上 4δθ m。',
        rule('M232 232H295M226 112H290')
        + dim(66, 226, 232, '4 m')
        + dim(112, 232, 290, '3 m', true)
        + rule('M226 118V239')
        + rod('M66 232L226 112')
        + path('M66 232l-14 15h28Z', ink, 2, soft)
        + floor(43, 248, 89)
        + turn(66, 232, 43, 36.87, 95, accent)
        + label(42, 180, sym('δθ'), accent)
        + dashed('M166 32V112H226')
        + arrow(226, 112, 330, 112, sea)
        + arrow(226, 112, 226, 34, sea)
        + arrow(226, 112, 166, 32, accent)
        + pin(66, 232)
        + pin(226, 112)
        + label(42, 222, 'A')
        + label(244, 131, 'B')
        + label(252, 54, sym('N'), sea)
        + label(292, 90, '40 N', sea)
        + label(126, 25, '虚位移', accent)
        + label(130, 75, '4 δθ', sub)
        + label(186, 94, '3 δθ', sub));
    default: return '';
    }
  };
})();
