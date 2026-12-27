// 随题实验。计算仅在本页进行，不写入题库或学习记录。
(() => {
'use strict';
const owner=document.currentScript.dataset.course;
const PI=Math.PI, rad=x=>x*PI/180, sq=x=>x*x;
const fmt=(x,n=3)=>{
 if(!Number.isFinite(x))return '—';
 const rounded=+x.toFixed(n);
 return (x&&rounded===0?x.toExponential(2):String(rounded)).replace('-','−');
};
const val=(x,u='',n=3)=>fmt(x,u==='%'&&x>0&&x<100&&(x<.01||x>99.99)?6:n)+(u?' '+u:'');
const pct=x=>val(100*x,'%',2);
const modes=[];
function mode(name,id,context,params,ask,why,calc){modes.push({name,id,context,params,ask,why,calc})}
// 横轴是首个滑块的取值，纵轴是本实验的主结果。曲线用同一套函数逐点计算。
if(owner==='em'){
mode('变压器','t02','理想变压器，原边 220 V，副边接纯电阻。k = N₁/N₂。',[['匝比 k',1,10,.5,2],['副边电阻',1,100,1,20,'Ω']],'匝比加倍，原边看到的电阻变成几倍？','电压变为 k 倍，电流变为原来的 1/k。电压与电流相除，两个 k 都到了分子。',([k,R])=>{
 const u=220/k,i=u/R;
 return [k*k*R,'折算电阻','Ω','U₂ = 220 / k = '+val(u,'V')+'，I₂ = U₂ / R = '+val(i,'A')+'。','I₁ = I₂ / k = '+val(i/k,'A')+'，R′ = 220 / I₁ = k²R。','功率核对　两侧均为 '+val(u*i,'W')+'。']
});
mode('直流调速','d04','他励直流电动机，磁通不变，负载转矩不变，忽略空载转矩。额定电压 220 V，电流 20 A，电枢电阻 1 Ω。',[['端电压',60,240,5,220,'V'],['串联电阻',0,1.5,.1,0,'Ω']],'电压降低一半，转速也恰好降低一半吗？','同磁通、同转矩意味着电枢电流仍是 20 A。转速正比于反电动势，须先扣除电阻压降。',([u,r])=>{
 const e=u-20*(1+r);
 return [e/200*100,'转速相对额定值','%','E = U − Iₐ(Rₐ + R外) = '+val(e,'V')+'。','原反电动势为 200 V，故 n/nₙ = E / 200。','外接电阻额外发热 '+val(400*r,'W')+'。']
});
mode('感应转差','i02','50 Hz 电网，转速按旋转磁场方向取正。这里填极对数 p，四极电机填 2。',[['转子转速',0,3300,10,1440,'r/min'],['极对数',1,4,1,2]],'转子比磁场更快时，转差率和转子电流频率会同时变负吗？','转差率有正负，转子电流频率取绝对值。同步时理想稳态电磁转矩为零。',([n,p])=>{
 const ns=3000/p,s=1-n/ns;
 return [s*100,'转差率','%','nₛ = 60f / p = '+val(ns,'r/min')+'，s = (nₛ − n) / nₛ。','转子频率 |s|f = '+val(Math.abs(s)*50,'Hz')+'。',n===0?'堵转或起动瞬间。':s>0?'电动状态，转子落后于磁场。':s<0?'发电状态，机械输入可向电网送电。':'同步点，理想转子中无感应电流。']
});
mode('同步功角','s04','隐极同步发电机接无穷大电网，忽略电枢电阻。E、U 是每相有效值。',[['功角 δ',0,180,1,30,'°'],['同步电抗',1,10,.5,4,'Ω']],'同样的有功输出，30° 和 150° 两个工作点哪一个有恢复能力？','恒机械输入下，角度略增后电磁功率也增大，才能让转子减速。看曲线斜率。',([t,x])=>[3*240*220*Math.sin(rad(t))/x/1000,'三相功率','kW','P = 3EU sinδ / Xₛ，E = 240 V，U = 220 V。','最大功率 '+val(3*240*220/x/1000,'kW')+'，出现在 90°。',t<90?'斜率为正，有同步恢复作用。':t===90?'到达功率极限，线性恢复系数为零。':'斜率为负，小扰动会放大。'])
mode('基础感应','b02','有效长度 0.20 m，磁场 0.50 T。导体方向垂直于速度与磁场所在的平面。',[['速度与磁场夹角',0,180,5,90,'°'],['速率',0,10,.5,4,'m/s']],'速度很大，沿磁场运动能产生动生电动势吗？','只有垂直于磁场的速度分量才有效。通电导体受力另看电流与磁场的夹角。',([t,v])=>[.1*v*Math.sin(rad(t)),'动生电动势大小','V','有效速度 v sinθ = '+val(v*Math.sin(rad(t)),'m/s')+'。','|e| = Blv sinθ。若 v = 4 m/s 且垂直运动，结果为 0.4 V。','导体通 3 A 且电流垂直磁场时，受力 BIl = 0.30 N。'])
mode('槽电角度','a02','三相四极 36 槽，取第 1 槽为参考。只有整数槽号代表实际槽。',[['槽号',1,36,1,10]],'绕定子半圈到了第 19 槽，电动势方向会反过来吗？','四极就是两对极。机械半圈等于一整圈电角度，第 19 槽与第 1 槽同向。',([slot])=>{
 const t=20*(slot-1);return [Math.cos(rad(t)),'对第 1 槽方向的投影比','','机械槽距 360° / 36 = 10°，电角度为 2 × 10° = 20°。','从第 1 槽数到本槽跨 '+(slot-1)+' 个槽距，相差 '+val(t,'°')+'，折回一周为 '+val(t%360,'°')+'。','投影比为 cosθ。第 10 槽相差 180°，因此反向。']
})
mode('步进脉冲','x02','选看。步距角 1.8°，无减速，不失步，忽略启停时间。',[['脉冲频率',100,1000,10,400,'Hz'],['脉冲总数',50,600,10,200]],'脉冲总数不变，频率翻倍会多转一圈吗？','总脉冲数决定总转角，频率决定转速。相同的总转角用时减半。',([f,n])=>[60*f/200,'理想转速','r/min','每圈需要 360 / 1.8 = 200 个脉冲。','总转角 '+val(1.8*n,'°')+'，用时 '+val(n/f,'s')+'。','实际频率过高可能失步，不能无限提速。'])
}
if(owner==='ps'){
mode('换基准','E02','变压器额定容量 50 MVA，短路电压 10%。忽略电阻，所有电压都折到同一侧。',[['新容量基准',10,200,5,100,'MVA'],['新电压基准',50,220,5,110,'kV']],'电压基准翻倍，漏抗的标幺值如何变化？','容量在分子，电压平方在分母。实际欧姆值不变，标幺值变成四分之一。',([s,u])=>{
 const z=.1*12100/50;
 return [z*s/sq(u),'新电抗','p.u.','额定电压 110 kV。X = 0.10 × 110² / 50 = 24.2 Ω。','新基准阻抗 Zᴮ = Uᴮ² / Sᴮ = '+val(u*u/s,'Ω')+'。','X* = 24.2 / Zᴮ，等价于 0.10 × (Sᴮ / 50) × (110 / Uᴮ)²。']
});
mode('无功与线损','E04','末端电压保持 110 kV，三相负荷为 60 MW + j40 Mvar，线路每相 R = 4 Ω、X = 10 Ω，不计充电。',[['并联补偿',0,100,1,20,'Mvar'],['负荷无功',0,80,1,40,'Mvar']],'电容补得越多，线路损耗越小吗？','损耗看剩余无功的平方。补过头会让无功反送，电流又变大。最小损耗在 Q线路 = 0。',([c,q])=>{
 const m=q-c,x=(3600+m*m)/12100;
 return [4*x,'三相有功损耗','MW','先扣补偿。Q线路 = '+q+' − '+c+' = '+val(m,'Mvar')+'。','ΔP = 4 × (60² + Q线路²) / 110²，送端有功 '+val(60+4*x,'MW')+'。','纵向压降 (60 × 4 + Q线路 × 10) / 110 = '+val((240+10*m)/110,'kV')+'。它与损耗的最小点不同。']
});
mode('一次调频','E08','负荷增加。机组 A、B 的调节功率分别为 40、20 MW/Hz，负荷频率系数为 10 MW/Hz，只有 A 有增发上限。',[['负荷增加',0,140,1,70,'MW'],['A 的增发上限',0,80,1,20,'MW']],'A 到顶后，还能把它的调节功率放在分母吗？','不能。先暂不考虑上限，再比较 A 的增发量。若超限，先扣掉它实际能增发的部分，剩余由 B 和负荷承担。',([load,cap])=>{
 const lim=load*40/70>cap,drop=lim?(load-cap)/30:load/70,g=lim?cap:40*drop;
 return [-drop,'频率偏差','Hz','无约束时 A 需增发 '+val(load*40/70,'MW')+'。'+(lim?'已越限，Δf = −(ΔP − 上限) / 30。':'未越限，Δf = −ΔP / 70。'),'A 增发 '+val(g,'MW')+'，B 增发 '+val(20*drop,'MW')+'，负荷因降频减小 '+val(10*drop,'MW')+'。','三项之和 '+val(g+30*drop,'MW')+'，与扰动相等。只演示一次调频的稳态近似。']
});
mode('三相短路','E11','三相金属性短路，故障前电压 1 p.u.，只计正序电抗。基准为 100 MVA、10 kV。',[['等值电抗',.1,1,.05,.25,'p.u.']],'短路电流 4 p.u. 就等于 4 kA 吗？','标幺值需乘电流基准。线电压和三相容量配对，电流基准要除以 √3。',([x])=>[10/Math.sqrt(3)/x,'对称电流有效值','kA','|I*| = 1 / X₁ = '+fmt(1/x)+'。','Iᴮ = 100 / (√3 × 10) = 5.774 kA。','短路容量为 '+val(100/x,'MVA')+'。冲击峰值另算。'])
mode('单相接地','E14','a 相经纯电抗 jXf 接地，序网均为纯感性。正序电势 1 p.u.，X₁ = X₂ = 0.2 p.u.。',[['零序电抗',.1,2,.05,.6,'p.u.'],['故障电抗',0,1,.05,0,'p.u.']],'为什么故障阻抗要乘 3？','三序电流相等。经过接地点的是相电流 Ia = 3I₀，所以故障压降为 3Zf I₀。',([x,z])=>{
 const r=.4+x+3*z;
 return [3/r,'故障相电流幅值','p.u.','序网串联，X合 = 0.2 + 0.2 + X₀ + 3Xf = '+fmt(r)+'。','|I₁| = |I₂| = |I₀| = '+fmt(1/r)+'，故障相乘 3。','若零序无通路，令 X₀ 趋于无穷大，忽略对地电容时电流趋于零。']
});
mode('功角与加速','E19','单机接无穷大系统，切除后 Pₑ = 1.5 sinδ，暂不计阻尼。',[['切除瞬间功角',0,180,1,70,'°'],['机械功率',.2,1.4,.05,.9,'p.u.']],'故障切除后加速度为负，功角一定立刻下降吗？','角速度偏差决定功角的增减。切除前若转子已超速，即使开始减速，功角还会继续上升。',([t,m])=>{
 const p=1.5*Math.sin(rad(t));
 return [m-p,'加速功率','p.u.','电磁功率 Pₑ = '+val(p,'p.u.')+'。','Pₐ = Pₘ − Pₑ，'+(Math.abs(m-p)<1e-8?'此刻加速度为零。':m>p?'此刻转子加速。':'此刻转子减速。'),'暂态是否稳定还要比较加速和可用减速面积，不能只看这一点。']
})
mode('改导纳矩阵','E07','节点 2 与 3 之间新增一条无损 π 型线路。这里输入的是全线充电电纳，正值表示容性。所有值均为标幺值。',[['串联电抗',.1,1,.05,.25],['全线充电电纳',0,1,.1,.2]],'增加线路后，自导纳和互导纳都直接加上支路导纳吗？','先写 y = 1/(jX) = −j/X。自导纳加上 y 与本端的对地电纳，互导纳只减 y。拆线时所有增量反号。',([x,b])=>[b/2-1/x,'自导纳增量的虚部','p.u.','本端充电支路为 j'+fmt(b/2)+'，串联导纳为 −j'+fmt(1/x)+'。','ΔY₂₂ = ΔY₃₃ = −j'+fmt(1/x-b/2)+'，ΔY₂₃ = ΔY₃₂ = j'+fmt(1/x)+'。','行和只增加 j'+fmt(b/2)+'，串联部分应当抵消。'])
mode('两节点潮流','EX1','无损线路。首端相角为 0，电压幅值均固定在 1 p.u.，受端消耗有功 P。以节点注入为正，从平坦状态起算。',[['负荷有功',0,1,.05,.4,'p.u.'],['电抗',.1,.9,.05,.2,'p.u.']],'受端角度修正为何是负数？','受端负荷消耗功率，指定注入为 −P。平坦起步时计算注入为零，雅可比导数为 1/X。',([p,x])=>[-p*x,'首次相角修正','rad','P₂ = sin δ₂ / X。先写偏差 −P − 0 = '+fmt(-p)+'。','Δδ₂ = −PX，对应 '+val(-p*x*180/PI,'°')+'。这是第一步，角度单位先用弧度。','小角稳定支精确值为 '+val(-Math.asin(p*x),'rad',5)+'。观察负荷增大后线性近似的误差。'])
mode('等面积','E18','经典单机模型，无阻尼。故障前后 Pₑ = sinδ，故障中 Pₑ = 0，机械输入 0.5 p.u.。故障前稳态角 30°，不稳定平衡角 150°。',[['切除角',30,150,1,60,'°']],'切除后开始减速，就一定能保持同步吗？','故障期间积累的动能，需要足够的减速面积抵消。积分先把角度换成弧度。',([t])=>{
 const c=rad(t),a=.5*(c-PI/6),d=Math.cos(c)-Math.cos(5*PI/6)-.5*(5*PI/6-c);
 return [d-a,'可用减速面积减加速面积','p.u.·rad','A加 = 0.5(δ切 − π/6) = '+fmt(a,4)+'。','A减 = cosδ切 − cos(5π/6) − 0.5(5π/6 − δ切) = '+fmt(d,4)+'。',(d>a?'首摆有稳定余量。':d<a?'可用减速面积不足。':'达到临界。')+'临界切除角约 '+val(Math.acos(Math.cos(5*PI/6)+PI/3)*180/PI,'°',2)+'。']
})
}
if(owner==='tm'){
mode('滑动与翻倒','L05','重 500 N 的均质箱体，底宽 0.6 m，高 1.2 m。沿底宽方向水平推，缓慢增力。',[['推力高度',.1,1.2,.05,1,'m'],['静摩擦因数',.1,.8,.05,.4]],'推得越高就一定越容易滑动吗？','滑动临界力与施力高度无关。翻倒看对前下棱的力矩。先到达的临界状态才实际发生。',([h,m])=>{
 const slide=m*500,tip=150/h;
 return [Math.min(slide,tip),'失稳临界力','N','滑动候选 F₁ = μW = '+val(slide,'N')+'。','翻倒候选 F₂ = W × 0.3 / h = '+val(tip,'N')+'。',Math.abs(slide-tip)<1e-6?'两个临界条件同时达到。':slide<tip?'先滑。再增加推力时不能沿用静力平衡。':'先翻。此时摩擦力只需 '+val(tip,'N')+'，尚未达到极限。']
});
mode('科氏加速度','L08','水平直槽绕左端在纸面内转动。向外为相对速度正向，逆时针为角速度正向。先把槽想成指向右。',[['相对速度',-2,2,.1,.5,'m/s'],['角速度',-5,5,.5,2,'rad/s']],'反转滑动方向和转动方向各一次，科氏项方向变不变？','a꜀ = 2ω × vᵣ。单独反转一个量就反向，两个都反转时方向保持。',([v,w])=>[2*w*v,'向上的科氏分量','m/s²','先沿槽画相对速度，按转动方向转过 90°。','大小为 2 |ω| |vᵣ| = '+val(Math.abs(2*w*v),'m/s²')+'。',!v||!w?'没有相对运动或没有转动，科氏项为零。':(v*w>0?'方向朝上。':'方向朝下。')+'绝对加速度还要加相对项和牵连项。'])
mode('纯滚动','L09','轮子在水平面向右匀速纯滚动。沿轮缘从接地点逆时针量角，180° 为最高点。',[['轮缘位置',0,360,5,0,'°'],['轮心速度',.5,5,.5,2,'m/s']],'为什么接地点速度为零，加速度却不为零？','轮心平动与绕心转动在接触点恰好抵消速度。匀速时加速度仍有向心项，指向轮心。',([t,v])=>[2*v*Math.sin(rad(t/2)),'地面参考系中的速率','m/s','轮半径 0.5 m，ω = '+val(v/.5,'rad/s')+'。','水平速度 v(1 − cosθ) = '+val(v*(1-Math.cos(rad(t))),'m/s')+'，竖直速度 −v sinθ = '+val(-v*Math.sin(rad(t)),'m/s')+'。','合速度由两个分量平方和开根。加速度大小 v²/R = '+val(2*v*v,'m/s²')+'。'])
mode('有质量的滑轮','L15','两物块分别为 6 kg、4 kg。绳轻且不打滑，轴光滑，滑轮为均质圆盘，取 g = 9.8 m/s²。',[['圆盘质量',0,12,.5,4,'kg']],'把滑轮做得更重，两端张力会更接近吗？','圆盘转动惯量为 MR²/2，换算到绳速相当于多了 M/2 的惯性。轴无摩擦不代表两端等张力。',([m])=>{
 const a=19.6/(10+m/2);
 return [a,'重块向下加速度','m/s²','a = (6 − 4)g / (6 + 4 + M/2)。','重侧张力 6(g − a) = '+val(6*(9.8-a),'N')+'，轻侧 4(g + a) = '+val(4*(9.8+a),'N')+'。','张力差 Ma/2 = '+val(m*a/2,'N')+'。令 M = 0，恢复到轻滑轮。']
});
mode('虚位移','L19','长 2 m 的轻杆左端铰接，杆与正水平夹角 θ。杆端受向下力，外加力偶使其平衡，逆时针为正。',[['杆角',0,180,5,60,'°'],['端力',50,300,10,100,'N']],'杆竖直时，保持平衡还需要力偶吗？','允许杆逆时针虚转 δθ，杆端沿切线移动。向下的力只对竖直位移做功。',([t,f])=>[2*f*Math.cos(rad(t)),'平衡力偶矩','N·m','杆端高度 y = 2 sinθ，δy = 2 cosθ δθ。','铰点不动。M δθ − F δy = 0，故 M = 2F cosθ。',t===90?'作用线过铰点，不需要力偶。':t<90?'端力产生顺时针力矩，补逆时针力偶。':'作用线到了铰点左侧，所需力偶改为顺时针。'])
}
if(owner==='ph'){
mode('光电效应','P02','钾的逸出功取 2.25 eV，hc 取 1240 eV·nm。单色光照射，考虑单光子光电效应。',[['入射波长',250,750,5,400,'nm']],'波长 600 nm 时，把光强调大能让电子逸出吗？','每个光子先付出逸出功。低于阈频时增加光强也不会产生单光子光电效应。',([l])=>{
 const e=1240/l,r=e-2.25;
 return [r,'光子能量减逸出功','eV','E = hc / λ = '+val(e,'eV')+'，红限波长约 551.1 nm。',r>=0?'最大初动能为 '+val(r,'eV')+'，遏止电压大小为 '+val(r,'V')+'。':'能量不足，没有逸出电子，不能把负值当成动能。','在同一材料上，遏止电压随频率增大而增大。']
});
mode('概率积分','P09','粒子只在 0 到 L 的区间内出现，ψ = Ax，取 A 为正实数。拖动上界 b，观察左侧累计概率。',[['上界占区间的比例',0,100,1,50,'%']],'区间长度一半，落在左半边的概率也是一半吗？','对 |ψ|² 积分。概率密度正比于 x²，粒子更容易出现在右侧。',([t])=>[100*(t/100)**3,'左侧概率','%','归一化 ∫₀ᴸ A²x² dx = 1，故 A² = 3/L³。','P(0 到 b) = (b/L)³ = '+fmt((t/100)**3,6)+'。','右侧概率为 '+pct(1-(t/100)**3)+'。只有选定区间才谈得上区间概率。'])
mode('热力学第一定律','P15','1 mol 单原子理想气体，初温 300 K，初态相同。对比准静态等压与可逆等温过程，气体对外做功为正。',[['末体积 / 初体积',.5,3,.05,2]],'体积都翻倍，为什么吸热量不同？','等温时内能不变。等压时温度随体积变化，除做功外还要计入内能变化。',([r])=>{
 const e=8.314*300,w=e*(r-1);
 return [2.5*w/1000,'等压过程吸热','kJ','等压末温 '+val(300*r,'K')+'，W = pΔV = '+val(w/1000,'kJ')+'。','ΔU = 1.5RΔT = '+val(1.5*w/1000,'kJ')+'，Q = ΔU + W。','同体积比等温时，Q = W = RT ln(V₂/V₁) = '+val(e*Math.log(r)/1000,'kJ')+'。负 Q 表示放热。']
});
mode('行波读图','P22','沿 x 正向传播的余弦波。A = 10 cm，λ = 2 m，T = 0.5 s。先固定时刻看波形，再固定位置改时间。',[['位置 x',0,4,.05,.25,'m'],['时间 t',0,1,.01,0,'s']],'在上升的波形斜坡上，质点下一瞬间往哪走？','波形向右平移，固定位置将迎来左侧的波形。因此右行波的质点速度与局部斜率异号。',([x,t])=>{
 const a=4*PI*t-PI*x,v=-40*PI*Math.sin(a);
 return [10*Math.cos(a),'质点位移','cm','y = 10 cos(4πt − πx)，相位为 '+fmt(a/PI)+'π。','对时间求导，竖直速度为 '+val(v,'cm/s')+'。',Math.abs(v)<1e-6?'到达波峰或波谷，瞬时速度为零。':(v>0?'质点向上。':'质点向下。')+'波的传播速度始终为 4 m/s。']
});
mode('双缝盖片','P24','波长 600 nm，缝距 0.20 mm，屏距 1 m。薄片盖住下缝，正方向取向下。采用近轴近似。',[['薄片厚度',0,10,.1,8,'μm'],['折射率',1,1.8,.05,1.6]],'盖片后条纹会变密吗？零级往哪边走？','薄片增加固定光程，条纹整体向被盖的缝移动。条纹间距由波长、屏距和缝距决定。',([e,n])=>{
 const q=(n-1)*e/.6;
 return [q*3,'零级向下平移','mm','附加光程差 (n − 1)e = '+val((n-1)*e,'μm')+'，相当于 '+fmt(q)+' 个波长。','Δx = λD / d = 3 mm，平移量 = 条纹间距 × 附加光程差 / λ。','移动级数不必是整数。附加光程为零时条纹不动。']
})
}
const em=owner==='em';
const style=document.createElement('style');
style.textContent=`
[data-lab]{font:600 15px/1.45 system-ui,sans-serif;cursor:pointer;border:1px solid #168077!important;border-radius:10px!important;padding:8px 12px!important;background:#e3f6ef!important;color:#07594f!important;display:inline-flex;align-items:center;gap:6px;min-height:42px}
#studyLab{--paper:#fcfbf7;--line:#cfdbd6;--ink:#1a3137;--tone:#12685a;--muted:#426568;--pale:#e0f3ea;--dot:#b94221;box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:0;width:min(760px,96vw);height:auto;max-width:96vw;max-height:92vh;max-height:92dvh;overflow:auto;border:1px solid var(--line);border-radius:18px;color:var(--ink);background:var(--paper);font:16px/1.65 system-ui,sans-serif;letter-spacing:normal;overscroll-behavior:contain;text-align:left}
#studyLab::backdrop{background:#071a27a6}
#studyLab *{box-sizing:border-box;min-width:0}
#studyLab button,#studyLab summary{cursor:pointer;color:var(--tone);background:transparent;min-height:38px;border:1px solid var(--line);padding:5px 11px;border-radius:9px;font:600 14px/1.5 system-ui}
#studyLab .topLab,#studyLab .labRow{display:flex;gap:7px;flex-wrap:wrap;align-items:center}
#studyLab .topLab{padding:10px 17px;position:sticky;top:0;z-index:3;background:var(--paper);border-bottom:1px solid var(--line);justify-content:space-between}
#studyLab .labGrid{display:grid;grid-template-columns:1fr 1fr;align-items:start;gap:16px}
#studyLab .labBody{padding:15px 18px 20px}
#studyLab [aria-pressed=true],#studyLab .targetLab{background:var(--tone);color:var(--paper)}
#studyLab h2{font:700 21px/1.4 system-ui;color:var(--ink);margin:14px 0 4px;padding:0}
#studyLab p,#studyLab details{font:inherit;color:inherit;margin:7px 0 13px;padding:0;border:0;background:none}
#studyLab summary{color:var(--tone);background:var(--pale);border:0;padding:10px 12px}
#studyLab label{display:block;font:inherit;color:inherit;margin:6px 0}
#studyLab output{float:right;font-weight:700;color:var(--tone);font-variant-numeric:tabular-nums}
#studyLab input[type=range]{display:block;width:100%;height:32px;margin:0;accent-color:var(--tone);touch-action:pan-y}
#studyLab .labResult{padding:10px 14px;border-radius:12px;background:var(--pale)}
#studyLab .labBig{display:block;color:var(--tone);font:750 25px/1.3 system-ui;font-variant-numeric:tabular-nums}
#studyLab svg{display:block;width:100%;height:auto;max-height:190px}
#studyLab .labAxis{font:13px/1.5 system-ui;color:var(--muted)}
#studyLab .labNote{border-top:1px solid var(--line);padding-top:8px;font-size:15px}
@media(max-width:620px){#studyLab .labGrid{grid-template-columns:1fr;gap:4px}#studyLab .labBody{padding:10px 13px}#studyLab .labRow{gap:5px}#studyLab button{padding:5px 8px}#studyLab svg{max-height:133px}}
@media screen{:root[data-bb-theme="dark"] #studyLab{--paper:#13232c;--line:#36545e;--ink:#e8f1ef;--tone:#7ce1c0;--pale:#19383c;--muted:#abc6c5;--dot:#ffae79}:root[data-bb-theme="dark"] [data-lab]{color:#9ce4d8!important;background:#153938!important}}
@media print{#studyLab,[data-lab]{display:none!important}}
`;
document.head.append(style);
const box=document.createElement('dialog');
box.id='studyLab';box.setAttribute('aria-label','公式实验室');
box.innerHTML='<div class="topLab"><b>公式实验室</b><button data-close type="button">返回讲义 ×</button></div><div class="labBody"><div class="labRow">'+modes.map((m,i)=>'<button data-mode="'+i+'">'+m.name+'</button>').join('')+'</div><div id="labPane"></div></div>';
document.body.append(box);
const pane=box.querySelector('#labPane');
function chart(m,vals){
 const [label,min,max]=m.params[0],span=max-min;
 const series=Array.from({length:101},(_,i)=>m.calc([+min+span*i/100,...vals.slice(1)])[0]);
 const low=Math.min(0,...series),high=Math.max(0,...series),spread=high-low||1;
 const Y=v=>+(114-94*(v-low)/spread).toFixed(2);
 const point=[47+235*(vals[0]-min)/span,Y(m.calc(vals)[0])],p=series.map((y,i)=>(47+2.35*i).toFixed(2)+','+Y(y)).join(' ');
 const num=(x,y,v,align='end')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" fill="currentColor" font-size="12">'+fmt(v,2)+'</text>';
 return '<svg viewBox="0 0 306 143" role="img" aria-label="变化曲线，圆点为当前值"><path d="M47 16 V114 H282 M47 '+Y(0)+'H282" stroke="var(--muted)" fill="none"/>'+num(42,23,high)+num(42,115,low)+num(47,133,+min,'middle')+num(282,133,+max,'middle')+'<polyline points="'+p+'" fill="none" stroke="var(--tone)" stroke-width="2.5"/><path d="M'+point.join(' ')+' V114" stroke="var(--dot)" stroke-dasharray="3 3"/><circle cx="'+point[0]+'" cy="'+point[1]+'" r="5" fill="var(--dot)" stroke="var(--paper)" stroke-width="2"/></svg><div class="labAxis">横轴　'+label+(m.params[0][5]?' / '+m.params[0][5]:'')+'　·　圆点是当前值</div>';
}
function draw(i){
 const m=modes[i];box.querySelectorAll('[data-mode]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 pane.innerHTML='<h2>'+m.name+'</h2>'+(owner==='tm'||owner==='ph'?'<p>本演示另设条件，请按下方参数计算。</p>':'')+'<p>'+m.context+'</p><details><summary>先想一想　'+m.ask+'</summary><p>'+m.why+'</p></details><div class="labGrid"><div>'+m.params.map(([name,min,max,step,v,u])=>'<label><output></output>'+name+'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" aria-label="'+name+'"></label>').join('')+'<button data-default>恢复初值</button></div><div class="labResult"></div></div><div class="labNote" aria-live="polite"></div><div class="labRow"><button class="targetLab">去做 '+m.id.toUpperCase()+' 例题 →</button><button data-close>留在原题</button></div>';
 const inputs=Array.from(pane.querySelectorAll('input'));
 function change(){
 const v=inputs.map((x,j)=>{x.previousElementSibling.value=val(+x.value,m.params[j][5]);return +x.value});
 const [y,title,unit,...why]=m.calc(v);
 pane.querySelector('.labResult').innerHTML=title+'<strong class="labBig">'+val(y,unit)+'</strong>'+chart(m,v);
 pane.querySelector('.labNote').innerHTML=why.map((s,j)=>'<p><b>'+['列式','代入','检验'][j]+'　</b>'+s+'</p>').join('');
 }
 pane.oninput=change;change();
 pane.querySelector('[data-default]').onclick=()=>{inputs.forEach((x,j)=>x.value=m.params[j][4]);change()};
 pane.querySelector('.targetLab').onclick=()=>{box.close();if(em)window.emLabReturn(m.id);else window.goto(route(m.id))};
 box.scrollTop=0;
}
function route(id){const i=units.findIndex(u=>u[6].includes(id));return 'q-'+i+'-'+units[i][6].indexOf(id)}
box.addEventListener('click',e=>{if(e.target.closest('[data-close]'))box.close();if(e.target.hasAttribute('data-mode'))draw(+e.target.dataset.mode)});
box.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()});
function openLab(i){if(!box.open)box.showModal();draw(i)}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-lab]');if(b)openLab(+b.dataset.lab||0);
});
const back=window.babylonReaderBack;
window.babylonReaderBack=()=>{if(box.open){box.close();return true}return back?.()||false};
function trigger(i=0,text='公式实验室'){
 const b=document.createElement('button');b.type='button';b.dataset.lab=i;b.textContent=text;return b
}
if(em){
 const key='em-study.retry.v1',pending=new Set(),renderLabels=[];let memoryOnly=false;
 function retryIds(){
  const ids=JSON.parse(localStorage.getItem(key)??'[]');
  if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'))throw Error();
  return new Set(ids);
 }
 function syncRetry(ids){
  pending.clear();
  for(const id of ids)if(document.getElementById(id)?.classList.contains('sheet'))pending.add(id);
 }
 try{syncRetry(retryIds())}catch{memoryOnly=true}
 function retryButton(sheet){
 const b=document.createElement('button'),id=sheet.id;
 b.type='button';b.className='padWatch';
 const label=()=>{b.textContent=(pending.has(id)?'已会 · 移出重练':'加入重练')+(memoryOnly?'（本次有效）':'');b.setAttribute('aria-pressed',String(pending.has(id)))};
 b.onclick=()=>{
 const add=!pending.has(id);
 if(add)pending.add(id);else pending.delete(id);
 if(!memoryOnly)try{
  // Merge only this button's change with the latest list from all windows.
  const latest=retryIds();
  if(add)latest.add(id);else latest.delete(id);
  localStorage.setItem(key,JSON.stringify([...latest]));
  syncRetry(latest);
 }catch{memoryOnly=true}
 for(const refresh of renderLabels)refresh();
 };renderLabels.push(label);label();return b
 }
 function showPending(hub){
 const first=hub.querySelector('.s-hero');if(!first||!pending.size||hub.querySelector('.retryEm'))return;
 const card=document.createElement('div');card.className='s-card s-area retryEm';
 card.innerHTML='<b>闭卷重练 · '+pending.size+' 题</b><p>再次答对后，在原题点“移出重练”。</p>';
 for(const id of pending){
 const b=document.createElement('button');b.className='s-lt';b.textContent=id.toUpperCase()+' '+(document.getElementById(id).querySelector('h1,h2,h3')?.textContent||'').slice(0,20);
 b.onclick=()=>window.emLabReturn(id);card.append(b)
 }
 first.after(card)
 }
 function attach(){
 const hub=document.querySelector('#padHub');
 showPending(hub);
 const d=hub.querySelector('.s-bar .s-wrap');
 if(d&&!d.querySelector('[data-lab]'))d.append(trigger());
 }
 new MutationObserver(attach).observe(document.getElementById('padHub'),{childList:true});attach();
 for(const el of document.querySelectorAll('.sheet')){
 if(el.querySelector('details.solution'))el.querySelector('.lessonref')?.after(retryButton(el));
 const i=modes.findIndex(m=>m.id[0]===el.id[0]);
 if(i>=0)(el.querySelector('[data-pad-topic]')||el.firstElementChild).after(trigger(i,'动手试 · '+modes[i].name));
 }
}else{
 const h=document.querySelector('header');h.insertBefore(trigger(),h.querySelector('a'));
 window.topicLab=(i,id)=>{
 let n=i;
 if(owner==='ps')n=({E07:6,EX1:7,E18:8,E19:5,E13:4,E14:4,E20:0})[id]??i;
 if(owner==='ph')n=i===0?(['P08','P09','P10','P11','PX2'].includes(id)?1:0):i+1;
 return '<button type="button" data-lab="'+n+'">动手试 · '+modes[n].name+'</button>';
 };
}
if(location.hash==='#lab')openLab(0);
})();
