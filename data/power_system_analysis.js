window.SUBJECT_BANKS = window.SUBJECT_BANKS || {};
window.SUBJECT_BANKS["power_system_analysis"] = {
  "meta": {
    "version": "1.0.0",
    "subjectId": "power_system_analysis",
    "subjectName": "电力系统分析",
    "generatedAt": "2026-12-06",
    "totalQuestions": 36,
    "totalChapters": 6,
    "renderedFigurePages": 0,
    "appName": "巴比伦"
  },
  "chapters": [
    {
      "id": "ch1",
      "num": 1,
      "title": "第1章 电力系统建模与标幺制",
      "shortTitle": "电力系统建模·标幺制",
      "examWeight": "期末重点",
      "syllabusScope": "课程大纲第1—4项：电力系统概念、输电线路、变压器、负荷与同步发电机模型，以及多级电压网络的标幺值计算。",
      "summary": "先画等值电路并统一电压等级，再用标幺制组织线路、变压器、负荷与发电机参数。",
      "points": [
        {
          "name": "电力系统基本概念",
          "tag": "高频",
          "keyFormulas": [
            "U_{\\mathrm{load},N}=U_N\\quad(\\text{用电设备接于额定电压为 }U_N\\text{ 的系统})",
            "U_{GN}=1.05U_N\\quad(\\text{发电机额定电压按课件规定选取})",
            "U_{1N}=U_{GN}\\ \\text{或}\\ U_N,\\quad U_{2N}=1.10U_N\\quad(\\text{升压变压器：一次侧分别接发电机或线路})",
            "U_{1N}=U_N,\\quad U_{2N}=1.05U_N\\ \\text{或}\\ 1.10U_N\\quad(\\text{降压变压器})"
          ],
          "coreNotes": "额定电压是设备与系统配合及后续基准换算的起点。课件规定：用电设备额定电压等于系统额定电压，发电机额定电压为系统额定电压的1.05倍。变压器须区分升压、降压及绕组连接对象：升压变压器一次绕组接发电机时取发电机额定电压，接线路时取线路额定电压，二次绕组取线路额定电压的1.10倍；降压变压器一次绕组取线路额定电压，二次绕组取线路额定电压的1.05或1.10倍。",
          "commonPitfalls": "把所有设备的额定电压都取成系统额定电压；混淆升压与降压变压器的绕组规则；忽略升压变压器一次绕组究竟与发电机还是线路相连。"
        },
        {
          "name": "输电线路模型与参数",
          "tag": "高频",
          "keyFormulas": [
            "z_0=r_0+jx_0,\\quad y_0=g_0+jb_0\\quad(\\text{单位长度参数；}r_0,x_0\\text{ 用 }\\mathrm{\\Omega}\\cdot\\mathrm{km}^{-1}\\text{，}g_0,b_0\\text{ 用 }\\mathrm{S}\\cdot\\mathrm{km}^{-1})",
            "\\gamma=\\sqrt{z_0y_0},\\quad Z_c=\\sqrt{\\frac{z_0}{y_0}}\\quad(\\text{均匀分布参数线路})",
            "\\begin{bmatrix}\\dot U(l)\\\\\\dot I(l)\\end{bmatrix}=\\begin{bmatrix}\\cosh(\\gamma l)&Z_c\\sinh(\\gamma l)\\\\\\frac{1}{Z_c}\\sinh(\\gamma l)&\\cosh(\\gamma l)\\end{bmatrix}\\begin{bmatrix}\\dot U_2\\\\\\dot I_2\\end{bmatrix}\\quad(\\text{已知受端 }\\dot U_2,\\dot I_2\\text{，}l\\text{ 为距端口2的距离})"
          ],
          "coreNotes": "架空线路以单位长度电阻、电抗、电导和电纳描述，参数受气候、地理和架设条件影响。分布参数模型才是输电线路的精确模型；实际分析更关心输入、输出端口关系。已知端口2的电压、电流时，可用精确方程求距该端口为l处的电压、电流。课件未给出简化为集总模型的具体判据，因此不能自行添加线路长度阈值。",
          "commonPitfalls": "把单位长度参数直接当作全线参数；把分布参数模型误称为近似模型；混淆待求点到端口2的距离与线路全长；在缺少依据时自行设定集总简化条件。"
        },
        {
          "name": "变压器与负荷模型",
          "tag": "高频",
          "keyFormulas": [
            "Z_T=R_T+jX_T,\\quad Y_T=G_T-jB_T\\quad(\\text{Γ型等值模型的串联阻抗与励磁支路导纳})",
            "R_{T*}=\\Delta P_{S*},\\quad X_{T*}=U_{S*}\\quad(\\text{以变压器自身 }S_N,U_N\\text{ 为基准})",
            "G_{T*}=\\Delta P_{0*},\\quad B_{T*}=I_{0*}\\quad(\\text{以变压器自身 }S_N,U_N\\text{ 为基准，励磁支路写为 }G_T-jB_T)"
          ],
          "coreNotes": "短路试验在额定电流下反映变压器铜损和漏阻抗，空载试验在额定电压下反映励磁损耗和励磁阻抗。电力系统分析中可将T型模型近似为Γ型模型，依据是励磁电流远小于额定电流，且额定负载时一次绕组漏阻抗压降很小。π型等值电路消去理想变压器，各侧参数无需归算，适合计算机使用。负荷方面，材料只给出用电设备额定电压等于系统额定电压，未给出进一步的静态或动态负荷等值模型。",
          "commonPitfalls": "互换空载试验与短路试验对应的参数；忽略Γ型近似的依据；将励磁支路误写为G_T+jB_T；把用电设备额定电压规则误当成完整的负荷等值模型。"
        },
        {
          "name": "同步发电机模型",
          "tag": "高频",
          "keyFormulas": [
            "X_{d,B*}^{\\prime}=X_{d,N*}^{\\prime}\\frac{U_{GN}^{2}}{S_{GN}}\\frac{S_B}{U_B^{2}}\\quad(\\text{由发电机额定基准 }S_{GN},U_{GN}\\text{ 换算到统一基准 }S_B,U_B)"
          ],
          "coreNotes": "所附材料未展开同步发电机的完整等值电路或动态方程，仅在标幺值例题中以d轴暂态电抗表示发电机电抗。例题中的该电抗是发电机自身额定容量、额定电压基准下的标幺值，接入全系统等值网络前，必须换算到统一的容量基准和所在电压级的电压基准。",
          "commonPitfalls": "把例题中的暂态电抗当作有名欧姆值，或把自身额定基准下的标幺值直接用于另一基准；不能依据现有材料扩展出未给出的完整同步机动态模型。"
        },
        {
          "name": "标幺值与基准换算",
          "tag": "高频",
          "keyFormulas": [
            "Z_B=\\frac{U_B^2}{S_B},\\quad X_{*(B)}=\\frac{X}{Z_B}=X\\frac{S_B}{U_B^2}\\quad(\\text{X为有名电抗，}U_B\\text{为线电压，}S_B\\text{为三相容量})",
            "X_{*(B)}=X_{*(N)}\\frac{U_N^2}{S_N}\\frac{S_B}{U_B^2}\\quad(\\text{由设备额定基准 }S_N,U_N\\text{ 换算到统一基准 }S_B,U_B)",
            "R_{T*}=\\Delta P_{S*}=\\frac{\\Delta P_S}{S_N},\\quad X_{T*}=U_{S*}=\\frac{U_S\\%}{100}\\quad(\\text{变压器以自身 }S_N,U_N\\text{ 为基准，损耗与容量采用一致单位})",
            "G_{T*}=\\Delta P_{0*}=\\frac{\\Delta P_0}{S_N},\\quad B_{T*}=I_{0*}=\\frac{I_0\\%}{100}\\quad(\\text{变压器以自身 }S_N,U_N\\text{ 为基准})",
            "X_{R*(B)}=\\frac{X_R\\%}{100}\\frac{U_{RN}^{2}}{S_{RN}}\\frac{S_B}{U_B^2},\\quad S_{RN}=\\sqrt{3}U_{RN}I_{RN}\\quad(\\text{三相电抗器百分电抗按第27页例题换算})"
          ],
          "coreNotes": "标幺换算先统一容量基准，再按电压级确定电压基准。有名电抗通过阻抗基准换算；设备自身标幺值或百分值则先明确其额定基准，再换算到统一基准。变压器以自身额定值为基准时，短路损耗标幺值等于等值电阻标幺值，短路电压标幺值等于等值电抗标幺值；空载损耗标幺值等于等值电导标幺值，空载电流标幺值等于等值电纳标幺值。第27页例题中，线路和电缆使用有名电抗换算，发电机、变压器和电抗器使用设备额定参数换算。",
          "commonPitfalls": "漏写电压基准的平方；将容量基准与电压基准的换算方向颠倒；混用不同电压级的电压基准；百分数漏除以100；损耗与额定容量单位不一致；电抗器三相额定容量漏掉√3。"
        }
      ]
    },
    {
      "id": "ch2",
      "num": 2,
      "title": "第2章 电力系统潮流计算",
      "shortTitle": "电力系统潮流计算",
      "examWeight": "期末重点",
      "syllabusScope": "课程大纲第5—6项：简单与复杂潮流，节点方程、手算潮流、牛顿—拉夫逊法与PQ分解法。",
      "summary": "从节点功率和电压方程出发，区分简单手算、牛顿—拉夫逊与PQ分解法的适用条件和迭代步骤。",
      "points": [
        {
          "name": "节点功率与电压方程",
          "tag": "高频",
          "keyFormulas": [
            "\\boldsymbol Y\\boldsymbol U=\\boldsymbol I\\qquad\\text{（节点导纳矩阵形式，各量采用统一参考方向）}",
            "\\boldsymbol Z\\boldsymbol I=\\boldsymbol U,\\qquad \\boldsymbol Z=\\boldsymbol Y^{-1}\\qquad\\text{（节点导纳矩阵可逆时）}",
            "\\tilde S_i=\\tilde U_i\\tilde I_i^{*}=P_i+\\mathrm{j}Q_i\\qquad\\text{（节点注入功率与注入电流采用关联的参考方向）}"
          ],
          "coreNotes": "节点电压方程用网络参数联系节点注入电流与节点电压，是进一步建立节点功率失配和潮流修正方程的基础。导纳形式为YU=I；当导纳矩阵可逆时，可写成阻抗形式ZI=U，其中Zii为节点i的自阻抗，Zij为节点i、j之间的互阻抗。计算节点复功率时还必须统一注入功率与注入电流的参考方向。所附材料直接给出了矩阵电压方程，但未展开极坐标形式的节点功率方程。",
          "commonPitfalls": "把节点阻抗矩阵理解为对导纳矩阵逐元素取倒数；正确关系是整个矩阵求逆。还应区分自阻抗与互阻抗，并避免在复功率计算中混用不同的电流参考方向。"
        },
        {
          "name": "简单开式网络潮流",
          "tag": "高频",
          "keyFormulas": [
            "\\Delta\\tilde S_Z=\\frac{{P_2'}^{2}+{Q_2'}^{2}}{U_2^{2}}R+\\mathrm{j}\\frac{{P_2'}^{2}+{Q_2'}^{2}}{U_2^{2}}X=\\frac{{P_1'}^{2}+{Q_1'}^{2}}{U_1^{2}}R+\\mathrm{j}\\frac{{P_1'}^{2}+{Q_1'}^{2}}{U_1^{2}}X\\qquad\\text{（同一串联支路，已知首端或末端同端功率与电压）}",
            "U_1-U_2=\\Delta U_1=\\frac{P_1R+Q_1X}{U_1}=\\frac{P_2R+Q_2X}{U_2}=\\Delta U_2\\qquad\\text{（一般线路两侧相位差不大时，取电压降落纵向分量的近似式）}"
          ],
          "coreNotes": "开式网络计算以首端或末端已知的同端电压、功率为起点，在线路或变压器串联支路上交替进行功率平衡和电压计算。串联阻抗损耗可由任一端相应的支路功率和电压求得。一般输电线路两侧相位差不大时，电压损耗可用电压降落纵向分量近似表示。高压输电线路电抗远大于电阻时，传输有功功率主要使受端电压相位滞后，传输无功功率主要造成电压下降。",
          "commonPitfalls": "计算损耗或电压降落时混用不同端的P、Q、U；忽略功率正方向；把电压损耗的标量近似关系与电压降落的相量关系混淆。高压线路中也不能把有功对相角、无功对电压幅值的主要影响绝对化为唯一影响。"
        },
        {
          "name": "闭式网络与循环功率",
          "tag": "高频",
          "keyFormulas": [
            "\\tilde S_{\\mathrm c}=\\frac{(\\tilde U_A-\\tilde U_B)U_N}{Z_\\Sigma^{*}}\\qquad\\text{（两端供电网络，取电源I送出功率中的循环附加项为正）}",
            "\\tilde S_I=\\frac{\\sum_{i=1}^{n}Z_i^{*}\\tilde S_i}{Z_\\Sigma^{*}}+\\tilde S_{\\mathrm c}\\qquad\\text{（含n个负荷的两端供电网络，采用额定电压计算）}",
            "\\tilde S_{II}=\\frac{\\sum_{i=1}^{n}(Z_i^{\\prime})^{*}\\tilde S_i}{Z_\\Sigma^{*}}-\\tilde S_{\\mathrm c}\\qquad\\text{（与电源I采用相同的循环功率正方向）}",
            "\\tilde U_A=\\tilde U_B\\ \\Longrightarrow\\ \\tilde S_{\\mathrm c}=0\\qquad\\text{（两电源电压相等；简单环网时循环功率亦为零）}"
          ],
          "coreNotes": "两端供电网络中，每个电源送出的功率都可分解为自然功率和循环功率。自然功率由线路阻抗与负荷分布决定，与系统电压无关；循环功率由两个供电点的电压差和网络参数决定，与负荷分布无关。公式中ZΣ为整条线路总阻抗，Zi、Z′i分别为第i个负荷点到供电点B和A的总阻抗，星号表示共轭，UN为额定电压。两电源电压相等或属于简单环网时，循环功率为零。",
          "commonPitfalls": "把自然功率与循环功率的决定因素对调；漏取阻抗共轭；两个电源使用相同循环功率方向而漏掉相反符号；认为所有闭式网络都必然存在非零循环功率。"
        },
        {
          "name": "牛顿-拉夫逊法",
          "tag": "高频",
          "keyFormulas": [
            "f(x^{(0)}+\\Delta x^{(0)})\\approx f(x^{(0)})+f'(x^{(0)})\\Delta x^{(0)}=0\\qquad\\text{（在初值附近泰勒展开并略去高次项）}",
            "\\Delta x^{(k)}=-\\frac{f(x^{(k)})}{f'(x^{(k)})},\\qquad x^{(k+1)}=x^{(k)}+\\Delta x^{(k)}\\qquad\\text{（当前迭代点可微且}f'(x^{(k)})\\ne0\\text{）}"
          ],
          "coreNotes": "牛顿-拉夫逊法通过当前近似解处的泰勒展开，略去高次项，用切线或线性化方程逼近非线性方程的零点。单变量问题由函数值和导数求修正量；潮流计算则将这一思想用于功率失配和电压修正。每轮更新后都要重新检查误差，只有满足精度要求才停止，初值本身不是计算结果。",
          "commonPitfalls": "漏掉修正量中的负号；在导数为零或接近零时仍机械套用公式；把猜测初值当作真解；更新变量后没有重新计算误差并判断收敛。"
        },
        {
          "name": "PQ分解法与迭代收敛",
          "tag": "高频",
          "keyFormulas": [
            "\\left[\\frac{\\Delta P^{(k)}}{U^{(k)}}\\right]=-\\boldsymbol B^{\\prime}\\left[U^{(k)}\\Delta\\delta^{(k)}\\right]\\qquad\\text{（满足PQ分解简化条件的有功—相角修正方程）}",
            "\\left[\\frac{\\Delta Q^{(k)}}{U^{(k)}}\\right]=-\\boldsymbol B^{\\prime\\prime}\\left[\\Delta U^{(k)}\\right]\\qquad\\text{（满足PQ分解简化条件的无功—电压修正方程）}"
          ],
          "coreNotes": "PQ分解法将NR法原有的n+m−1阶修正方程分解为一个n−1阶有功—相角方程和一个m阶无功—电压方程。B′、B″由节点导纳矩阵的虚部构成，是对称常数矩阵，迭代过程中保持不变。该方法具有线性收敛特性，达到同样精度时通常比NR法迭代次数多，但总体计算开销较小。课件给出的适用范围是一般110 kV及以上电网；35 kV及以下线路电阻电抗比较大，可能不满足简化条件并出现不收敛。",
          "commonPitfalls": "把迭代次数较多等同于总计算量更大；每轮像NR法一样重新构造系数矩阵；忽略B′与B″的阶数和常数矩阵性质；把110 kV及以上理解为必然收敛，或在35 kV及以下电阻电抗比较大的电网中不检查收敛性。"
        }
      ]
    },
    {
      "id": "ch3",
      "num": 3,
      "title": "第3章 有功、频率与无功、电压调整",
      "shortTitle": "有功、频率与无功、电…",
      "examWeight": "期末重点",
      "syllabusScope": "课程大纲第7—8项：有功平衡与频率调整、无功平衡与电压调整、调频与调压计算。",
      "summary": "有功不平衡表现为频率偏移，无功与网络电抗影响电压；计算时分清一次、二次调频及各类调压手段。",
      "points": [
        {
          "name": "有功平衡与频率特性",
          "tag": "高频",
          "keyFormulas": [],
          "coreNotes": "频率由发电机转速决定，互联电力系统的频率统一，因此频率是全局问题，其水平由有功功率平衡决定，充足的有功备用容量是保障频率质量的首要条件。在线路传输功率不越限时，有功电源的分布不会妨碍频率调整。分析负荷变化时，具有调速器且仍有可调容量的机组会自动按照功频静态特性参与频率的一次调整。所附页面未给出可用于计算的有功平衡方程或功频静态特性斜率公式。",
          "commonPitfalls": "把频率当作单个节点的局部问题；忽略线路传输功率不越限这一条件；只讨论机组是否装有调速器而不检查其是否仍有可调容量。"
        },
        {
          "name": "一次二次调频",
          "tag": "高频",
          "keyFormulas": [],
          "coreNotes": "一次调频是负荷变化后，具有调速器且仍有可调容量的机组按照功频静态特性自动进行的调节，肯定属于有差调节。二次调频是在一次调频基础上，利用调频器改变发电机输出定值，使发电机组的频率特性上下平移而产生的调节作用，由主调频厂承担，调频机组通过同步器平行移动功频静态特性并改变有功输出。二次调频能减小频率偏移，但不改变系统单位调节功率；它可以实现无差调节，前提是系统具有充足的备用容量。",
          "commonPitfalls": "认为二次调频通过改变系统单位调节功率来减小频差；把二次调频写成必然无差而遗漏备用容量条件；忽略一次调频的自动性和机组剩余可调容量条件。"
        },
        {
          "name": "无功平衡与电压特性",
          "tag": "高频",
          "keyFormulas": [
            "\\text{最小负荷、欠励磁运行：}\\quad 0.5Q_N\\leq Q_{\\mathrm{SC}}\\leq0.65Q_N",
            "\\text{最大负荷、过励磁运行：}\\quad Q_{\\mathrm{SC}}=Q_N"
          ],
          "coreNotes": "所附页面将无功补偿作为调压手段，给出静电电容器和同步调相机的分工况整定原则，但未给出无功功率平衡方程或电压静态特性表达式。静电电容器按“最小负荷不投并确定分接头、最大负荷全投并确定补偿容量”整定；同步调相机则在最小负荷时欠励磁运行，在最大负荷时过励磁运行。公式中的Q_SC表示调相机运行容量大小，Q_N表示其额定容量，不用于规定吸收或发出无功的正负号。",
          "commonPitfalls": "混淆最小负荷与最大负荷对应的设备状态；把调相机欠励磁、过励磁的容量条件颠倒；将材料未给出的无功平衡方程或电压静态特性公式当作本讲结论。"
        },
        {
          "name": "调压方式与无功补偿",
          "tag": "高频",
          "keyFormulas": [
            "\\text{逆调压：}\\quad U_{\\text{大负荷}}=1.05U_N,\\qquad U_{\\text{小负荷}}=U_N",
            "\\text{顺调压：}\\quad U_{\\text{大负荷}}>1.025U_N,\\qquad U_{\\text{小负荷}}<1.075U_N",
            "\\text{常调压：}\\quad 1.02U_N\\leq U_{\\text{中枢点}}\\leq1.05U_N",
            "\\text{发电机调压：}\\quad 0.95U_N\\leq U_G\\leq1.05U_N",
            "S_N\\leq6300\\,\\mathrm{kVA}\\quad\\Rightarrow\\quad\\text{3个分接头，}\\pm5\\%",
            "S_N\\geq8000\\,\\mathrm{kVA}\\quad\\Rightarrow\\quad\\text{5个分接头，}\\pm2\\times2.5\\%"
          ],
          "coreNotes": "中枢点调压方式的实质是对中枢点电压提出原则性要求。逆调压适用于供电线路较长、负荷变动较大的中枢点，要求高且实现难；顺调压适用于供电距离近、负荷变动不大的枢纽变电站，最容易实现；常调压适用于线路长度和负荷变动介于两者之间的情况。发电机调压通过改变励磁电流调整内电势和母线电压，最直接且无需额外投资，应优先考虑；它适合直供电的小系统并可实现逆调压，在复杂系统中一般作为辅助措施。改变变压器变比即按调压要求选择分接头，有载调压变压器可在线不停电切换；双卷变的分接头在高压绕组，三卷变在高压或中压绕组，对应额定电压的是主接头。6300 kVA及以下为3个分接头、±5%，8000 kVA及以上为5个分接头、±2×2.5%。公式中的U_N为相应额定电压。",
          "commonPitfalls": "把逆调压写成大负荷降压、小负荷升压；将顺调压的电压不等号方向写反；忽视发电机调压范围及复杂系统中的辅助定位；混淆主接头、分接头所在绕组或有载调压变压器不停电切换的特点。"
        }
      ]
    },
    {
      "id": "ch4",
      "num": 4,
      "title": "第4章 对称短路与同步发电机暂态",
      "shortTitle": "对称短路与同步发电机…",
      "examWeight": "期末重点",
      "syllabusScope": "课程大纲第9—12项：三相短路、同步发电机数学模型、突然短路暂态及短路电流实用计算。",
      "summary": "先分清无穷大电网与同步发电机模型，再分析短路周期、非周期分量及暂态衰减，最后进行实用短路计算。",
      "points": [
        {
          "name": "无穷大电网三相短路",
          "tag": "高频",
          "keyFormulas": [
            "\\text{无穷大电网三相短路，}a\\text{相全电流：}\\quad i_a=i_p+i_{ap}=I_{pm}\\sin(\\omega t+\\alpha-\\varphi)+\\left[I_m\\sin(\\alpha-\\varphi')-I_{pm}\\sin(\\alpha-\\varphi)\\right]e^{-\\frac{t}{T_a}}",
            "\\text{课件所述非周期分量最大的最严重条件下：}\\quad i_a=-I_{pm}\\cos(\\omega t)+I_{pm}e^{-\\frac{t}{T_a}}",
            "\\text{工频、短路后}t=0.01\\,\\mathrm{s}\\text{出现最大可能瞬时值时：}\\quad k_{\\mathrm{im}}=1+e^{-\\frac{0.01\\,\\mathrm{s}}{T_a}}",
            "\\text{同一最严重条件，且}I_{pm}=\\sqrt{2}I_p\\text{：}\\quad i_{\\mathrm{im}}=I_{pm}+I_{pm}e^{-\\frac{0.01\\,\\mathrm{s}}{T_a}}=\\sqrt{2}k_{\\mathrm{im}}I_p"
          ],
          "coreNotes": "无穷大电网按恒定电势源处理。三相短路后，各相全电流由周期分量与非周期分量叠加而成；各相周期分量幅值相等、相位互差120°且幅值不随时间衰减，非周期分量则按指数规律衰减，其初始值取决于短路发生时的条件。过渡过程结束后，非周期分量消失，稳态短路电流就是周期分量。最严重条件下，短路后约半个周期出现最大可能瞬时值，用于求短路冲击电流。式中I_m、I_pm和I_p分别为短路前电流幅值、短路后周期分量幅值和周期分量有效值，α为短路时刻相位，φ′和φ为短路前、后的阻抗角，T_a为非周期分量衰减时间常数。",
          "commonPitfalls": "误认为交流周期分量也按T_a衰减；将周期分量幅值I_pm与有效值I_p混用；忽略0.01 s对应工频半周期这一适用条件。"
        },
        {
          "name": "短路电流周期与非周期分量",
          "tag": "高频",
          "keyFormulas": [
            "\\text{无穷大电网短路后的基频周期分量，}I_p\\text{为其有效值：}\\quad i_p(t)=I_{pm}\\sin(\\omega t+\\alpha-\\varphi),\\qquad I_{pm}=\\sqrt{2}I_p",
            "\\text{非周期分量时间常数为}T_a\\text{时：}\\quad i_{ap}(t)=i_{ap}(0)e^{-\\frac{t}{T_a}}",
            "\\text{任意时刻的全电流：}\\quad i_a(t)=i_p(t)+i_{ap}(t);\\qquad \\text{过渡过程结束后：}\\quad i_a(t)=i_p(t)"
          ],
          "coreNotes": "短路全电流的瞬时值等于周期分量与非周期分量之和。周期分量是正弦基频电流，在无穷大电网中幅值保持不变；非周期分量是按时间常数T_a指数衰减的直流电流。三相的非周期分量并不相同，其初始值与短路发生时的条件有关，直流分量起始值越大，短路电流瞬时值越大。稳态时只保留周期分量。设备热稳定和继电保护整定主要关注周期分量，而最大瞬时值分析必须计入非周期分量。",
          "commonPitfalls": "认为三相非周期分量也幅值相等并互差120°；把T_a误用于周期分量；求最大瞬时值时漏加直流分量，或认为稳态全电流仍含非周期分量。"
        },
        {
          "name": "同步发电机基本方程",
          "tag": "高频",
          "keyFormulas": [
            "\\text{对电流、电压和磁链采用同一派克变换矩阵}P\\text{：}\\quad i_{dq0}=P i_{ABC},\\qquad u_{dq0}=P u_{ABC},\\qquad \\psi_{dq0}=P\\psi_{ABC}",
            "\\text{采用与正变换一致的逆矩阵}P^{-1}\\text{：}\\quad i_{ABC}=P^{-1}i_{dq0},\\qquad u_{ABC}=P^{-1}u_{dq0},\\qquad \\psi_{ABC}=P^{-1}\\psi_{dq0}"
          ],
          "coreNotes": "派克变换的本质是同一变量在abc坐标系与dq0坐标系之间的坐标变换，可用于电流、电压、磁链、磁势等量，被变换量可以对称，也可以不对称。将其用于同步电机模型，可解决电感参数时变带来的建模困难。对电压、电流和磁链统一进行派克变换，即得到dq0坐标系下的同步发电机基本方程；系数β的不同选择会形成不同形式的派克变换，因此必须按同一约定书写正变换和逆变换。",
          "commonPitfalls": "把派克变换误认为只适用于电流或对称量；混用不同β取值对应的变换矩阵；正、逆变换方向写反。"
        },
        {
          "name": "突然三相短路暂态",
          "tag": "高频",
          "keyFormulas": [],
          "coreNotes": "同步发电机机端突然三相短路后，短路过程依次为次暂态过程、暂态过程和短路稳态。次暂态由阻尼绕组和励磁绕组共同主导，此阶段短路电流最大；由于阻尼绕组时间常数相对励磁绕组很小，次暂态持续很短。随后进入由励磁绕组主导的暂态过程，此时阻尼绕组电流为零，而励磁绕组时间常数较长，暂态可持续到秒级。最后励磁电流自由分量衰减至零，进入短路稳态。该划分用于判断不同时间段的主导物理过程和短路电流特征。",
          "commonPitfalls": "颠倒次暂态、暂态和稳态的顺序；在暂态阶段仍计入阻尼绕组电流；把无穷大电网中周期分量幅值不变的结论直接套用于同步发电机机端短路。"
        },
        {
          "name": "短路电流实用计算",
          "tag": "高频",
          "keyFormulas": [
            "\\text{第一周期短路电流最大有效值，}I_p\\text{为周期分量有效值：}\\quad I_{\\mathrm{im}}=I_p\\sqrt{1+2\\left(k_{\\mathrm{im}}-1\\right)^2}",
            "\\text{工频且采用与冲击电流相同的}k_{\\mathrm{im}}\\text{时：}\\quad i_{\\mathrm{im}}=\\sqrt{2}k_{\\mathrm{im}}I_p,\\qquad k_{\\mathrm{im}}=1+e^{-\\frac{0.01\\,\\mathrm{s}}{T_a}}"
          ],
          "coreNotes": "电力系统三相短路实用计算以短路电流周期（基频）分量为主，内容包括起始次暂态电流、系统电势源与负荷共同提供的短路冲击电流，以及短路后不同时刻的周期分量。不同目的对应不同特征量：冲击电流用于电动力稳定度校验，短路电流有效值用于设备容量校验，周期分量用于热稳定度及继电保护和自动装置整定，零序电流分量用于分析输电线路对通信的干扰。第一周期最大有效值可由周期分量有效值I_p和冲击系数k_im换算，冲击系数应按具体场景选择。",
          "commonPitfalls": "不区分校验目的而统一采用冲击电流；漏算负荷提供的冲击电流；把起始次暂态电流当作任意时刻的周期分量；混用冲击电流瞬时值i_im与第一周期有效值I_im。"
        }
      ]
    },
    {
      "id": "ch5",
      "num": 5,
      "title": "第5章 不对称故障与序网",
      "shortTitle": "不对称故障·序网",
      "examWeight": "期末重点",
      "syllabusScope": "课程大纲第13—14项：对称分量法、各元件序阻抗、序网制定、不对称短路与断线分析。",
      "summary": "用对称分量把不对称故障分解到各序网络，按故障边界条件求序电流、相电流和断线情况。",
      "points": [
        {
          "name": "对称分量法",
          "tag": "高频",
          "keyFormulas": [],
          "coreNotes": "三个不对称的三相相量可唯一分解为正序、负序、零序三组三相对称相分量。它适用于线性电路：每个相序分量可独立满足欧姆定律和基尔霍夫定律，因而可把不对称故障转化为三个相序下的对称单相电路分别计算，再用叠加原理求三相不对称电气量。故障后应区分参数仍三相对称的正常部分和局部三相不对称的故障部分。",
          "commonPitfalls": "把不对称理解为整个系统参数均不对称；忽略该方法的线性电路与叠加原理适用前提；只分解不合成，未还原实际三相量。"
        },
        {
          "name": "各元件序阻抗与序网",
          "tag": "高频",
          "keyFormulas": [],
          "coreNotes": "正序网与三相对称短路等值网络相似但有故障点正序电压分量，属于有源网络：同步发电机用次暂态电抗，变压器用漏电抗 X_T，线路用 X_1。负序网的元件连接结构与正序网相同，但发电机用 X_2、电源电势置零，线路与变压器的负序电抗等于正序电抗，属于无源网络。零序网也是无源网络，其三相零序电流大小、相位相同，必须经大地或架空地线等构成通路；变压器零序电抗由结构和一、二次绕组接线确定，线路零序电抗由线路结构、地线型号与数量、接地方式等确定，多回平行线路还须计入零序互感。仅当短路发生在变压器 Y0 侧时才考虑在零序网中计及该变压器；Y 绕组与外电路断开，Y0 绕组与外电路接通，Δ 绕组与外电路断开但与励磁支路并联。",
          "commonPitfalls": "把正序网判为无源网或给负序网、零序网保留独立电源；将零序网机械画成正序网；遗漏接地返回路径、变压器接线影响及平行线路零序互感。"
        },
        {
          "name": "单相接地故障",
          "tag": "高频",
          "keyFormulas": [
            "\\dot{I}_{fB}=\\dot{I}_{fC}=0\\quad(\\text{材料图示的 A 相接地短路边界条件})"
          ],
          "coreNotes": "所附材料以单相接地短路为例，给出非故障两相电流为零的边界条件，即故障相可存在接地电流，另外两相故障电流为零。分析时先将该局部不对称边界条件用正、负、零序分量表示，再结合三个序网求解并合成三相量。材料未给出完整复合序网连接和短路电流计算公式，因此不在本补充中补写。",
          "commonPitfalls": "误把三相故障电流都视为非零；未说明故障相就机械套用 A 相接地下标；在材料未支持的情况下混用其他故障类型的复合序网或电流公式。"
        },
        {
          "name": "两相短路与两相接地",
          "tag": "高频",
          "keyFormulas": [
            "\\dot I_{fa0}=0,\\qquad \\dot I_{fa1}=-\\dot I_{fa2},\\qquad \\dot U_{fa1}=\\dot U_{fa2}\\qquad(\\text{b、c 相两相短路})",
            "\\dot I_{fa1}=\\frac{\\dot E_{\\mathrm{th}}}{Z_{1\\Sigma}+Z_{2\\Sigma}},\\qquad \\lvert\\dot I_{fb}\\rvert=\\lvert\\dot I_{fc}\\rvert=\\sqrt{3}\\,\\lvert\\dot I_{fa1}\\rvert",
            "\\dot U_{fa1}=\\dot U_{fa2}=\\dot U_{fa0},\\qquad \\dot I_{fa1}+\\dot I_{fa2}+\\dot I_{fa0}=0\\qquad(\\text{b、c 相两相接地})",
            "\\dot I_{fa1}=\\frac{\\dot E_{\\mathrm{th}}}{Z_{1\\Sigma}+\\frac{Z_{2\\Sigma}Z_{0\\Sigma}}{Z_{2\\Sigma}+Z_{0\\Sigma}}}",
            "\\dot I_{fa2}=-\\frac{Z_{0\\Sigma}}{Z_{2\\Sigma}+Z_{0\\Sigma}}\\dot I_{fa1},\\qquad \\dot I_{fa0}=-\\frac{Z_{2\\Sigma}}{Z_{2\\Sigma}+Z_{0\\Sigma}}\\dot I_{fa1},\\qquad \\dot I_g=3\\dot I_{fa0}",
            "Z_{0,n}=3Z_n"
          ],
          "coreNotes": "使用条件：正常部分三相对称、参数线性，故障仅存在于局部，可采用对称分量法。以下统一以 A 相为特殊相、b 相与 c 相故障，并假设金属性故障、不计电弧及接地过渡电阻；正序戴维南等值电势记为 E_th，故障点看入的各序等值阻抗记为 Z_1Σ、Z_2Σ、Z_0Σ。两相短路与两相接地的区别是后者存在零序通路，不能混用复合序网。零序网络必须按发电机及负荷中性点、变压器接线和中性点接地阻抗判定：中性点不接地星形或三角形侧无零序通路时阻抗可视为无穷大；Y0/Δ 接线的 Δ 侧可形成零序环流并构成零序通路终点；中性点经阻抗接地时，该阻抗在零序等值电路中按三倍计入。所给页列出了两类故障的教学要求及序网基础，但未展示完整故障推导。",
          "commonPitfalls": "把两相短路与两相接地混用复合序网；在两相短路中误接入零序网络，或在两相接地时漏掉零序支路；未检查中性点和变压器接线便直接取零序阻抗为零或无穷大；遗漏中性点接地阻抗的三倍等值；未重新进行相别变换就把 b、c 相公式套用于其他故障相；存在过渡电阻时仍直接使用金属性故障公式。"
        },
        {
          "name": "断线故障分析",
          "tag": "高频",
          "keyFormulas": [
            "\\Delta\\dot U_{\\phi}=\\dot U_{f\\phi}-\\dot U_{f'\\phi}",
            "\\dot I_{fa}=0,\\qquad \\Delta\\dot U_{fb}=\\Delta\\dot U_{fc}=0\\qquad(\\text{A 相一相断线})",
            "\\dot I_{fa1}+\\dot I_{fa2}+\\dot I_{fa0}=0,\\qquad \\Delta\\dot U_{fa1}=\\Delta\\dot U_{fa2}=\\Delta\\dot U_{fa0}",
            "\\dot I_{fb}=\\dot I_{fc}=0,\\qquad \\Delta\\dot U_{fa}=0\\qquad(\\text{b、c 相两相断线})",
            "\\dot I_{fa1}=\\dot I_{fa2}=\\dot I_{fa0},\\qquad \\Delta\\dot U_{fa1}+\\Delta\\dot U_{fa2}+\\Delta\\dot U_{fa0}=0,\\qquad \\dot I_{fa}=3\\dot I_{fa1}"
          ],
          "coreNotes": "使用条件：正常部分三相对称、参数线性，将断线视为纵向不对称故障，以断口两侧的电压差 ΔU 为故障量，而不能直接使用故障点相对地电压代替。以下统一以 A 相为特殊相：一相断线指 A 相断开，两相断线指 b、c 相断开。一相断线的序量边界条件对应正、负、零序网络并联；两相断线对应正、负、零序网络串联。负序和零序网络通常无源，零序通路仍须按中性点接地方式及变压器接线判定。所给材料没有断线故障正文和数值算例，因此这里只补充通用边界条件与连接关系，具体等值电势、阻抗和断线电流必须由实际网络求取，不能据所附页编造数值结果或试验步骤。",
          "commonPitfalls": "把断线当作对地短路，误用相对地电压而不是断口两侧电压差；把一相断线的序网并联与两相断线的序网串联记反；只写电压条件而漏写断线相电流为零的条件；故障相别改变后仍机械套用 A 相特殊相公式；零序实际无通路时仍强行构成闭合零序回路；在缺少网络参数时直接给出断线电流数值。"
        }
      ]
    },
    {
      "id": "ch6",
      "num": 6,
      "title": "第6章 电力系统稳定性分析",
      "shortTitle": "电力系统稳定性分析",
      "examWeight": "期末重点",
      "syllabusScope": "课程大纲第15—17项：转子运动方程、静态稳定、暂态稳定、数值解法及提高稳定性的措施。",
      "summary": "以转子运动方程和功率特性为主线，分别使用小扰动、等面积定则与数值积分分析静态和暂态稳定。",
      "points": [
        {
          "name": "转子运动方程与功率特性",
          "tag": "高频",
          "keyFormulas": [
            "有名值角度方程，T_J 为惯性时间常数，功率采用同一标幺基准且角度用弧度：\\frac{T_J}{\\omega_N}\\frac{\\mathrm{d}^2\\delta}{\\mathrm{d}t^2}=P_m-P_e",
            "采用惯性常数 H 的形式，功率采用同一标幺基准且角度用弧度：\\frac{2H}{\\omega_s}\\frac{\\mathrm{d}^2\\delta}{\\mathrm{d}t^2}=P_m-P_e",
            "隐极机、忽略电阻的简单系统：P_e=\\frac{E_qU}{X_\\Sigma}\\sin\\delta",
            "凸极机的相应简单模型：P_e=\\frac{E_qU}{X_{d\\Sigma}}\\sin\\delta+\\frac{U^2}{2}\\left(\\frac{1}{X_{q\\Sigma}}-\\frac{1}{X_{d\\Sigma}}\\right)\\sin 2\\delta"
          ],
          "coreNotes": "机械功率与电磁功率之差决定同步发电机转子的角加速度，转子方程用于把功率不平衡转化为功角和相对角速度的时程。功角既是转子主磁场与气隙合成磁场的空间夹角，也是励磁电动势与机端电压相量的时间夹角。隐极机、忽略电阻的简单系统可用正弦功率特性求运行角和输送能力；凸极机还含二倍角项。使用运动方程时，Pm、Pe 必须采用同一标幺功率基准，功角导数必须使用弧度，T_J 与 H 两种形式的系数不得混用。",
          "commonPitfalls": "漏掉凸极机功率特性的二倍角项；混用 T_J 与 H 两种运动方程的系数；机械功率和电磁功率基准不一致；对功角求导或积分时使用角度而不是弧度。"
        },
        {
          "name": "静态稳定与小扰动",
          "tag": "高频",
          "keyFormulas": [
            "隐极机简单系统、既定网络下：S_{Eq}=\\frac{\\mathrm{d}P_e}{\\mathrm{d}\\delta}=\\frac{E_qU}{X_\\Sigma}\\cos\\delta=P_{\\max}\\cos\\delta",
            "同一隐极机简单系统的小扰动判据：S_{Eq}>0\\quad\\Leftrightarrow\\quad\\delta<90^\\circ",
            "隐极机简单系统的功率极限与运行角：P_{\\max}=\\frac{E_qU}{X_\\Sigma},\\qquad P_0=P_{\\max}\\sin\\delta_0",
            "P0 为当前有功、Pmax 为功率极限时：K_p=\\frac{P_{\\max}-P_0}{P_0}"
          ],
          "coreNotes": "静态稳定研究无穷小扰动后系统能否恢复到稳定平衡。既定网络中的隐极机简单系统以同步功率系数 SEq 判断恢复能力：SEq 大于零时，功角增加会使电磁功率增加，从而形成恢复作用；在该模型中对应 δ 小于 90°。静态稳定储备系数 Kp 衡量当前运行点与功率极限之间的裕度，运行点越接近功率极限，Kp 越小。上述判据不能脱离既定网络和简单系统模型任意推广，实际运行还需考虑电压、网络拓扑及其他稳定约束。",
          "commonPitfalls": "把 SEq 大于零或 δ 小于 90° 当作所有网络和机型的普适判据；混淆当前有功 P0 与功率极限 Pmax；Kp 的小数值与百分数换算错误；只比较储备系数而忽略题设规定的允许下限。"
        },
        {
          "name": "暂态稳定与等面积定则",
          "tag": "高频",
          "keyFormulas": [
            "单机无穷大系统的临界等面积条件：A_{\\mathrm{acc}}=A_{\\mathrm{dec}}",
            "单机无穷大系统，P2max 为故障期间功率峰值且角度用弧度：A_{\\mathrm{acc}}=\\int_{\\delta_0}^{\\delta_{cl}}\\left(P_m-P_{2\\max}\\sin\\delta\\right)\\mathrm{d}\\delta=P_m\\left(\\delta_{cl}-\\delta_0\\right)+P_{2\\max}\\left(\\cos\\delta_{cl}-\\cos\\delta_0\\right)",
            "单机无穷大系统，P3max 为故障后功率峰值且角度用弧度：A_{\\mathrm{dec}}=\\int_{\\delta_{cl}}^{\\delta_{\\max}}\\left(P_{3\\max}\\sin\\delta-P_m\\right)\\mathrm{d}\\delta=P_{3\\max}\\left(\\cos\\delta_{cl}-\\cos\\delta_{\\max}\\right)-P_m\\left(\\delta_{\\max}-\\delta_{cl}\\right)",
            "单机无穷大系统，P1max、P3max 分别为故障前和故障后功率峰值：\\delta_0=\\sin^{-1}\\left(\\frac{P_m}{P_{1\\max}}\\right),\\qquad \\delta_{\\max}=\\pi-\\sin^{-1}\\left(\\frac{P_m}{P_{3\\max}}\\right)",
            "同一单机无穷大模型且 P3max 与 P2max 不相等：\\cos\\delta_{cr}=\\frac{P_m\\left(\\delta_{\\max}-\\delta_0\\right)-P_{2\\max}\\cos\\delta_0+P_{3\\max}\\cos\\delta_{\\max}}{P_{3\\max}-P_{2\\max}}"
          ],
          "coreNotes": "暂态稳定研究短路、切机等大扰动后发电机能否保持同步。单机无穷大系统中，故障期间 Pe 小于 Pm 形成加速面积，故障切除后 Pe 大于 Pm 形成减速面积；临界状态时两者相等。实际切除角小于临界切除角时满足等面积条件，大于临界切除角时加速面积不能被减速面积吸收，通常首次摇摆失步。P1max、P2max、P3max 分别对应故障前、故障期间和故障后的电磁功率峰值。等面积定则适用于单机无穷大系统及结构较简单的两机系统，多机系统不能直接套用。",
          "commonPitfalls": "面积积分时使用角度；混淆三种运行状态下的功率峰值；把临界条件写成加速面积大于减速面积；仅因切除时间缩短就断定稳定；把单机等面积图直接用于多机系统。"
        },
        {
          "name": "数值积分与稳定计算",
          "tag": "高频",
          "keyFormulas": [
            "惯性常数 H 形式的一阶状态方程，功率采用同一标幺基准：\\frac{\\mathrm{d}\\delta}{\\mathrm{d}t}=\\Delta\\omega,\\qquad \\frac{\\mathrm{d}\\left(\\Delta\\omega\\right)}{\\mathrm{d}t}=\\frac{\\omega_s}{2H}\\left(P_m-P_e\\right)",
            "同步电角速度计算：\\omega_s=2\\pi f_N",
            "固定步长 h 的显式欧拉法，右端在第 k 步取值且角度使用弧度：\\Delta\\omega_{k+1}=\\Delta\\omega_k+h\\frac{\\omega_s}{2H}\\left(P_{m,k}-P_{e,k}\\right),\\qquad \\delta_{k+1}=\\delta_k+h\\Delta\\omega_k"
          ],
          "coreNotes": "将转子二阶运动方程改写为功角 δ 和相对角速度 Δω 的一阶状态方程后，可逐时步计算故障及故障切除后的功角时程，从而判断是否失步。显式欧拉法用当前步状态计算导数并更新下一状态，因此 δ 的更新使用旧的 Δω。实际工程计算应检查步长影响，必要时采用更小步长、改进欧拉法或龙格—库塔法，并检查能量误差。所有功角及其导数采用弧度，H、ωs 和功率基准必须前后一致。",
          "commonPitfalls": "显式欧拉更新功角时误用已经更新的相对角速度；故障切除后仍沿用故障期间的电磁功率；步长过大而不做复核；混用弧度和角度或混用不同功率基准。"
        },
        {
          "name": "提高稳定性的措施",
          "tag": "高频",
          "keyFormulas": [
            "隐极机简单系统且 U、XΣ 近似不变，下标 1、2 表示投入 AVR 前后：\\frac{\\Delta P_{\\max}}{P_{\\max,1}}=\\frac{E_{q2}-E_{q1}}{E_{q1}},\\qquad \\Delta P_{\\max}=P_{\\max,2}-P_{\\max,1}"
          ],
          "coreNotes": "提高静态稳定可从增大功率极限和同步功率系数入手，包括提高运行电压、降低网络等值电抗、增加并联输电通道、合理串联补偿及改善励磁控制。AVR 在机端电压下降时增大励磁，使 Eq 上升，从而提高简单系统的静态功率极限，但其作用受励磁顶值、时间常数、限幅和系统阻尼制约。提高暂态稳定则应减小加速面积或增大减速面积，可采用快速切除故障、自动重合闸、提高故障后网络输送能力、快速励磁、制动电阻、切机或切负荷及改善备用。采取措施后必须重新计算故障后的 Pe(δ) 和稳定条件，并校核电压、载流量、短路容量及设备过电压。",
          "commonPitfalls": "把提高静态稳定储备等同于保证大扰动后的首次摇摆不失步；认为提高 Eq 或缩短切除时间必然保证所有扰动下稳定；只看切除时间而不复核切除角和故障后功率特性；忽略励磁限幅、系统阻尼及设备安全约束。"
        }
      ]
    }
  ],
  "questions": [
    {
      "chapterId": "ch1",
      "knowledgePoints": [
        "电力系统基本概念"
      ],
      "type": "简答题",
      "difficulty": 1,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第1讲绪论.pdf",
      "sourcePage": 40,
      "needsFigure": false,
      "figureNote": "",
      "stem": "设交流三相电力系统的额定电压为 \\(U_N\\)。简述用电设备、发电机、升压变压器和降压变压器各侧绕组的额定电压选取规则；当升压变压器一次绕组分别与发电机、线路直接相连时，应如何区别？",
      "options": [],
      "answer": "用电设备额定电压取 \\(U_N\\)，发电机额定电压取 \\(1.05U_N\\)。升压变压器一次绕组与发电机直接相连时取发电机额定电压 \\(1.05U_N\\)，与线路相连时取线路额定电压 \\(U_N\\)，二次绕组取 \\(1.10U_N\\)。降压变压器一次绕组取线路额定电压 \\(U_N\\)，二次绕组取 \\(1.05U_N\\) 或 \\(1.10U_N\\)。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n发电机额定电压略高于系统额定电压，用于补偿供电过程中的电压降落。变压器二次侧额定电压按空载条件规定，带负载后还存在绕组及线路压降，因此二次绕组需保留一定电压裕度。答题时应先判断变压器是升压还是降压，再根据一次绕组的连接对象确定其额定电压，不能将一、二次绕组的规则互换。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统建模与标幺制 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS001",
      "origId": "PS-GEN-001"
    },
    {
      "chapterId": "ch1",
      "knowledgePoints": [
        "输电线路模型与参数"
      ],
      "type": "简答题",
      "difficulty": 2,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第2讲线路等值电路.pdf",
      "sourcePage": 40,
      "needsFigure": false,
      "figureNote": "",
      "stem": "架空输电线路单位长度电阻、电抗、电导和电纳分别有哪些物理意义？为什么由这些单位长度参数构成的分布参数模型可精确描述线路，而工程计算又常寻求简化？在缺少明确课程判据时，能否自行规定“线路很短就可采用集中参数”的固定长度阈值？",
      "options": [],
      "answer": "单位长度电阻对应串联有功损耗，电抗对应串联磁场储能，电导对应泄漏或电晕损耗，电纳对应并联电场储能。在将这些参数视为沿线均匀、恒定的前提下，分布参数模型可精确描述沿线电压、电流变化。集中参数属于工程简化，必须依据课程模型、频率、长度及误差要求进行校核；在缺少明确判据时，不能自行规定固定长度阈值。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n分布参数模型把线路看作连续系统，可描述电压、电流随位置和时间的变化；集中参数模型则把线路等效为有限个电阻、电抗、电导和电纳的组合，便于计算，但会引入近似误差。正确思路是先明确分析目标和允许误差，再选择模型，而不是机械背诵某个长度界限。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统建模与标幺制 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS002",
      "origId": "PS-GEN-002"
    },
    {
      "chapterId": "ch1",
      "knowledgePoints": [
        "变压器与负荷模型",
        "标幺值与基准换算"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第4讲标幺制.pdf",
      "sourcePage": 10,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某三相变压器额定容量 \\(S_N=20\\,\\mathrm{MVA}\\)，额定电压 \\(U_N=110\\,\\mathrm{kV}\\)。短路试验测得额定电流下的短路损耗 \\(\\Delta P_S=100\\,\\mathrm{kW}\\)，短路电压百分数 \\(U_S\\%=10.5\\)。按课件采用的变压器电抗近似关系，求以自身额定值为基准的 \\(R_{T*}^{(N)}\\)、\\(X_{T*}^{(N)}\\)，再换算到 \\(S_B=100\\,\\mathrm{MVA}\\)、\\(U_B=110\\,\\mathrm{kV}\\) 的系统基准，并求系统基准下的阻抗基值以及实际参数 \\(R_T,X_T\\)。",
      "options": [],
      "answer": "\\(R_{T*}^{(N)}=0.0050\\)，\\(X_{T*}^{(N)}=0.105\\)；系统基准下 \\(R_{T*}^{(B)}=0.0250\\)，\\(X_{T*}^{(B)}=0.525\\)，\\(Z_B=121\\,\\mathrm{\\Omega}\\)；实际参数为 \\(R_T=3.025\\,\\mathrm{\\Omega}\\)，\\(X_T=63.525\\,\\mathrm{\\Omega}\\)。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n短路损耗化为兆瓦：\\(\\Delta P_S=100\\,\\mathrm{kW}=0.100\\,\\mathrm{MW}\\)。按课件关系，等值电阻标幺值等于短路损耗标幺值，等值电抗标幺值近似等于短路电压标幺值：\\[R_{T*}^{(N)}=\\frac{\\Delta P_S}{S_N}=\\frac{0.100}{20}=0.0050,\\qquad X_{T*}^{(N)}\\approx\\frac{U_S\\%}{100}=\\frac{10.5}{100}=0.105.\\] 阻抗标幺值换基公式为 \\[Z_*^{(B)}=Z_*^{(N)}\\frac{S_B}{S_N}\\left(\\frac{U_N}{U_B}\\right)^2.\\] 因而 \\[R_{T*}^{(B)}=0.0050\\times\\frac{100}{20}\\times\\left(\\frac{110}{110}\\right)^2=0.0250,\\] \\[X_{T*}^{(B)}=0.105\\times\\frac{100}{20}\\times\\left(\\frac{110}{110}\\right)^2=0.525.\\] 系统阻抗基值为 \\[Z_B=\\frac{U_B^2}{S_B}=\\frac{110^2}{100}=121\\,\\mathrm{\\Omega}.\\] 所以 \\[R_T=0.0250\\times121=3.025\\,\\mathrm{\\Omega},\\qquad X_T=0.525\\times121=63.525\\,\\mathrm{\\Omega}.\\]",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统建模与标幺制 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS003",
      "origId": "PS-GEN-003"
    },
    {
      "chapterId": "ch1",
      "knowledgePoints": [
        "同步发电机模型",
        "标幺值与基准换算"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第4讲标幺制.pdf",
      "sourcePage": 27,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某同步发电机额定容量 \\(S_{GN}=50\\,\\mathrm{MVA}\\)，额定电压 \\(U_{GN}=10.5\\,\\mathrm{kV}\\)，以自身额定值为基准的暂态电抗 \\(X_{d*}^{\\prime(N)}=0.20\\)。系统统一基准取 \\(S_B=100\\,\\mathrm{MVA}\\)，发电机所在电压级基准电压取 \\(U_B=10.0\\,\\mathrm{kV}\\)。求其暂态电抗有名值及统一基准下的标幺值，并用直接换基公式校验。",
      "options": [],
      "answer": "暂态电抗有名值为 \\(X'_d=0.441\\,\\mathrm{\\Omega}\\)，统一基准下的标幺值为 \\(X_{d*}^{\\prime(B)}=0.441\\)。两种计算路径结果一致；欧姆值与标幺值数值相同只是因为本题的 \\(Z_B=1\\,\\mathrm{\\Omega}\\)，不表示两种量可以混用。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n发电机自身额定阻抗基值为 \\[Z_{GN}=\\frac{U_{GN}^2}{S_{GN}}=\\frac{10.5^2}{50}=2.205\\,\\mathrm{\\Omega}.\\] 因此暂态电抗有名值为 \\[X'_d=X_{d*}^{\\prime(N)}Z_{GN}=0.20\\times2.205=0.441\\,\\mathrm{\\Omega}.\\] 系统阻抗基值为 \\[Z_B=\\frac{U_B^2}{S_B}=\\frac{10.0^2}{100}=1.000\\,\\mathrm{\\Omega},\\] 故 \\[X_{d*}^{\\prime(B)}=\\frac{X'_d}{Z_B}=\\frac{0.441}{1.000}=0.441.\\] 用直接换基公式校验：\\[X_{d*}^{\\prime(B)}=X_{d*}^{\\prime(N)}\\frac{S_B}{S_{GN}}\\left(\\frac{U_{GN}}{U_B}\\right)^2=0.20\\times\\frac{100}{50}\\times\\left(\\frac{10.5}{10.0}\\right)^2=0.441.\\]",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统建模与标幺制 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS004",
      "origId": "PS-GEN-004"
    },
    {
      "chapterId": "ch1",
      "knowledgePoints": [
        "输电线路模型与参数",
        "标幺值与基准换算"
      ],
      "type": "计算分析题",
      "difficulty": 3,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第4讲标幺制.pdf",
      "sourcePage": 27,
      "needsFigure": false,
      "figureNote": "",
      "stem": "一条三相架空线路长度 \\(l=75\\,\\mathrm{km}\\)，单位长度电抗 \\(x_0=0.44\\,\\mathrm{\\Omega\\cdot km^{-1}}\\)，不计电阻。统一基准容量取 \\(S_B=100\\,\\mathrm{MVA}\\)，线路所在电压级的基准电压取 \\(U_B=110\\,\\mathrm{kV}\\)。求线路总电抗有名值、基准阻抗和电抗标幺值；若误将基准电压取为 \\(115\\,\\mathrm{kV}\\)，标幺值将变为多少，相对正确值的偏差为多少？",
      "options": [],
      "answer": "线路总电抗 \\(X_L=33.0\\,\\mathrm{\\Omega}\\)，正确基准阻抗 \\(Z_B=121\\,\\mathrm{\\Omega}\\)，电抗标幺值 \\(X_{L*}=0.272727\\)。误取 \\(115\\,\\mathrm{kV}\\) 时得到 \\(X_{L*}^{(115)}=0.249527\\)，相对偏差约为 \\(-8.50\\%\\)，即结果偏低约 \\(8.50\\%\\)。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n线路总电抗为 \\[X_L=x_0l=0.44\\times75=33.0\\,\\mathrm{\\Omega}.\\] 正确基准下 \\[Z_B=\\frac{U_B^2}{S_B}=\\frac{110^2}{100}=121\\,\\mathrm{\\Omega},\\qquad X_{L*}=\\frac{X_L}{Z_B}=\\frac{33}{121}=0.272727.\\] 若误取 \\(115\\,\\mathrm{kV}\\)，则 \\[Z_B^{(115)}=\\frac{115^2}{100}=132.25\\,\\mathrm{\\Omega},\\qquad X_{L*}^{(115)}=\\frac{33}{132.25}=0.249527.\\] 相对偏差为 \\[\\delta=\\frac{X_{L*}^{(115)}-X_{L*}}{X_{L*}}\\times100\\%=\\left[\\left(\\frac{110}{115}\\right)^2-1\\right]\\times100\\%=-8.4966\\%\\approx-8.50\\%.\\] 同一有名电抗在不同电压基准下具有不同标幺值，计算时必须采用元件所在电压级的基准电压。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统建模与标幺制 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS005",
      "origId": "PS-GEN-005"
    },
    {
      "chapterId": "ch1",
      "knowledgePoints": [
        "变压器与负荷模型"
      ],
      "type": "作图与设计题",
      "difficulty": 2,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第3讲电力变压器.pdf",
      "sourcePage": 5,
      "needsFigure": false,
      "figureNote": "无需外部图片，按题目文字坐标作图。",
      "stem": "不使用外部图片，在答题纸上设计一个归算到一次侧的变压器 \\(\\Gamma\\) 型等值电路。要求保留串联电阻 \\(R_T\\)、串联电抗 \\(jX_T\\) 和励磁导纳 \\(G_T-jB_T\\)，不含理想变压器；标明一次电压、电流 \\(\\dot U_1,\\dot I_1\\) 以及归算后的二次电压、电流 \\(\\dot U'_2,\\dot I'_2\\)。作图后说明为何可由 T 型模型近似为 \\(\\Gamma\\) 型模型。",
      "options": [],
      "answer": "取下导线为 \\(y=0\\)，上导线为 \\(y=2\\)。设一次端子 \\(P_1=(0,2)\\)、\\(P_2=(0,0)\\)，二次端子 \\(S_1=(8,2)\\)、\\(S_2=(8,0)\\)。从 \\(P_1\\) 沿上导线向右，在横坐标 2 到 3 处画 \\(R_T\\)，在横坐标 4 到 5 处画 \\(jX_T\\)，随后连接至 \\(S_1\\)。在节点 \\(A=(1,2)\\) 与 \\(B=(1,0)\\) 之间画励磁支路，标注 \\(Y_T=G_T-jB_T\\)，其中 \\(B_T>0\\)；用导线连接 \\(P_2,B,S_2\\)。一次、二次端口电压均按上正下负标注 \\(\\dot U_1,\\dot U'_2\\)，上导线中的 \\(\\dot I_1,\\dot I'_2\\) 参考方向均向右，励磁电流参考方向由 \\(A\\) 指向 \\(B\\)。近似依据是：励磁电流远小于额定电流；额定负载时一次绕组漏阻抗压降很小，因此可忽略相应差异，将 T 型模型化为上述 \\(\\Gamma\\) 型模型。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n作图时先画公共下导线，再画由左向右的串联主通道 \\(Z_T=R_T+jX_T\\)，最后在一次侧并接励磁支路 \\(Y_T=G_T-jB_T\\)。负虚部表示感性励磁，不能把励磁支路画成短接线；二次侧量必须写成归算值 \\(\\dot U'_2,\\dot I'_2\\)。判断依据是全图只有一条串联漏阻抗支路和一条并联励磁支路，主功率通道由左向右，励磁通道由 \\(A\\) 向 \\(B\\)，且不出现理想变压器，符合本题对 \\(\\Gamma\\) 型等值电路的设计约束。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统建模与标幺制 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS006",
      "origId": "PS-GEN-006"
    },
    {
      "chapterId": "ch2",
      "knowledgePoints": [
        "节点功率与电压方程"
      ],
      "type": "简答题",
      "difficulty": 1,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第7讲复杂潮流（1）.pdf",
      "sourcePage": 26,
      "needsFigure": false,
      "figureNote": "",
      "stem": "简述基于节点导纳矩阵和节点阻抗矩阵的节点电压方程，说明两种矩阵的关系以及 \\(Z_{ii}\\)、\\(Z_{ij}\\) 的含义。进一步说明：在潮流计算中，为什么仅知道节点电压相量还不足以确定该节点的注入功率？",
      "options": [],
      "answer": "节点导纳形式为 \\(Y\\boldsymbol{U}=\\boldsymbol{I}\\)，节点阻抗形式为 \\(\\boldsymbol{U}=Z\\boldsymbol{I}\\)，且 \\(Z=Y^{-1}\\)。\\(Z_{ii}\\) 为节点 \\(i\\) 的自阻抗，\\(Z_{ij}\\) 为节点 \\(i,j\\) 间的互阻抗。节点注入功率还取决于注入电流；对节点 \\(i\\)，有 \\(\\tilde S_i=\\dot U_i\\dot I_i^{*}\\)，其中 \\(\\dot I_i=\\sum_jY_{ij}\\dot U_j\\)。因此，除本节点电压外，还需知道与该节点相连的网络参数及其他节点电压，才能确定注入电流和注入功率。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n由 \\(Y\\boldsymbol{U}=\\boldsymbol{I}\\)，在 \\(Y\\) 可逆时左乘 \\(Y^{-1}\\)，得到 \\(\\boldsymbol{U}=Y^{-1}\\boldsymbol{I}\\)。与 \\(\\boldsymbol{U}=Z\\boldsymbol{I}\\) 对比可得 \\(Z=Y^{-1}\\)。展开阻抗形式，第 \\(i\\) 个方程为 \\[\\dot U_i=\\sum_{j=1}^{n}Z_{ij}\\dot I_j。\\] 对角元素 \\(Z_{ii}\\) 称为自阻抗，非对角元素 \\(Z_{ij}\\) 称为互阻抗。节点功率须由电压和电流共同确定：\\[\\tilde S_i=P_i+\\mathrm{j}Q_i=\\dot U_i\\dot I_i^{*}=\\dot U_i\\left(\\sum_{j=1}^{n}Y_{ij}\\dot U_j\\right)^{*}。\\] 可见，单独一个节点电压相量不能唯一确定该节点的注入功率。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统潮流计算 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS007",
      "origId": "PS-GEN-007"
    },
    {
      "chapterId": "ch2",
      "knowledgePoints": [
        "PQ分解法与迭代收敛",
        "牛顿-拉夫逊法"
      ],
      "type": "简答题",
      "difficulty": 2,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第8讲复杂潮流（2).pdf",
      "sourcePage": 45,
      "needsFigure": false,
      "figureNote": "",
      "stem": "从修正方程的规模与系数矩阵、收敛特性和适用范围三个方面，比较 PQ 分解法与牛顿-拉夫逊法。为什么 PQ 分解法一般不用于 \\(35\\,\\mathrm{kV}\\) 及以下电网？",
      "options": [],
      "answer": "PQ 分解法以一个 \\(n-1\\) 阶有功—相角修正方程和一个 \\(m\\) 阶无功—电压修正方程，代替牛顿-拉夫逊法的 \\(n+m-1\\) 阶联立修正方程。其 \\(B'\\)、\\(B''\\) 为对称常数矩阵，迭代中保持不变；牛顿-拉夫逊法的雅可比矩阵通常随迭代状态更新。PQ 分解法呈线性收敛，达到同等精度时迭代次数通常较多，但每次迭代开销较小，总体计算量通常低于牛顿-拉夫逊法。它一般适用于 \\(110\\,\\mathrm{kV}\\) 及以上电网；\\(35\\,\\mathrm{kV}\\) 及以下线路的 \\(r/x\\) 较大，不利于有功—相角、无功—电压解耦，可能出现迭代不收敛。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n两种方法求解的原始非线性潮流功率方程并未改变，区别在于修正方程的构造。PQ 分解法利用高压电网中有功功率主要受相角影响、无功功率主要受电压幅值影响的特点，将修正方程拆成 \\[\\left[\\frac{\\Delta P}{U}\\right]=-[B']\\,[U\\Delta\\delta],\\qquad \\left[\\frac{\\Delta Q}{U}\\right]=-[B'']\\,[\\Delta U]。\\] 因而降低了单次求解规模，并避免反复形成和分解完整雅可比矩阵。代价是收敛速度降为线性收敛，迭代次数通常增加。低电压等级线路电阻不可忽略时，\\(P,Q\\) 与 \\(\\delta,U\\) 的耦合增强，上述简化假设失效，故收敛可靠性下降。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统潮流计算 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS008",
      "origId": "PS-GEN-008"
    },
    {
      "chapterId": "ch2",
      "knowledgePoints": [
        "简单开式网络潮流"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第5讲简单潮流（1）.pdf",
      "sourcePage": 22,
      "needsFigure": false,
      "figureNote": "",
      "stem": "一条三相输电线路的末端线电压为 \\(U_2=110\\,\\mathrm{kV}\\)，末端送入线路的三相功率为 \\(\\tilde S_2'=40+\\mathrm{j}20\\,\\mathrm{MV\\!A}\\)，线路串联阻抗为 \\(Z=8+\\mathrm{j}24\\,\\Omega\\)。忽略并联支路，采用课件中的三相功率、线电压和每相阻抗计算约定。求：（1）串联阻抗的复功率损耗；（2）首端送入串联支路的复功率；（3）用电压降落纵向分量近似计算首、末端线电压差 \\(U_1-U_2\\)，并判断末端电压相对首端的变化。",
      "options": [],
      "answer": "（1）\\(\\Delta\\tilde S_Z\\approx1.322314+\\mathrm{j}3.966942\\ \\mathrm{MV\\!A}\\)；（2）\\(\\tilde S_1'\\approx41.322314+\\mathrm{j}23.966942\\ \\mathrm{MV\\!A}\\)；（3）\\(U_1-U_2\\approx7.272727\\ \\mathrm{kV}\\)，末端线电压低于首端，近似 \\(U_1\\approx117.272727\\ \\mathrm{kV}\\)。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n按末端电压、末端功率计算串联阻抗损耗：\n\\[\\Delta\\tilde S_Z=\\frac{P_2'^2+Q_2'^2}{U_2^2}(R+\\mathrm{j}X).\\]\n本题\n\\[P_2'^2+Q_2'^2=40^2+20^2=2000,\\qquad U_2^2=110^2=12100.\\]\n因此\n\\[\\Delta\\tilde S_Z=\\frac{2000}{12100}(8+\\mathrm{j}24)\n\\approx1.322314+\\mathrm{j}3.966942\\ \\mathrm{MV\\!A}.\\]\n首端送入串联支路的复功率为\n\\[\\tilde S_1'=\\tilde S_2'+\\Delta\\tilde S_Z\n\\approx41.322314+\\mathrm{j}23.966942\\ \\mathrm{MV\\!A}.\\]\n纵向电压降落近似为\n\\[U_1-U_2\\approx\\frac{P_2R+Q_2X}{U_2}\n=\\frac{40\\times8+20\\times24}{110}\n\\approx7.272727\\ \\mathrm{kV}.\\]\n所以 \\(U_1\\approx117.272727\\ \\mathrm{kV}\\)，末端电压低于首端。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统潮流计算 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS009",
      "origId": "PS-GEN-009"
    },
    {
      "chapterId": "ch2",
      "knowledgePoints": [
        "闭式网络与循环功率"
      ],
      "type": "计算分析题",
      "difficulty": 3,
      "calcLoad": "heavy",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第6讲简单潮流（2）.pdf",
      "sourcePage": 20,
      "needsFigure": false,
      "figureNote": "",
      "stem": "一个均质两端供电网络中，电源 A、B 之间依次串联三条支路，其阻抗分别为 \\(Z_{12}=2+\\mathrm{j}6\\,\\Omega\\)、\\(Z_{23}=3+\\mathrm{j}9\\,\\Omega\\)、\\(Z_{34}=5+\\mathrm{j}15\\,\\Omega\\)。节点2接负荷 \\(\\tilde S_2=20+\\mathrm{j}10\\,\\mathrm{MV\\!A}\\)，节点3接负荷 \\(\\tilde S_3=30+\\mathrm{j}15\\,\\mathrm{MV\\!A}\\)。设负荷功率采用电源向负荷供电为正，均质网络可用阻抗实部代替共轭阻抗进行功率分配，且计算中可取标称电压 \\(U_N=110\\,\\mathrm{kV}\\)。（1）当 \\(\\dot U_A=\\dot U_B\\) 时，求 A 端送出的自然功率；（2）当 A 端电压超前且高于 B 端，使 \\(U_N(\\dot U_A-\\dot U_B)/Z_\\Sigma^{*}\\) 形成的附加项为 \\(2+\\mathrm{j}1\\,\\mathrm{MV\\!A}\\) 时，求 A 端总送出功率，并指出该附加项的名称及其与负荷分布的关系。",
      "options": [],
      "answer": "总阻抗 \\(Z_\\Sigma=10+\\mathrm{j}30\\,\\Omega\\)。均质条件下，A 端对节点2、3负荷的自然供电份额分别为 \\(80\\%\\) 和 \\(50\\%\\)，故 \\(\\tilde S_{A,\\mathrm{nat}}=31+\\mathrm{j}15.5\\,\\mathrm{MV\\!A}\\)。加入附加项后，\\(\\tilde S_A=33+\\mathrm{j}16.5\\,\\mathrm{MV\\!A}\\)。附加项为循环功率，它由两电源电压差和网络参数决定，与负荷分布无关；当两电源电压相等时循环功率为零。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n整条线路阻抗为 \\[Z_\\Sigma=Z_{12}+Z_{23}+Z_{34}=10+\\mathrm{j}30\\,\\Omega。\\] 对节点2，从该负荷点到 B 端的阻抗为 \\[Z_{2B}=Z_{23}+Z_{34}=8+\\mathrm{j}24\\,\\Omega，\\] 到 A 端的阻抗为 \\(Z_{2A}=Z_{12}=2+\\mathrm{j}6\\,\\Omega\\)。各支路阻抗角相同，因此 \\[\\frac{Z_{2B}^{*}}{Z_\\Sigma^{*}}=\\frac{8-\\mathrm{j}24}{10-\\mathrm{j}30}=0.8。\\] 对节点3，\\[\\frac{Z_{3B}^{*}}{Z_\\Sigma^{*}}=\\frac{Z_{34}^{*}}{Z_\\Sigma^{*}}=\\frac{5-\\mathrm{j}15}{10-\\mathrm{j}30}=0.5。\\] A 端自然功率为 \\[\\tilde S_{A,\\mathrm{nat}}=0.8(20+\\mathrm{j}10)+0.5(30+\\mathrm{j}15)=31+\\mathrm{j}15.5\\,\\mathrm{MV\\!A}。\\] 按题给附加项，A 端总功率为 \\[\\tilde S_A=\\tilde S_{A,\\mathrm{nat}}+(2+\\mathrm{j}1)=33+\\mathrm{j}16.5\\,\\mathrm{MV\\!A}。\\] 自然功率由负荷分布和线路阻抗决定；循环功率由电源电压差和网络参数决定，不随上述负荷分布改变。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统潮流计算 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS010",
      "origId": "PS-GEN-010"
    },
    {
      "chapterId": "ch2",
      "knowledgePoints": [
        "牛顿-拉夫逊法"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第8讲复杂潮流（2).pdf",
      "sourcePage": 7,
      "needsFigure": false,
      "figureNote": "",
      "stem": "用牛顿-拉夫逊法求非线性方程 \\(f(x)=x^2-2=0\\) 的正根。取初值 \\(x^{(0)}=1.5\\)，迭代公式为 \\[x^{(k+1)}=x^{(k)}-\\frac{f(x^{(k)})}{f'(x^{(k)})}。\\] 计算前两次迭代的 \\(x^{(1)}\\)、\\(x^{(2)}\\)，以及第二次迭代后的 \\(f(x^{(2)})\\)。若要求 \\(\\left|f(x^{(k)})\\right|<10^{-4}\\)，判断第二次迭代后是否满足收敛条件。",
      "options": [],
      "answer": "\\(x^{(1)}=17/12\\approx1.4166667\\)，\\(x^{(2)}=577/408\\approx1.4142157\\)，\\(f(x^{(2)})=1/166464\\approx6.0073\\times10^{-6}\\)。因为该值小于 \\(10^{-4}\\)，所以第二次迭代后满足题设收敛条件。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n由 \\(f'(x)=2x\\)，迭代式可化为 \\[x^{(k+1)}=x^{(k)}-\\frac{(x^{(k)})^2-2}{2x^{(k)}}=\\frac{x^{(k)}}{2}+\\frac{1}{x^{(k)}}。\\] 第一次迭代：\\[x^{(1)}=1.5-\\frac{1.5^2-2}{2\\times1.5}=1.5-\\frac{0.25}{3}=\\frac{17}{12}\\approx1.4166667。\\] 第二次迭代：\\[x^{(2)}=\\frac{17}{24}+\\frac{12}{17}=\\frac{577}{408}\\approx1.4142157。\\] 计算残差：\\[f(x^{(2)})=\\left(\\frac{577}{408}\\right)^2-2=\\frac{332929-332928}{166464}=\\frac{1}{166464}\\approx6.0073\\times10^{-6}。\\] 因 \\(6.0073\\times10^{-6}<10^{-4}\\)，故满足收敛判据。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统潮流计算 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS011",
      "origId": "PS-GEN-011"
    },
    {
      "chapterId": "ch2",
      "knowledgePoints": [
        "牛顿-拉夫逊法",
        "PQ分解法与迭代收敛"
      ],
      "type": "作图与设计题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第8讲复杂潮流（2).pdf",
      "sourcePage": 6,
      "needsFigure": false,
      "figureNote": "答题时自行绘制牛顿-拉夫逊法切线迭代示意图，无需调用外部图片。",
      "stem": "为帮助同学理解牛顿-拉夫逊法，请针对 \\(f(x)=x^2-2\\)、初值 \\(x^{(0)}=1.5\\)，设计一幅切线迭代示意图。要求：（1）写明横、纵坐标含义，画出 \\(y=f(x)\\) 在 \\(1\\leq x\\leq1.6\\) 区间的曲线；（2）标出真根 \\(x^{*}=\\sqrt2\\)、点 \\(A_0(1.5,f(1.5))\\) 及该点切线与横轴的交点 \\(x^{(1)}\\)；（3）写出该切线方程，并说明如何由 \\(x^{(1)}\\) 继续构造下一次迭代；（4）描述本例中迭代点横坐标的变化趋势和停止迭代的判断依据。",
      "options": [],
      "answer": "横轴为 \\(x\\)，纵轴为 \\(y=f(x)\\)。曲线过 \\((1,-1)\\)、\\((\\sqrt2,0)\\)、\\((1.5,0.25)\\)、\\((1.6,0.56)\\)。在 \\(A_0(1.5,0.25)\\) 处的切线为 \\(y=3x-4.25\\)，其横轴交点为 \\(x^{(1)}=17/12\\approx1.4166667\\)。再取 \\(A_1=(x^{(1)},f(x^{(1)}))\\)，作曲线在该点的切线，切线与横轴交点即 \\(x^{(2)}\\)。本例正根迭代中 \\(x^{(k)}\\) 逐步减小并趋近 \\(\\sqrt2\\)，函数残差逐步趋近于零；当 \\(|f(x^{(k)})|\\) 小于给定容许误差，或满足题设综合收敛判据时停止。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n绘图时以横轴表示自变量 \\(x\\)，纵轴表示函数值 \\(f(x)\\)，先描出 \\((1,-1)\\)、\\((\\sqrt2,0)\\)、\\((1.5,0.25)\\)、\\((1.6,0.56)\\)，再连接成开口向上的抛物线段。由 \\(f'(x)=2x\\)，在 \\(x^{(0)}=1.5\\) 处的切线斜率为 \\(3\\)，故切线方程为 \\[y-f(1.5)=f'(1.5)(x-1.5),\\qquad y-0.25=3(x-1.5),\\] 即 \\[y=3x-4.25。\\] 令 \\(y=0\\)，得 \\[x^{(1)}=\\frac{4.25}{3}=\\frac{17}{12}\\approx1.4166667。\\] 接着在 \\(A_1=(17/12,1/144)\\) 处作切线，斜率为 \\(17/6\\)，切线与横轴交点为 \\[x^{(2)}=x^{(1)}-\\frac{f(x^{(1)})}{f'(x^{(1)})}=\\frac{577}{408}\\approx1.4142157。\\] 图上应表现 \\(1.5>x^{(1)}>x^{(2)}>\\sqrt2\\) 且逐步逼近真根的趋势。判断依据是切线横截距不断靠近 \\(x^{*}\\)，同时 \\(|f(x^{(k)})|\\) 不断减小；残差小于容许误差即可停止。该图表达的是牛顿-拉夫逊法的逐次线性化思想，不代表 PQ 分解法仍逐次形成同样的切线或完整雅可比矩阵。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统潮流计算 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS012",
      "origId": "PS-GEN-012"
    },
    {
      "chapterId": "ch3",
      "knowledgePoints": [
        "有功平衡与频率特性",
        "一次二次调频"
      ],
      "type": "简答题",
      "difficulty": 1,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第9讲有功与频率(1).pdf",
      "sourcePage": 41,
      "needsFigure": false,
      "figureNote": "",
      "stem": "简述电力系统频率与有功功率平衡的关系，并比较一次调频与二次调频的参与方式、调节结果及实现无差调节的前提。",
      "options": [],
      "answer": "系统频率由发电机转速决定，互联系统的频率统一，频率水平由有功功率平衡决定，充足的有功备用容量是保障频率质量的首要条件。一次调频由具有调速器且仍有可调容量的机组自动参与，按功频静态特性改变有功输出，属于有差调节。二次调频通常由主调频厂承担，通过同步器使机组功频静态特性平行移动，改变发电机输出定值，可进一步减小频率偏移并实现无差调节，但前提是系统具有充足的备用容量。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n负荷变化首先破坏原有功平衡并引起频率偏移。一次调频依靠调速器自动响应，只能建立新的有差平衡；二次调频是在此基础上平移机组频率特性，进一步承担功率缺额。若备用容量不足，即使进行二次调频，也不能保证频率恢复至额定值。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "有功、频率与无功、电压调整 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS013",
      "origId": "PS-GEN-013"
    },
    {
      "chapterId": "ch3",
      "knowledgePoints": [
        "调压方式与无功补偿"
      ],
      "type": "简答题",
      "difficulty": 1,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第10讲无功与电压.pdf",
      "sourcePage": 24,
      "needsFigure": false,
      "figureNote": "",
      "stem": "以额定电压 \\(U_{\\mathrm N}\\) 为基准，说明中枢点逆调压、顺调压和常调压对大、小负荷时电压的要求，并指出各自的主要适用特点。",
      "options": [],
      "answer": "逆调压要求大负荷时升高电压至 \\(1.05U_{\\mathrm N}\\)，小负荷时降低电压至 \\(U_{\\mathrm N}\\)，适用于供电线路较长、负荷变动较大的枢纽变电站，但要求高、实现难。顺调压允许大负荷时电压较低但应满足 \\(U_{\\max}\\geq1.025U_{\\mathrm N}\\)，小负荷时电压较高但应满足 \\(U_{\\min}\\leq1.075U_{\\mathrm N}\\)，适用于供电距离近、负荷变动不大的枢纽变电站，最容易实现。常调压要求各种负荷下中枢点电压大体保持在 \\(1.02\\sim1.05U_{\\mathrm N}\\)，适用于线路长度和负荷变动情况介于前两者之间的情况。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n三种方式的实质都是对中枢点电压提出原则性要求。判断时应抓住两条主线：逆调压是大负荷升压、小负荷降压；顺调压允许电压随负荷增大而降低；常调压则强调不同负荷下电压近似恒定。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "有功、频率与无功、电压调整 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS014",
      "origId": "PS-GEN-014"
    },
    {
      "chapterId": "ch3",
      "knowledgePoints": [
        "有功平衡与频率特性",
        "一次二次调频"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第9讲有功与频率(1).pdf",
      "sourcePage": 39,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某互联电力系统额定频率为 \\(50\\ \\mathrm{Hz}\\)，全部可调机组等值单位调节功率为 \\(K_{\\mathrm G}=1200\\ \\mathrm{MW}\\cdot\\mathrm{Hz}^{-1}\\)，负荷频率调节效应系数为 \\(K_{\\mathrm L}=60\\ \\mathrm{MW}\\cdot\\mathrm{Hz}^{-1}\\)。系统突然增加一个与频率无关的负荷 \\(\\Delta P_{\\mathrm L}=126\\ \\mathrm{MW}\\)，各机组均有充足可调容量。定义频率偏差 \\(\\Delta f=f-50\\)，发电机一次调频增量满足 \\(\\Delta P_{\\mathrm G}=-K_{\\mathrm G}\\Delta f\\)，负荷的频率自然变化量为 \\(K_{\\mathrm L}\\Delta f\\)。求：（1）仅进行一次调频后的频率、发电机有功总增量及负荷因频率下降而减少的用电量；（2）若随后二次调频使频率恢复至 \\(50\\ \\mathrm{Hz}\\)，在最终状态下，相对于扰动前，一次调频和二次调频分别承担多少新增功率？",
      "options": [],
      "answer": "（1）一次调频后 \\(\\Delta f=-0.10\\ \\mathrm{Hz}\\)，即 \\(f=49.90\\ \\mathrm{Hz}\\)；发电机有功总增量为 \\(120\\ \\mathrm{MW}\\)，负荷因频率下降而减少 \\(6\\ \\mathrm{MW}\\)。（2）频率恢复至 \\(50\\ \\mathrm{Hz}\\) 后，相对于扰动前，一次调频承担的净增功率为 \\(0\\ \\mathrm{MW}\\)，二次调频承担全部 \\(126\\ \\mathrm{MW}\\) 新增负荷。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n（1）一次调频后的功率平衡为\n\\[\n-K_{\\mathrm G}\\Delta f=\\Delta P_{\\mathrm L}+K_{\\mathrm L}\\Delta f\n\\]\n因此\n\\[\n\\Delta f=-\\frac{\\Delta P_{\\mathrm L}}{K_{\\mathrm G}+K_{\\mathrm L}}\n=-\\frac{126}{1200+60}=-0.10\\ \\mathrm{Hz}\n\\]\n所以 \\(f=50-0.10=49.90\\ \\mathrm{Hz}\\)。发电机增量为\n\\[\n\\Delta P_{\\mathrm G}=-1200\\times(-0.10)=120\\ \\mathrm{MW}\n\\]\n负荷因频率下降产生的变化量为\n\\[\nK_{\\mathrm L}\\Delta f=60\\times(-0.10)=-6\\ \\mathrm{MW}\n\\]\n即负荷自然减少 \\(6\\ \\mathrm{MW}\\)，最终负荷增量为 \\(126-6=120\\ \\mathrm{MW}\\)，与发电机增量平衡。\n（2）二次调频不改变 \\(K_{\\mathrm G}\\) 和 \\(K_{\\mathrm L}\\)，而是平移机组功频静态特性。恢复至 \\(50\\ \\mathrm{Hz}\\) 后，\\(\\Delta f=0\\)，故一次调频引起的机组净增量为 \\(-K_{\\mathrm G}\\Delta f=0\\)，负荷频率自然变化量也为 \\(0\\)。新增的 \\(126\\ \\mathrm{MW}\\) 负荷全部由二次调频增加的发电出力承担。这也说明一次调频必有差，而二次调频在备用充足时可实现无差调节。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "有功、频率与无功、电压调整 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS015",
      "origId": "PS-GEN-015"
    },
    {
      "chapterId": "ch3",
      "knowledgePoints": [
        "无功平衡与电压特性",
        "调压方式与无功补偿"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第10讲无功与电压.pdf",
      "sourcePage": 33,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某降压变电站采用“最小负荷时不投入电容器并选择分接头，最大负荷时全部电容器投入”的调压策略。为突出补偿作用，忽略变压器变比误差及其他调压设备。已知高压侧电压在两种负荷下均为 \\(110\\ \\mathrm{kV}\\)，折算到高压侧的线路与变压器总电抗为 \\(X=20\\ \\Omega\\)，三相总无功功率用 \\(Q\\) 表示时，电抗引起的电压损耗近似为 \\(\\Delta U=\\dfrac{QX}{U_{\\mathrm H}}\\)。最小负荷时 \\(Q_{\\min}=6\\ \\mathrm{Mvar}\\)，要求补偿前低压母线电压不低于 \\(10.40\\ \\mathrm{kV}\\)；最大负荷时 \\(Q_{\\max}=30\\ \\mathrm{Mvar}\\)，要求投入容量为 \\(Q_{\\mathrm C}\\) 的电容器后低压母线电压达到 \\(11.20\\ \\mathrm{kV}\\)。按固定变比 \\(k=9.50\\) 选择变压器，其中电压均以 \\(\\mathrm{kV}\\) 计，近似取 \\(U_{\\mathrm H}\\approx110\\ \\mathrm{kV}\\)。求所需补偿容量 \\(Q_{\\mathrm C}\\)，并验算最小负荷时的电压要求。",
      "options": [],
      "answer": "所需电容器补偿容量为 \\(Q_{\\mathrm C}=10.20\\ \\mathrm{Mvar}\\)。最大负荷补偿后的低压母线电压为 \\(11.20\\,\\mathrm{kV}\\)，最小负荷不补偿时约为 \\(11.46\\,\\mathrm{kV}\\)，满足不低于 \\(10.40\\,\\mathrm{kV}\\) 的要求。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n低压母线电压近似为\n\\[\nU_{\\mathrm L}=\\frac{U_{\\mathrm H}-\\Delta U}{k}\n=\\frac{110-\\dfrac{QX}{110}}{9.50}.\n\\]\n最大负荷投入电容器后，网络所需输送的无功为 \\(Q_{\\max}-Q_{\\mathrm C}=30-Q_{\\mathrm C}\\)。由调压目标\n\\[\n\\frac{110-\\dfrac{(30-Q_{\\mathrm C})\\times20}{110}}{9.50}=11.20,\n\\]\n得一次侧目标电压\n\\[\n9.50\\times11.20=106.40\\ \\mathrm{kV}.\n\\]\n因此允许的电抗压降为 \\(110-106.40=3.60\\ \\mathrm{kV}\\)，即\n\\[\n\\frac{(30-Q_{\\mathrm C})\\times20}{110}=3.60.\n\\]\n解得 \\(30-Q_{\\mathrm C}=19.80\\ \\mathrm{Mvar}\\)，所以\n\\[\nQ_{\\mathrm C}=30-19.80=10.20\\ \\mathrm{Mvar}.\n\\]\n最大负荷时补偿容量为正，且满足目标。最小负荷不投入电容器时\n\\[\nU_{\\mathrm L}=\\frac{110-\\dfrac{6\\times20}{110}}{9.50}\n\\approx11.46\\ \\mathrm{kV}>10.40\\ \\mathrm{kV},\n\\]\n故最小负荷要求也满足。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "有功、频率与无功、电压调整 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS016",
      "origId": "PS-GEN-016"
    },
    {
      "chapterId": "ch3",
      "knowledgePoints": [
        "调压方式与无功补偿"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第10讲无功与电压.pdf",
      "sourcePage": 29,
      "needsFigure": false,
      "figureNote": "",
      "stem": "一台双绕组有载调压变压器高压绕组设有主接头及 \\(\\pm2\\times2.5\\%\\) 共5个分接头，主接头对应 \\(110\\ \\mathrm{kV}\\)，各接头高压侧额定电压按 \\(110(1+n\\times2.5\\%)\\ \\mathrm{kV}\\) 计算，其中 \\(n=-2,-1,0,1,2\\)。低压绕组额定电压为 \\(11\\ \\mathrm{kV}\\)。运行中高压侧实际电压保持 \\(110\\ \\mathrm{kV}\\)，忽略负荷引起的内部电压变化，低压侧开路电压按 \\(U_{\\mathrm L}=110\\div k\\) 计算，其中 \\(k=U_{\\mathrm{tap}}/11\\)。求各分接头对应的低压侧开路电压；若要求低压侧开路电压不低于 \\(10.50\\ \\mathrm{kV}\\)，在保持高压侧实际电压不变的条件下，应选择哪个分接头？",
      "options": [],
      "answer": "当 \\(n=-2,-1,0,1,2\\) 时，低压侧开路电压分别约为 \\(11.58\\ \\mathrm{kV}\\)、 \\(11.28\\ \\mathrm{kV}\\)、 \\(11.00\\ \\mathrm{kV}\\)、 \\(10.73\\ \\mathrm{kV}\\)、 \\(10.48\\ \\mathrm{kV}\\)。要使电压不低于 \\(10.50\\ \\mathrm{kV}\\) 且避免不必要地升高电压，应选择 \\(n=1\\)，即 \\(110(1+2.5\\%)=112.75\\ \\mathrm{kV}\\) 分接头，此时低压侧开路电压约为 \\(10.73\\ \\mathrm{kV}\\)。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n各接头的变比为 \\(k=110(1+0.025n)/11=10(1+0.025n)\\)，故\n\\[\nU_{\\mathrm L}=\\frac{110}{10(1+0.025n)}\n=\\frac{11}{1+0.025n}\\ \\mathrm{kV}\n\\]\n依次代入 \\(n=-2,-1,0,1,2\\)：\n\\[\nU_{-2}=\\frac{11}{0.95}=11.58\\ \\mathrm{kV}\n\\]\n\\[\nU_{-1}=\\frac{11}{0.975}=11.28\\ \\mathrm{kV}\n\\]\n\\[\nU_0=11.00\\ \\mathrm{kV},\\qquad\nU_1=\\frac{11}{1.025}=10.73\\ \\mathrm{kV}\n\\]\n\\[\nU_2=\\frac{11}{1.05}=10.48\\ \\mathrm{kV}\n\\]\n\\(n=2\\) 不满足要求，\\(n=1\\) 已满足要求；虽然 \\(n=0,-1,-2\\) 也能使电压不低于 \\(10.50\\ \\mathrm{kV}\\)，但按满足电压下限且尽量不使低压侧过高的原则，应选 \\(n=1\\)。有载调压变压器可在线不停电切换分接头。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "有功、频率与无功、电压调整 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS017",
      "origId": "PS-GEN-017"
    },
    {
      "chapterId": "ch3",
      "knowledgePoints": [
        "有功平衡与频率特性",
        "一次二次调频"
      ],
      "type": "作图与设计题",
      "difficulty": 3,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第9讲有功与频率(1).pdf",
      "sourcePage": 36,
      "needsFigure": false,
      "figureNote": "按要求绘制功频静态特性示意图，不依赖未提供的图片。",
      "stem": "某系统的等值发电机功频静态特性为 \\(P_{\\mathrm G}=P_{\\mathrm G0}-K_{\\mathrm G}(f-f_0)\\)，负荷静态特性为 \\(P_{\\mathrm L}=P_{\\mathrm L0}+K_{\\mathrm L}(f-f_0)\\)，其中 \\(K_{\\mathrm G}>0\\)、 \\(K_{\\mathrm L}>0\\)。请以频率 \\(f\\) 为横轴、有功功率 \\(P\\) 为纵轴，作图分析以下过程：（1）在 \\(f_0\\) 处初始发电与负荷均为 \\(P_0\\)，标出初始平衡点 \\(O(f_0,P_0)\\)；（2）负荷曲线向上平移 \\(\\Delta P_{\\mathrm L}>0\\)，仅进行一次调频，写出新平衡点 \\(O'\\) 的坐标并说明频率与发电机出力如何变化；（3）在一次调频基础上，通过二次调频使发电机曲线向上平移适当距离，使频率恢复 \\(f_0\\)，标出新平衡点 \\(O''\\) 并求平移量。",
      "options": [],
      "answer": "一次调频平衡点为\n\\[\nO'\\left(f_0-\\frac{\\Delta P_{\\mathrm L}}{K_{\\mathrm G}+K_{\\mathrm L}},\\ P_0+\\frac{K_{\\mathrm G}\\Delta P_{\\mathrm L}}{K_{\\mathrm G}+K_{\\mathrm L}}\\right)\n\\]\n频率下降，发电机出力增加。二次调频使发电机曲线向上平移 \\(\\Delta P_{\\mathrm L}\\) 后，新平衡点为 \\(O''(f_0,P_0+\\Delta P_{\\mathrm L})\\)，频率恢复额定值，新增负荷全部由二次调频增量承担。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n作图时，初始发电机曲线 \\(P_{\\mathrm G}\\) 为向右下方倾斜的直线，负荷曲线 \\(P_{\\mathrm L}\\) 为向右上方倾斜的直线，两线交于 \\(O(f_0,P_0)\\)。\n（1）负荷增加后，新负荷特性为\n\\[\nP'_{\\mathrm L}=P_{\\mathrm L0}+\\Delta P_{\\mathrm L}+K_{\\mathrm L}(f-f_0)\n\\]\n即原负荷曲线向上平移 \\(\\Delta P_{\\mathrm L}\\)。一次调频不改变发电机曲线，令 \\(P_{\\mathrm G}=P'_{\\mathrm L}\\)，利用初始条件 \\(P_{\\mathrm G0}-P_{\\mathrm L0}=P_0\\) 在 \\(f=f_0\\) 处相等，可得\n\\[\n-(K_{\\mathrm G}+K_{\\mathrm L})(f'-f_0)=\\Delta P_{\\mathrm L}\n\\]\n所以\n\\[\nf'=f_0-\\frac{\\Delta P_{\\mathrm L}}{K_{\\mathrm G}+K_{\\mathrm L}}<f_0\n\\]\n对应功率为\n\\[\nP'=P_0-K_{\\mathrm G}(f'-f_0)\n=P_0+\\frac{K_{\\mathrm G}\\Delta P_{\\mathrm L}}{K_{\\mathrm G}+K_{\\mathrm L}}>P_0\n\\]\n在图上，\\(O'\\) 位于 \\(O\\) 的左上方，体现一次调频的有差特性。\n（2）二次调频将发电机曲线平行上移 \\(S\\)，新特性为\n\\[\nP''_{\\mathrm G}=P_{\\mathrm G0}+S-K_{\\mathrm G}(f-f_0)\n\\]\n要求恢复 \\(f=f_0\\)，并满足 \\(P''_{\\mathrm G}=P'_{\\mathrm L}\\)。在 \\(f_0\\) 处，\\(P'_{\\mathrm L}=P_0+\\Delta P_{\\mathrm L}\\)，而 \\(P''_{\\mathrm G}=P_0+S\\)，故\n\\[\nS=\\Delta P_{\\mathrm L}\n\\]\n因此 \\(O''(f_0,P_0+\\Delta P_{\\mathrm L})\\) 位于 \\(O\\) 的正上方。二次调频只平移曲线，不改变其斜率，即不改变系统单位调节功率；其无差调节仍以备用容量充足为前提。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "有功、频率与无功、电压调整 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS018",
      "origId": "PS-GEN-018"
    },
    {
      "chapterId": "ch4",
      "knowledgePoints": [
        "无穷大电网三相短路",
        "短路电流周期与非周期分量"
      ],
      "type": "简答题",
      "difficulty": 1,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第11讲暂态概述.pdf",
      "sourcePage": 22,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某无穷大电网可视为恒定电势源，其出口发生三相短路。简述短路全电流中周期分量和非周期分量的主要特征，并说明过渡过程结束后短路电流由哪一部分构成。",
      "options": [],
      "answer": "短路全电流的瞬时值等于周期分量与非周期分量之和。周期分量幅值保持不变，各相幅值相等、相位互差 \\(120^\\circ\\)；非周期分量是按指数规律衰减的直流电流，各相非周期分量的初始值一般不同，取决于短路发生时刻等因素。过渡过程结束后，非周期分量衰减至零，稳态短路电流就是周期分量。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n无穷大电网采用恒定电势源模型，因此由电势和稳态阻抗决定的周期分量幅值不衰减。三相短路具有对称性，所以各相周期分量仅存在 \\(120^\\circ\\) 的相位差。非周期分量用于满足短路瞬间电感电流不能突变的初始条件，其大小与短路发生时的相位条件有关，随后按回路时间常数指数衰减。暂态结束后只剩周期分量。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "对称短路与同步发电机暂态 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS019",
      "origId": "PS-GEN-019"
    },
    {
      "chapterId": "ch4",
      "knowledgePoints": [
        "短路电流实用计算"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第11讲暂态概述.pdf",
      "sourcePage": 25,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某 \\(50\\,\\mathrm{Hz}\\) 系统发生三相短路，短路电流周期分量有效值为 \\(I_p=10\\,\\mathrm{kA}\\)，非周期分量衰减时间常数为 \\(T_a=0.05\\,\\mathrm{s}\\)。按最不利条件估算短路冲击电流，采用 \\(k_{\\mathrm{im}}=1+e^{-\\frac{0.01\\,\\mathrm{s}}{T_a}}\\) 和 \\(i_{\\mathrm{im}}=\\sqrt{2}k_{\\mathrm{im}}I_p\\)。计算冲击系数及冲击电流，并说明该结果主要用于哪项校验。",
      "options": [],
      "answer": "冲击系数 \\(k_{\\mathrm{im}}\\approx1.8187\\)，短路冲击电流 \\(i_{\\mathrm{im}}\\approx25.72\\,\\mathrm{kA}\\)。该结果主要用于校验电气设备和载流导体的电动力稳定度。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n先计算冲击系数：\\[k_{\\mathrm{im}}=1+e^{-\\frac{0.01}{0.05}}=1+e^{-0.2}\\approx1.8187308。\\]再代入冲击电流公式：\\[i_{\\mathrm{im}}=\\sqrt{2}\\times1.8187308\\times10\\,\\mathrm{kA}\\approx25.7207\\,\\mathrm{kA}。\\]因此取 \\(i_{\\mathrm{im}}\\approx25.72\\,\\mathrm{kA}\\)。冲击电流是短路电流最大可能的瞬时值，对应最严重的电动力作用，故用于电动力稳定度校验。 本式默认忽略短路前负荷电流，并取工频 \\(50\\,\\mathrm{Hz}\\)，故 \\(0.01\\,\\mathrm{s}\\) 为半个周期。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "对称短路与同步发电机暂态 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS020",
      "origId": "PS-GEN-020"
    },
    {
      "chapterId": "ch4",
      "knowledgePoints": [
        "同步发电机基本方程"
      ],
      "type": "简答题",
      "difficulty": 1,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第13讲同步发电机基本方程（2）.pdf",
      "sourcePage": 12,
      "needsFigure": false,
      "figureNote": "",
      "stem": "从数学本质说明派克变换的含义。它是否只能用于对称的三相电流？派克变换为同步发电机基本方程的建立带来了什么关键便利？",
      "options": [],
      "answer": "派克变换本质上是从 \\(abc\\) 坐标系到 \\(dq0\\) 坐标系的坐标变换，是同一变量在不同坐标系中的表达。它不限于电流，也可用于电压、磁链、磁势等物理量；被变换量可以对称，也可以不对称。其关键便利是根本解决同步电机模型中电感参数随转子位置时变的问题。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n派克变换并不改变变量本身，只改变描述变量所采用的坐标系，因此不要求被变换量具有特定物理意义，也不要求三相量对称。将定子各量变换到随转子取向的 \\(dq0\\) 坐标系后，原本随转子位置变化的电感关系得到简化，从而便于建立和求解同步发电机基本方程。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "对称短路与同步发电机暂态 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS021",
      "origId": "PS-GEN-021"
    },
    {
      "chapterId": "ch4",
      "knowledgePoints": [
        "突然三相短路暂态"
      ],
      "type": "计算分析题",
      "difficulty": 3,
      "calcLoad": "heavy",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第14讲同步发电机突然短路.pdf",
      "sourcePage": 37,
      "needsFigure": false,
      "figureNote": "",
      "stem": "为观察同步发电机机端突然三相短路后周期分量有效值的衰减，采用简化包络模型 \\[I_p(t)=\\left[2+6e^{-\\frac{t}{0.8\\,\\mathrm{s}}}+4e^{-\\frac{t}{0.05\\,\\mathrm{s}}}\\right]\\mathrm{kA},\\qquad t\\geq0。\\]其中第二项为暂态附加分量，第三项为次暂态附加分量。计算 \\(t=0、0.05、1\\,\\mathrm{s}\\) 时及稳态的 \\(I_p\\)，并判断 \\(t=1\\,\\mathrm{s}\\) 时主要处于哪个阶段、由哪种绕组主导。",
      "options": [],
      "answer": "计算结果为 \\(I_p(0)=12.00\\,\\mathrm{kA}\\)，\\(I_p(0.05\\,\\mathrm{s})\\approx9.108\\,\\mathrm{kA}\\)，\\(I_p(1\\,\\mathrm{s})\\approx3.719\\,\\mathrm{kA}\\)，稳态值 \\(I_p(\\infty)=2.00\\,\\mathrm{kA}\\)。在 \\(t=1\\,\\mathrm{s}\\) 时，次暂态附加分量已可忽略，而暂态附加分量仍明显存在，因此主要处于由励磁绕组主导的暂态过程。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n短路初始时刻两个指数项均为 \\(1\\)：\\[I_p(0)=(2+6+4)\\,\\mathrm{kA}=12.00\\,\\mathrm{kA}。\\]当 \\(t=0.05\\,\\mathrm{s}\\) 时：\\[I_p(0.05\\,\\mathrm{s})=\\left(2+6e^{-0.0625}+4e^{-1}\\right)\\mathrm{kA}\\approx(2+5.636478+1.471518)\\,\\mathrm{kA}=9.107996\\,\\mathrm{kA}。\\]当 \\(t=1\\,\\mathrm{s}\\) 时：\\[I_p(1\\,\\mathrm{s})=\\left(2+6e^{-1.25}+4e^{-20}\\right)\\mathrm{kA}\\approx(2+1.719029+0.000000008)\\,\\mathrm{kA}=3.719029\\,\\mathrm{kA}。\\]此时次暂态项 \\(4e^{-20}\\,\\mathrm{kA}\\approx8.24\\times10^{-9}\\,\\mathrm{kA}\\)，已经可忽略，而暂态项仍约为 \\(1.719\\,\\mathrm{kA}\\)，故处于励磁绕组主导的暂态过程。稳态时两个指数项均趋于零，所以 \\(I_p(\\infty)=2.00\\,\\mathrm{kA}\\)。完整过程依次经历次暂态、暂态和短路稳态；最初的次暂态阶段由阻尼绕组和励磁绕组共同主导。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "对称短路与同步发电机暂态 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS022",
      "origId": "PS-GEN-022"
    },
    {
      "chapterId": "ch4",
      "knowledgePoints": [
        "短路电流周期与非周期分量"
      ],
      "type": "作图与设计题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第11讲暂态概述.pdf",
      "sourcePage": 25,
      "needsFigure": false,
      "figureNote": "题目不依赖外部图片；作图所需坐标、函数和关键点均已由文字给出。",
      "stem": "某 \\(50\\,\\mathrm{Hz}\\) 无穷大电网发生三相短路，在最严重初始条件下，a 相全电流的标幺化表达式为 \\[y=\\frac{i_a}{\\sqrt{2}I_p}=-\\cos(\\omega t)+e^{-\\frac{t}{T_a}},\\]其中 \\(\\omega=100\\pi\\,\\mathrm{rad}\\cdot\\mathrm{s}^{-1}\\)，\\(T_a=0.10\\,\\mathrm{s}\\)。请以 \\(t\\) 为横轴、以 \\(y\\) 为纵轴，横轴采用 \\(\\mathrm{ms}\\)，设计并画出周期分量、非周期分量和全电流波形。要求标出 \\(t=0\\) 与 \\(t=10\\,\\mathrm{ms}\\) 的关键点、第一正向峰值出现的大致时刻以及稳态趋势，三条曲线可用不同线型区分。",
      "options": [],
      "answer": "周期分量应画为 \\(y_p=-\\cos(\\omega t)\\)，周期为 \\(20\\,\\mathrm{ms}\\)，从 \\(y_p(0)=-1\\) 开始；非周期分量为 \\(y_{ap}=e^{-\\frac{t}{0.10\\,\\mathrm{s}}}\\)，从 1 开始单调衰减；全电流为二者之和，从原点出发。第一正向峰值约在 \\(9.96\\,\\mathrm{ms}\\)（接近半个周期），\\(t=10\\,\\mathrm{ms}\\) 时 \\(y\\approx1.9048\\)，随后全电流逐渐向周期分量靠拢，稳态为幅值 1 的等幅正弦波。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n作图步骤如下：① 横轴标为 \\(t\\,(\\mathrm{ms})\\)，纵轴标为 \\(y=\\frac{i_a}{\\sqrt{2}I_p}\\)。先用虚线画出 \\(y_p=-\\cos(\\omega t)\\)，其起点为 \\((0,-1)\\)，在 \\(t=10\\,\\mathrm{ms}\\) 时为 \\(1\\)，在 \\(t=20\\,\\mathrm{ms}\\) 时回到 \\(-1\\)。② 用点虚线画出 \\(y_{ap}=e^{-\\frac{t}{0.10\\,\\mathrm{s}}}\\)，起点为 \\((0,1)\\)，在 \\(t=10\\,\\mathrm{ms}\\) 时为 \\(e^{-0.1}\\approx0.9048\\)，之后单调趋近于零。③ 将同一时刻两条曲线的纵坐标相加得到全电流实线。由于 \\(y(0)=-1+1=0\\)，实线必须经过原点；在 \\(t=10\\,\\mathrm{ms}\\) 处标注 \\(y\\approx1.9048\\)，并在该附近标注短路冲击电流。④ 随非周期分量衰减，全电流波形相对横轴的偏移逐渐消失，最终与 \\(y_p=-\\cos(\\omega t)\\) 重合。判断依据是全电流始终等于周期分量与非周期分量之和，而非周期分量按指数规律衰减。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "对称短路与同步发电机暂态 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS023",
      "origId": "PS-GEN-023"
    },
    {
      "chapterId": "ch4",
      "knowledgePoints": [
        "短路电流实用计算",
        "短路电流周期与非周期分量"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第15讲短路电流实用计算.pdf",
      "sourcePage": 5,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某三相短路点的周期分量有效值为 \\(I_p=5\\,\\mathrm{kA}\\)，非周期分量时间常数为 \\(T_a=0.02\\,\\mathrm{s}\\)。取 \\(k_{\\mathrm{im}}=1+e^{-\\frac{0.01\\,\\mathrm{s}}{T_a}}\\)，第一周期短路电流最大有效值按 \\[I_{\\mathrm{im}}=I_p\\sqrt{1+2(k_{\\mathrm{im}}-1)^2}\\]计算。求 \\(I_{\\mathrm{im}}\\)，并分别说明设备容量校验和热稳定度校验应关注哪个电流特征量。",
      "options": [],
      "answer": "第一周期短路电流最大有效值 \\(I_{\\mathrm{im}}\\approx6.587\\,\\mathrm{kA}\\)。设备容量校验应关注短路电流有效值，本题对应计算结果约为 \\(6.587\\,\\mathrm{kA}\\)；热稳定度校验应关注短路电流周期分量，本题为 \\(I_p=5\\,\\mathrm{kA}\\)。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n先求冲击系数：\\[k_{\\mathrm{im}}=1+e^{-\\frac{0.01}{0.02}}=1+e^{-0.5}\\approx1.6065307，\\qquad k_{\\mathrm{im}}-1=e^{-0.5}。\\]代入最大有效值公式：\\[I_{\\mathrm{im}}=5\\sqrt{1+2e^{-1}}\\,\\mathrm{kA}=5\\sqrt{1.7357589}\\,\\mathrm{kA}\\approx6.587410\\,\\mathrm{kA}。\\]故设备容量校验采用约 \\(6.587\\,\\mathrm{kA}\\) 的短路电流有效值。热稳定度校验关注短路电流周期分量，因此采用 \\(I_p=5\\,\\mathrm{kA}\\)，不能把包含非周期分量影响的第一周期最大有效值与周期分量混为一谈。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "对称短路与同步发电机暂态 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS024",
      "origId": "PS-GEN-024"
    },
    {
      "chapterId": "ch5",
      "knowledgePoints": [
        "对称分量法"
      ],
      "type": "简答题",
      "difficulty": 1,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第16讲对称分量和序网.pdf",
      "sourcePage": 10,
      "needsFigure": false,
      "figureNote": "",
      "stem": "简述对称分量法的基本思想、三组相序分量的特征，以及该方法能够用于线性电力网络不对称故障分析的原因。说明各序网络是否可分别按对称三相电路取单相计算。",
      "options": [],
      "answer": "任意一组三个不对称相量均可唯一分解为正序、负序和零序三组对称分量。正序相序为A→B→C，负序相序为A→C→B，零序三相同幅同相。对于线性且三相参数对称的正常网络，各序分量分别满足欧姆定律和基尔霍夫定律，可分别取单相计算，再用叠加原理合成实际三相量。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n以A相为基准，令 \\(a=e^{j120^\\circ}\\)，则相量可合成为 \\[\\dot U_a=\\dot U_1+\\dot U_2+\\dot U_0,\\qquad \\dot U_b=a^2\\dot U_1+a\\dot U_2+\\dot U_0,\\qquad \\dot U_c=a\\dot U_1+a^2\\dot U_2+\\dot U_0。\\] 分析步骤为：先将不对称量分解为三序分量；再分别求解三个对称序网；最后利用故障边界条件和叠加原理求实际三相量。各序能够独立计算以网络线性、正常部分三相对称为前提，故障处的不对称边界则用于确定三序网之间的连接。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "不对称故障与序网 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS025",
      "origId": "PS-GEN-025"
    },
    {
      "chapterId": "ch5",
      "knowledgePoints": [
        "各元件序阻抗与序网"
      ],
      "type": "简答题",
      "difficulty": 1,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第16讲对称分量和序网.pdf",
      "sourcePage": 39,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某系统已作出三相短路计算用正序网。简述如何由此制定故障计算用负序网，具体说明元件范围、参数替换、电源处理及短路点需要引入的量，并解释负序网为何属于无源网络。",
      "options": [],
      "answer": "负序电流能流通的元件与正序电流相同，因此负序网的元件范围和拓扑与正序网相同，但各元件改用负序电抗。同步发电机用 \\(X_2\\) 表示并令其电源电势为零；输电线路和变压器取 \\(X_2=X_1\\)。在短路点引入故障条件的负序分量。由于发电机电源均置零，负序网是无源网络。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n制定时依次执行四步：①保留正序网中全部可流通正序电流的元件及其连接关系；②将同步发电机电抗改为负序电抗 \\(X_2\\)，线路和变压器分别采用与正序相等的负序电抗；③将所有发电机电源电势置零，不能保留正序网中的电源电势；④在短路点引入负序电压或等效电势分量。这样得到的网络除故障点激励外不含独立电源，故为无源网络。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "不对称故障与序网 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS026",
      "origId": "PS-GEN-026"
    },
    {
      "chapterId": "ch5",
      "knowledgePoints": [
        "单相接地故障"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第16讲对称分量和序网.pdf",
      "sourcePage": 3,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某系统故障前空载，故障点正序等值电势为 \\(\\dot E_1=1\\angle0^\\circ\\)，各序等值阻抗为 \\(Z_1=j0.20\\)、\\(Z_2=j0.20\\)、\\(Z_0=j0.60\\)，均为标幺值。现发生A相金属性单相接地故障，忽略故障电阻。以A相为基准，求三序电流及三相故障电流，并说明三序网的连接方式。",
      "options": [],
      "answer": "三序网在故障点串联。\\(\\dot I_1=\\dot I_2=\\dot I_0=-j1.00\\)；\\(\\dot I_a=-j3.00=3.00\\angle-90^\\circ\\)，\\(\\dot I_b=\\dot I_c=0\\)，均为标幺值。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\nA相金属性接地的边界条件为 \\(\\dot U_a=0\\)、\\(\\dot I_b=\\dot I_c=0\\)。由对称分量关系可得 \\(\\dot I_1=\\dot I_2=\\dot I_0\\)，且 \\(\\dot U_1+\\dot U_2+\\dot U_0=0\\)，故正、负、零序网串联。序电流为 \\[\\dot I_1=\\dot I_2=\\dot I_0=\\frac{\\dot E_1}{Z_1+Z_2+Z_0}=\\frac{1\\angle0^\\circ}{j(0.20+0.20+0.60)}=\\frac{1}{j1.00}=-j1.00。\\] 三相故障电流为 \\[\\dot I_a=\\dot I_1+\\dot I_2+\\dot I_0=3\\dot I_1=-j3.00,\\qquad \\dot I_b=\\dot I_c=0。\\] 因此故障电流大小为 \\(3.00\\) 标幺值，相位为 \\(-90^\\circ\\)。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "不对称故障与序网 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS027",
      "origId": "PS-GEN-027"
    },
    {
      "chapterId": "ch5",
      "knowledgePoints": [
        "两相短路与两相接地"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第16讲对称分量和序网.pdf",
      "sourcePage": 3,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某系统故障前空载，故障点正序等值电势为 \\(\\dot E_1=1\\angle0^\\circ\\)，等值阻抗 \\(Z_1=j0.20\\)、\\(Z_2=j0.30\\)，均为标幺值。现发生B、C两相金属性短路且不接地。以A相为基准，求正、负序电流以及故障相电流 \\(\\dot I_b\\)、\\(\\dot I_c\\)。",
      "options": [],
      "answer": "\\(\\dot I_0=0\\)，\\(\\dot I_1=-j2.00\\)，\\(\\dot I_2=j2.00\\)；\\(\\dot I_b=-2\\sqrt3=-3.4641\\)，\\(\\dot I_c=2\\sqrt3=3.4641\\)，两故障相电流大小均为 \\(3.4641\\) 标幺值。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n两相短路不接地时没有零序通路，故 \\(\\dot I_0=0\\)。由边界条件 \\(\\dot I_a=0\\)、\\(\\dot I_b=-\\dot I_c\\)、\\(\\dot U_b=\\dot U_c\\)，可得 \\(\\dot I_2=-\\dot I_1\\)、\\(\\dot U_1=\\dot U_2\\)。正序电流为 \\[\\dot I_1=\\frac{\\dot E_1}{Z_1+Z_2}=\\frac{1}{j(0.20+0.30)}=-j2.00,\\qquad \\dot I_2=j2.00。\\] 令 \\(a=-\\frac12+j\\frac{\\sqrt3}{2}\\)，则 \\[\\dot I_b=a^2\\dot I_1+a\\dot I_2=(a^2-a)\\dot I_1=-j\\sqrt3(-j2.00)=-2\\sqrt3=-3.4641。\\] 由 \\(\\dot I_c=-\\dot I_b\\)，得 \\(\\dot I_c=2\\sqrt3=3.4641\\)。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "不对称故障与序网 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS028",
      "origId": "PS-GEN-028"
    },
    {
      "chapterId": "ch5",
      "knowledgePoints": [
        "两相短路与两相接地"
      ],
      "type": "计算分析题",
      "difficulty": 3,
      "calcLoad": "heavy",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第16讲对称分量和序网.pdf",
      "sourcePage": 3,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某系统故障前空载，故障点正序等值电势为 \\(\\dot E_1=1\\angle0^\\circ\\)，各序等值阻抗为 \\(Z_1=j0.20\\)、\\(Z_2=j0.20\\)、\\(Z_0=j0.40\\)，均为标幺值。现发生B、C两相金属性短路接地。以A相为基准，各序电流正方向取流入故障点，定义接地总电流 \\(\\dot I_g=\\dot I_b+\\dot I_c\\)。求三序电流、\\(\\dot I_g\\) 以及故障相电流 \\(\\dot I_b\\)、\\(\\dot I_c\\)。",
      "options": [],
      "answer": "\\(\\dot I_1=-j3.00\\)，\\(\\dot I_2=j2.00\\)，\\(\\dot I_0=j1.00\\)，\\(\\dot I_g=j3.00=3.00\\angle90^\\circ\\)。故障相电流为 \\(\\dot I_b=-4.3301+j1.5000\\)、\\(\\dot I_c=4.3301+j1.5000\\)，其大小均为 \\(4.5826\\) 标幺值。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n由 \\(\\dot U_b=\\dot U_c=0\\) 可得 \\(\\dot U_1=\\dot U_2=\\dot U_0\\)，由 \\(\\dot I_a=0\\) 可得 \\(\\dot I_1+\\dot I_2+\\dot I_0=0\\)，因此三序网在故障点并联。先求负序与零序阻抗的并联值：\\[Z_2\\parallel Z_0=\\frac{Z_2Z_0}{Z_2+Z_0}=\\frac{(j0.20)(j0.40)}{j0.20+j0.40}=j0.13333。\\] 正序电流为 \\[\\dot I_1=\\frac{\\dot E_1}{Z_1+Z_2\\parallel Z_0}=\\frac{1}{j0.20+j0.13333}=-j3.00。\\] 按并联支路分流关系，\\[\\dot I_2=-\\dot I_1\\frac{Z_0}{Z_2+Z_0}=j3.00\\times\\frac{0.40}{0.60}=j2.00,\\] \\[\\dot I_0=-\\dot I_1\\frac{Z_2}{Z_2+Z_0}=j3.00\\times\\frac{0.20}{0.60}=j1.00。\\] 因而 \\(\\dot I_g=3\\dot I_0=j3.00\\)。令 \\(a=-\\frac12+j\\frac{\\sqrt3}{2}\\)，则 \\[\\dot I_b=\\dot I_0+a^2\\dot I_1+a\\dot I_2=j1+a^2(-j3)+a(j2)=-4.3301+j1.5000,\\] \\[\\dot I_c=\\dot I_0+a\\dot I_1+a^2\\dot I_2=j1+a(-j3)+a^2(j2)=4.3301+j1.5000。\\] 两故障相电流大小均为 \\(\\sqrt{(-4.3301)^2+1.5000^2}\\approx4.5826\\)。校验得 \\(\\dot I_1+\\dot I_2+\\dot I_0=0\\)，且 \\(\\dot I_b+\\dot I_c=j3.00=\\dot I_g\\)，满足边界条件和电流守恒。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "不对称故障与序网 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS029",
      "origId": "PS-GEN-029"
    },
    {
      "chapterId": "ch5",
      "knowledgePoints": [
        "断线故障分析",
        "各元件序阻抗与序网"
      ],
      "type": "简答题",
      "difficulty": 3,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "C:\\Users\\Huang KamHo\\Desktop\\电力系统分析\\01_课程资料\\zgq第16讲对称分量和序网.pdf",
      "sourcePage": null,
      "needsFigure": false,
      "figureNote": "不要求上传图片；按公共节点、三条支路和参考方向用文字即可完整作答。",
      "stem": "某线性三相系统在断口 \\(F-F'\\) 之间发生A相断线，B、C相保持连通，且零序电流有通路，不计断口电弧。请设计用于计算断口电气量的三序网连接图：说明正、负、零序网的连接关系和各支路是否有源，标出各序电流与断口电压差应满足的关系，并给出判断依据。",
      "options": [],
      "answer": "正序、负序、零序网络应并接在同一断口 \\(F-F'\\) 上；正序支路含系统等值电势，负序和零序支路为无源网络。采用统一的断口电压差参考方向，则有 \\(\\Delta\\dot U_1=\\Delta\\dot U_2=\\Delta\\dot U_0\\)；按公共节点统一标注序电流正方向，有 \\(\\dot I_1+\\dot I_2+\\dot I_0=0\\)。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n作图时，横向画左公共节点 \\(F\\) 和右公共节点 \\(F'\\)，纵向依次画上、中、下三条水平支路：上支路为有源正序网，中支路为无源负序网，下支路为无源零序网；三条支路的左端共同接 \\(F\\)，右端共同接 \\(F'\\)，不得首尾串联。判断依据如下：A相断开给出 \\(\\dot I_a=0\\)，故 \\[\\dot I_a=\\dot I_1+\\dot I_2+\\dot I_0=0。\\] B、C相仍连通，断口两侧没有电压差，即 \\(\\Delta\\dot U_b=\\Delta\\dot U_c=0\\)。令 \\(a=e^{j120^\\circ}\\)，则 \\[0=\\Delta\\dot U_b=\\Delta\\dot U_0+a^2\\Delta\\dot U_1+a\\Delta\\dot U_2,\\] \\[0=\\Delta\\dot U_c=\\Delta\\dot U_0+a\\Delta\\dot U_1+a^2\\Delta\\dot U_2。\\] 两式联立得 \\(\\Delta\\dot U_1=\\Delta\\dot U_2=\\Delta\\dot U_0\\)。三个序网承受相同的断口电压差，对应并联关系；序电流代数和为零则与公共节点的基尔霍夫电流定律一致。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "不对称故障与序网 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS030",
      "origId": "PS-GEN-030"
    },
    {
      "chapterId": "ch6",
      "knowledgePoints": [
        "转子运动方程与功率特性"
      ],
      "type": "简答题",
      "difficulty": 1,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "电力系统分析_理论复习学习资料_知识点例题解析_修订v2.pdf",
      "sourcePage": 66,
      "needsFigure": false,
      "figureNote": "",
      "stem": "对隐极同步发电机经电抗接入无穷大母线的简单系统，忽略定子电阻。说明功角 \\(\\delta\\) 的空间意义和时间意义，写出电磁功率 \\(P_e\\) 的功角特性，并说明凸极机为什么不能直接只保留该式中的 \\(\\sin\\delta\\) 项。",
      "options": [],
      "answer": "空间上，\\(\\delta\\) 是转子主磁场与气隙合成磁场之间的夹角；时间上，\\(\\delta\\) 是励磁电动势与机端电压相量之间的夹角。隐极机的功角特性为 \\(P_e=\\frac{E_qU}{X_\\Sigma}\\sin\\delta\\)。凸极机直轴、交轴电抗不同，还含有与 \\(\\sin 2\\delta\\) 成正比的磁阻功率项，因此不能只保留单一正弦项。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n功角同时反映转子磁场的位置关系和相应正弦电量之间的时间相位关系。隐极机忽略电阻时，电磁功率为 \\[P_e=\\frac{E_qU}{X_\\Sigma}\\sin\\delta。\\] 对凸极机，由于 \\(X_{d\\Sigma}\\ne X_{q\\Sigma}\\)，功角特性应写为 \\[P_e=\\frac{E_qU}{X_{d\\Sigma}}\\sin\\delta+\\frac{U^2}{2}\\left(\\frac{1}{X_{q\\Sigma}}-\\frac{1}{X_{d\\Sigma}}\\right)\\sin 2\\delta。\\] 第二项就是由直、交轴磁阻差异产生的二倍角项，故不能直接套用隐极机的单一正弦表达式。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统稳定性分析 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS031",
      "origId": "PS-GEN-031"
    },
    {
      "chapterId": "ch6",
      "knowledgePoints": [
        "提高稳定性的措施",
        "暂态稳定与等面积定则"
      ],
      "type": "简答题",
      "difficulty": 2,
      "calcLoad": "light",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "电力系统分析_理论复习学习资料_知识点例题解析_修订v2.pdf",
      "sourcePage": 72,
      "needsFigure": false,
      "figureNote": "",
      "stem": "从加速面积和减速面积的角度，分别说明快速切除故障、提高故障后网络输送能力和投入制动电阻为何可能提高暂态稳定；并说明多机系统能否直接套用单机无穷大系统的等面积定则。",
      "options": [],
      "answer": "快速切除故障可缩短转子的加速过程，减小加速面积；提高故障后网络输送能力可增大故障后的电磁功率和减速面积；投入制动电阻可增大故障期间的电磁功率消耗，减小净加速功率及加速面积。多机系统不能直接套用单机等面积定则，应采用数值积分或能量函数等方法分析。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n故障期间通常有 \\(P_e<P_m\\)，转子加速；故障切除后若 \\(P_e>P_m\\)，转子开始减速。①快速切除故障使切除角通常减小，从而缩小 \\(P_m-P_e\\) 对功角的积分区间，减小 \\(A_{acc}\\)。②提高故障后网络功率极限，可增大故障后的 \\(P_e(\\delta)\\)，使相同功角区间内的 \\(A_{dec}\\) 增大。③制动电阻增加发电机的电磁输出功率，减小故障期间的加速功率，因而减小加速面积。措施是否足够仍须重新计算相应功率曲线和面积；若切除角仍大于临界切除角，仅缩短切除时间并不能保证稳定。等面积定则主要适用于单机无穷大系统及结构较简单的两机系统，多机系统不能机械套用。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统稳定性分析 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS032",
      "origId": "PS-GEN-032"
    },
    {
      "chapterId": "ch6",
      "knowledgePoints": [
        "静态稳定与小扰动"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "电力系统分析_理论复习学习资料_知识点例题解析_修订v2.pdf",
      "sourcePage": 68,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某隐极机—无穷大系统的功角特性为 \\(P_e=P_{\\max}\\sin\\delta\\)。已知 \\(P_{\\max}=500\\,\\mathrm{MW}\\)，当前有功 \\(P_0=320\\,\\mathrm{MW}\\)，运行于功率特性的上升段。求：(1) 静态稳定储备系数 \\(K_p\\)；(2) 初始功角 \\(\\delta_0\\)；(3) 该点的同步功率系数 \\(S_{E_q}\\)，并依据小扰动判据判断该运行点是否静态稳定。若课程要求 \\(K_p\\ge 20\\%\\)，再判断储备是否满足要求。",
      "options": [],
      "answer": "\\(K_p=0.5625=56.25\\%\\)；\\(\\delta_0\\approx0.694498\\,\\mathrm{rad}=39.7918^\\circ\\)；\\(S_{E_q}\\approx384.19\\,\\mathrm{MW}\\cdot\\mathrm{rad}^{-1}>0\\)，该运行点静态稳定。由于 \\(56.25\\%>20\\%\\)，静态稳定储备满足题设要求。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n静态稳定储备系数为 \\[K_p=\\frac{P_{\\max}-P_0}{P_0}=\\frac{500-320}{320}=0.5625=56.25\\%。\\] 稳态时 \\(P_0=P_{\\max}\\sin\\delta_0\\)，因此 \\[\\sin\\delta_0=\\frac{320}{500}=0.64，\\qquad \\delta_0=\\arcsin 0.64=0.694498\\,\\mathrm{rad}=39.7918^\\circ。\\] 同步功率系数为 \\[S_{E_q}=\\left.\\frac{\\mathrm{d}P_e}{\\mathrm{d}\\delta}\\right|_{\\delta_0}=P_{\\max}\\cos\\delta_0=500\\sqrt{1-0.64^2}=384.187\\,\\mathrm{MW}\\cdot\\mathrm{rad}^{-1}。\\] 因为 \\(S_{E_q}>0\\)，小扰动后电磁功率具有恢复作用，运行点静态稳定；同时 \\(K_p=56.25\\%>20\\%\\)，储备满足要求。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统稳定性分析 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS033",
      "origId": "PS-GEN-033"
    },
    {
      "chapterId": "ch6",
      "knowledgePoints": [
        "数值积分与稳定计算",
        "转子运动方程与功率特性"
      ],
      "type": "计算分析题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "电力系统分析_理论复习学习资料_知识点例题解析_修订v2.pdf",
      "sourcePage": 70,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某单机无穷大系统 \\(f_N=50\\,\\mathrm{Hz}\\)，惯性常数 \\(H=4.0\\,\\mathrm{s}\\)。故障期间 \\(P_m=0.85\\)、\\(P_e=0.60\\sin\\delta\\)，功率均为标幺值。初始 \\(\\delta_0=30^\\circ\\)、\\(\\Delta\\omega_0=0\\)。采用显式欧拉法，更新公式为 \\[\\Delta\\omega_{k+1}=\\Delta\\omega_k+h\\frac{\\omega_s}{2H}\\left[P_m-P_e(\\delta_k)\\right]，\\qquad \\delta_{k+1}=\\delta_k+h\\Delta\\omega_k。\\] 取步长 \\(h=0.01\\,\\mathrm{s}\\)，计算前两个时步后的 \\(\\delta_1\\)、\\(\\Delta\\omega_1\\)、\\(\\delta_2\\) 和 \\(\\Delta\\omega_2\\)。功角计算使用弧度。",
      "options": [],
      "answer": "\\(\\delta_1=0.523599\\,\\mathrm{rad}\\)，\\(\\Delta\\omega_1=0.215984\\,\\mathrm{rad}\\cdot\\mathrm{s}^{-1}\\)；\\(\\delta_2=0.525759\\,\\mathrm{rad}\\approx30.1237^\\circ\\)，\\(\\Delta\\omega_2=0.431969\\,\\mathrm{rad}\\cdot\\mathrm{s}^{-1}\\)。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n同步电角速度为 \\[\\omega_s=2\\pi f_N=2\\pi\\times50=314.159265\\,\\mathrm{rad}\\cdot\\mathrm{s}^{-1}。\\] 初始功角 \\(\\delta_0=\\frac{\\pi}{6}=0.523598776\\,\\mathrm{rad}\\)，故 \\[P_e(\\delta_0)=0.60\\sin30^\\circ=0.30。\\] 初始角加速度为 \\[a_0=\\frac{314.159265}{2\\times4.0}(0.85-0.30)=21.598449\\,\\mathrm{rad}\\cdot\\mathrm{s}^{-2}。\\] 第一步更新： \\[\\Delta\\omega_1=0+0.01\\times21.598449=0.215984\\,\\mathrm{rad}\\cdot\\mathrm{s}^{-1}，\\] \\[\\delta_1=0.523598776+0.01\\times0=0.523598776\\,\\mathrm{rad}。\\] 显式欧拉法用旧的 \\(\\Delta\\omega_0\\) 更新功角，所以 \\(\\delta_1=\\delta_0\\)，第二步仍有 \\(P_e(\\delta_1)=0.30\\)，角加速度不变。于是 \\[\\Delta\\omega_2=0.215984495+0.01\\times21.598449=0.431968990\\,\\mathrm{rad}\\cdot\\mathrm{s}^{-1}，\\] \\[\\delta_2=0.523598776+0.01\\times0.215984495=0.525758621\\,\\mathrm{rad}\\approx30.1237^\\circ。\\]",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统稳定性分析 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS034",
      "origId": "PS-GEN-034"
    },
    {
      "chapterId": "ch6",
      "knowledgePoints": [
        "暂态稳定与等面积定则"
      ],
      "type": "计算分析题",
      "difficulty": 3,
      "calcLoad": "heavy",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "电力系统分析_理论复习学习资料_知识点例题解析_修订v2.pdf",
      "sourcePage": 70,
      "needsFigure": false,
      "figureNote": "",
      "stem": "某单机无穷大系统故障前、故障期间和故障切除后的电磁功率分别为 \\(P_{e1}=1.80\\sin\\delta\\)、\\(P_{e2}=0.30\\sin\\delta\\)、\\(P_{e3}=1.50\\sin\\delta\\)，均为标幺值，机械功率保持 \\(P_m=0.90\\)。求初始功角 \\(\\delta_0\\)、最大允许功角 \\(\\delta_{\\max}\\) 和临界切除角 \\(\\delta_{cr}\\)。若故障实际在 \\(\\delta_{cl}=70^\\circ\\) 时切除，计算加速面积 \\(A_{acc}\\) 和最大可用减速面积 \\(A_{dec}\\)，判断系统首次摇摆是否稳定。角度代入积分时使用弧度。",
      "options": [],
      "answer": "\\(\\delta_0=30^\\circ=0.523599\\,\\mathrm{rad}\\)，\\(\\delta_{\\max}=143.1301^\\circ=2.498092\\,\\mathrm{rad}\\)，\\(\\delta_{cr}\\approx74.6709^\\circ\\)。当 \\(\\delta_{cl}=70^\\circ\\) 时，\\(A_{acc}\\approx0.471117\\,\\mathrm{p.u.\\cdot rad}\\)，\\(A_{dec}\\approx0.564305\\,\\mathrm{p.u.\\cdot rad}\\)。因 \\(A_{acc}<A_{dec}\\) 且 \\(\\delta_{cl}<\\delta_{cr}\\)，系统首次摇摆稳定。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n初始功角由故障前功率平衡确定： \\[\\delta_0=\\arcsin\\frac{P_m}{P_{1\\max}}=\\arcsin\\frac{0.90}{1.80}=30^\\circ=0.523598776\\,\\mathrm{rad}。\\] 最大允许功角由故障后功率特性的下降段确定： \\[\\delta_{\\max}=\\pi-\\arcsin\\frac{P_m}{P_{3\\max}}=\\pi-\\arcsin\\frac{0.90}{1.50}=2.498091545\\,\\mathrm{rad}=143.1301^\\circ。\\] 临界切除角满足 \\[\\cos\\delta_{cr}=\\frac{P_m(\\delta_{\\max}-\\delta_0)-P_{2\\max}\\cos\\delta_0+P_{3\\max}\\cos\\delta_{\\max}}{P_{3\\max}-P_{2\\max}}。\\] 代入得 \\[\\cos\\delta_{cr}=\\frac{0.90(2.498091545-0.523598776)-0.30\\cos30^\\circ+1.50\\cos143.1301^\\circ}{1.50-0.30}=0.264363226，\\] 因而 \\(\\delta_{cr}=1.303252728\\,\\mathrm{rad}=74.6709^\\circ\\)。实际切除角 \\(\\delta_{cl}=70^\\circ=1.221730476\\,\\mathrm{rad}\\)。加速面积为 \\[A_{acc}=\\int_{\\delta_0}^{\\delta_{cl}}(P_m-P_{2\\max}\\sin\\delta)\\,\\mathrm{d}\\delta=P_m(\\delta_{cl}-\\delta_0)+P_{2\\max}(\\cos\\delta_{cl}-\\cos\\delta_0)，\\] \\[A_{acc}=0.90(1.221730476-0.523598776)+0.30(\\cos70^\\circ-\\cos30^\\circ)=0.471116953。\\] 最大可用减速面积为 \\[A_{dec}=\\int_{\\delta_{cl}}^{\\delta_{\\max}}(P_{3\\max}\\sin\\delta-P_m)\\,\\mathrm{d}\\delta=P_{3\\max}(\\cos\\delta_{cl}-\\cos\\delta_{\\max})-P_m(\\delta_{\\max}-\\delta_{cl})，\\] \\[A_{dec}=1.50(\\cos70^\\circ-\\cos143.1301^\\circ)-0.90(2.498091545-1.221730476)=0.564305253。\\] 由于 \\(A_{acc}<A_{dec}\\)，故障后的减速面积能够吸收加速动能，系统首次摇摆稳定。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统稳定性分析 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS035",
      "origId": "PS-GEN-035"
    },
    {
      "chapterId": "ch6",
      "knowledgePoints": [
        "静态稳定与小扰动",
        "提高稳定性的措施"
      ],
      "type": "作图与设计题",
      "difficulty": 2,
      "calcLoad": "medium",
      "source": "课程课件知识点改编（非官方原题）",
      "sourceFile": "电力系统分析_理论复习学习资料_知识点例题解析_修订v2.pdf",
      "sourcePage": 68,
      "needsFigure": false,
      "figureNote": "由作答者依据文字条件自行绘制，无需外部图片",
      "stem": "某隐极机—无穷大系统原功角特性为 \\(P_{e1}=P_{\\max1}\\sin\\delta\\)，运行功率为 \\(P_0=0.60P_{\\max1}\\)。提高励磁电动势后，在 \\(U\\) 和 \\(X_\\Sigma\\) 近似不变的条件下，功率极限提高为 \\(P_{\\max2}=1.25P_{\\max1}\\)。请在同一坐标系中绘制 \\(0\\le\\delta\\le\\pi\\) 内的两条 \\(P_e-\\delta\\) 曲线，标出原、新功率极限点、功率水平线 \\(P_0\\) 以及原、新稳定运行点，并用同步功率系数的符号说明稳定分支。进一步计算原、新静态稳定储备系数 \\(K_{p1}\\)、\\(K_{p2}\\)。若设计要求新运行点的 \\(K_p\\ge100\\%\\)，判断该励磁提升方案是否满足，并说明一项实际限制。",
      "options": [],
      "answer": "原曲线为 \\(P_{e1}=P_{\\max1}\\sin\\delta\\)，新曲线为 \\(P_{e2}=1.25P_{\\max1}\\sin\\delta\\)，峰值分别为 \\((\\frac{\\pi}{2},P_{\\max1})\\) 和 \\((\\frac{\\pi}{2},1.25P_{\\max1})\\)。原、新稳定运行点分别位于 \\(\\delta_{01}=36.8699^\\circ\\) 和 \\(\\delta_{02}=28.6854^\\circ\\)。\\(K_{p1}=66.67\\%\\)，\\(K_{p2}=108.33\\%\\)，方案满足 \\(K_{p2}\\ge100\\%\\) 的设计要求。实际效果还受励磁顶值、限幅和时间常数等因素限制。",
      "solution": "【AI参考解析（课件与大纲改编，非官方答案）】\n作图时横轴取 \\(\\delta\\)，范围为 \\(0\\) 至 \\(\\pi\\)，纵轴取 \\(P_e\\)。两条曲线均经过 \\((0,0)\\) 和 \\((\\pi,0)\\)，均为正弦曲线；新曲线在任一相同功角下的纵坐标均为原曲线的 \\(1.25\\) 倍。分别标出峰值点 \\((\\frac{\\pi}{2},P_{\\max1})\\)、\\((\\frac{\\pi}{2},1.25P_{\\max1})\\)，再作水平线 \\(P_e=P_0=0.60P_{\\max1}\\)。原稳定运行点取上升段交点： \\[\\delta_{01}=\\arcsin\\frac{P_0}{P_{\\max1}}=\\arcsin0.60=36.8699^\\circ。\\] 新稳定运行点为 \\[\\delta_{02}=\\arcsin\\frac{P_0}{P_{\\max2}}=\\arcsin\\frac{0.60}{1.25}=\\arcsin0.48=28.6854^\\circ。\\] 水平线与下降段的交点不应选作稳定运行点。因为 \\[S_{E_q}=\\frac{\\mathrm{d}P_e}{\\mathrm{d}\\delta}=P_{\\max}\\cos\\delta，\\] 所以当 \\(0<\\delta<\\frac{\\pi}{2}\\) 时 \\(S_{E_q}>0\\)，为稳定分支；当 \\(\\delta=\\frac{\\pi}{2}\\) 时 \\(S_{E_q}=0\\)，为临界点；当 \\(\\frac{\\pi}{2}<\\delta<\\pi\\) 时 \\(S_{E_q}<0\\)，为不稳定分支。储备系数分别为 \\[K_{p1}=\\frac{P_{\\max1}-0.60P_{\\max1}}{0.60P_{\\max1}}=0.6667=66.67\\%，\\] \\[K_{p2}=\\frac{1.25P_{\\max1}-0.60P_{\\max1}}{0.60P_{\\max1}}=1.0833=108.33\\%。\\] 因此提高励磁后运行功角减小、功率极限和静态稳定储备提高，且满足题设设计要求。但励磁系统存在顶值、限幅和时间常数，快速调磁还可能影响系统阻尼，故不能仅据此保证所有大扰动下均暂态稳定。",
      "sourceCategory": "课程大纲与课件整理",
      "paperGroup": "电力系统稳定性分析 · 课程大纲与课件整理",
      "figureImg": "",
      "hasOfficialAnswer": false,
      "answerSourceType": "ai",
      "answerSourceLabel": "AI 推导解析（课件与大纲改编，非官方答案）",
      "id": "PS036",
      "origId": "PS-GEN-036"
    }
  ]
};
