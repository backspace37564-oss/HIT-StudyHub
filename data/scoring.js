(function (root) {
  "use strict";

  var MAX_POINTS = 8;
  var MAX_POINT_LENGTH = 280;
  var SCORING_CATEGORIES = [
    "概念与条件",
    "建模与列式",
    "推导与计算",
    "作图与读图",
    "判据与结论",
    "校正与设计"
  ];
  var CATEGORY_CONCEPT = 0;
  var CATEGORY_MODEL = 1;
  var CATEGORY_COMPUTE = 2;
  var CATEGORY_FIGURE = 3;
  var CATEGORY_JUDGMENT = 4;
  var CATEGORY_DESIGN = 5;
  var CATEGORY_TIE_ORDER = [0, 4, 1, 3, 2, 5];

  var SOURCE_META_RE = /^(?:来源|出处|原卷|原题|题号|页码|参考来源|资料来源|图注|图片说明)\s*[：:]/;
  var META_BLOCK_RE = /^【[^】]*(?:参考解析|解析|答案|题解|来源|出处|说明|提示|原卷|作业|试卷|教材|课件)[^】]*】$/;
  var FIGURE_CAPTION_RE = /^(?:图|图注|Figure|Fig\.?)\s*(?:\d+(?:[-.]\d+)*|[一二三四五六七八九十]+)(?:\s*(?:所示|图示|示意|如下))?[。.]?$/i;
  var TRAILING_SEPARATOR_RE = /[\s，,：:；;。.!！?？]+$/;
  var CONCLUSION_RE = /(?:因此|所以|故|从而|即|得出|得到|表明|说明|判断|结论|稳定|不稳定|误差|传递函数|特征方程|矩阵|判据|极点|零点|裕度|频率|超调|调节时间|分离点|会合点|极限环|描述函数|能控|能观|李雅普诺夫)/;
  var CHOICE_ONLY_RE = /^[()（）\s]*[A-Da-d](?:[.．、:：,，/&]?[A-Da-d])*[.．、:：]?[()（）\s]*$/;

  function toText(value) {
    return value == null ? "" : String(value);
  }

  function stripOuterSpace(text) {
    return toText(text).replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ").trim();
  }

  function stripLeadingMeta(text) {
    var previous;
    var current = stripOuterSpace(text);
    do {
      previous = current;
      current = current
        .replace(/^【[^】]*(?:参考解析|解析|答案|题解|说明|提示)[^】]*】\s*/i, "")
        .replace(/^(?:参考答案|答案解析|解析|题解|说明|提示)\s*[：:]\s*/i, "");
    } while (current !== previous);
    return current.trim();
  }

  function stripLeadingNumbering(text) {
    return stripOuterSpace(text)
      .replace(/^(?:第\s*[一二三四五六七八九十\d]+\s*[问步]\s*[：:、.]?)\s*/, "")
      .replace(/^(?:[（(]\s*\d+\s*[）)]|\d+\s*[.．、:：)])\s*/, "")
      .trim();
  }

  function isDiscardable(text) {
    var value = stripOuterSpace(text);
    if (!value) return true;

    var compact = value.replace(/[\s，,。.!！?？；;：:、]/g, "");
    if (!compact) return true;
    if (SOURCE_META_RE.test(value)) return true;
    if (META_BLOCK_RE.test(value)) return true;
    if (FIGURE_CAPTION_RE.test(value)) return true;
    if (/^(?:本课作业|作业原题|原卷|教材|课件).*(?:未附答案|未附文本答案|来源|出处|页码|题号)$/.test(value)) {
      return true;
    }
    return false;
  }

  function cleanPoint(text) {
    var value = stripLeadingNumbering(stripLeadingMeta(text));
    value = value
      .replace(/\s+\n\s+/g, " ")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
    return isDiscardable(value) ? "" : value;
  }

  /*
   * Split punctuation only while outside common KaTeX delimiters. This keeps
   * formulas such as \(a;b\), $x,y$ and display math intact.
   */
  function splitTopLevel(text, splitChars) {
    var source = stripOuterSpace(text);
    var pieces = [];
    var buffer = "";
    var mode = "";
    var environmentName = "";

    for (var i = 0; i < source.length; i += 1) {
      var ch = source.charAt(i);
      var next = source.charAt(i + 1);

      if (mode) {
        if (mode === "environment") {
          var environmentEnd = "\\end{" + environmentName + "}";
          if (source.slice(i, i + environmentEnd.length) === environmentEnd) {
            buffer += environmentEnd;
            i += environmentEnd.length - 1;
            mode = "";
            environmentName = "";
            continue;
          }
          buffer += ch;
          continue;
        }

        buffer += ch;

        if (mode === "paren" && ch === "\\" && next === ")") {
          buffer += next;
          i += 1;
          mode = "";
        } else if (mode === "bracket" && ch === "\\" && next === "]") {
          buffer += next;
          i += 1;
          mode = "";
        } else if (mode === "display-dollar" && ch === "$" && next === "$") {
          buffer += next;
          i += 1;
          mode = "";
        } else if (mode === "dollar" && ch === "$") {
          mode = "";
        } else if (ch === "\\" && next) {
          buffer += next;
          i += 1;
        }
        continue;
      }

      if (ch === "\\" && source.slice(i, i + 7) === "\\begin{") {
        var environmentClose = source.indexOf("}", i + 7);
        if (environmentClose !== -1) {
          environmentName = source.slice(i + 7, environmentClose).trim();
          var environmentOpen = source.slice(i, environmentClose + 1);
          buffer += environmentOpen;
          i = environmentClose;
          mode = "environment";
          continue;
        }
      }
      if (ch === "\\" && next === "(") {
        buffer += ch + next;
        i += 1;
        mode = "paren";
        continue;
      }
      if (ch === "\\" && next === "[") {
        buffer += ch + next;
        i += 1;
        mode = "bracket";
        continue;
      }
      if (ch === "$" && next === "$") {
        buffer += ch + next;
        i += 1;
        mode = "display-dollar";
        continue;
      }
      if (ch === "$") {
        buffer += ch;
        mode = "dollar";
        continue;
      }
      if (ch === "\\" && next) {
        buffer += ch + next;
        i += 1;
        continue;
      }

      buffer += ch;
      if (splitChars.indexOf(ch) !== -1) {
        var piece = cleanPoint(buffer.replace(TRAILING_SEPARATOR_RE, ""));
        if (piece) pieces.push(piece);
        buffer = "";
      }
    }

    var tail = cleanPoint(buffer.replace(TRAILING_SEPARATOR_RE, ""));
    if (tail) pieces.push(tail);
    return pieces;
  }

  function splitLongPoint(text) {
    var value = stripOuterSpace(text);
    if (value.length <= MAX_POINT_LENGTH) return [value];

    var clauses = splitTopLevel(value, "；;。！？!?");
    if (clauses.length <= 1) clauses = splitTopLevel(value, "，,");
    if (clauses.length <= 1) return [value];

    return clauses.filter(function (clause) {
      return clause.length <= MAX_POINT_LENGTH || extractFormulas(clause).length > 0;
    });
  }

  function extractFormulas(text) {
    var value = toText(text);
    var formulas = [];
    var pattern = /\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$(?:\\\$|[^$])*\$/g;
    var match;

    while ((match = pattern.exec(value))) {
      formulas.push({ index: match.index, text: match[0].replace(/\s+/g, "") });
    }

    var environmentPattern = /\\begin\{([A-Za-z*]+)\}[\s\S]*?\\end\{\1\}/g;
    while ((match = environmentPattern.exec(value))) {
      formulas.push({ index: match.index, text: match[0].replace(/\s+/g, "") });
    }

    formulas.sort(function (a, b) {
      return a.index - b.index;
    });
    return formulas.filter(function (item, index) {
      return index === 0 || formulas[index - 1].text !== item.text;
    }).map(function (item) {
      return item.text;
    });
  }

  function categoryText(value) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return toText(value.text || value.label || value.name);
    }
    return toText(value);
  }

  function questionCategoryContext(q) {
    if (!q || typeof q !== "object") return "";
    var knowledgePoints = Array.isArray(q.knowledgePoints)
      ? q.knowledgePoints.join(" ")
      : toText(q.knowledgePoints);
    return [
      q.chapterId,
      knowledgePoints,
      q.stem
    ].join(" ");
  }

  function chooseCategory(scores) {
    var best = CATEGORY_TIE_ORDER[0];
    CATEGORY_TIE_ORDER.forEach(function (index) {
      if (scores[index] > scores[best]) best = index;
    });
    return SCORING_CATEGORIES[best];
  }

  function getScoringCategory(q, point) {
    var text = cleanPoint(categoryText(point));
    var context = questionCategoryContext(q);
    var type = q && typeof q === "object" ? toText(q.type) : "";
    var formulas = extractFormulas(text);
    var formulaCount = formulas.length;
    var scores = [0, 0, 0, 0, 0, 0];
    var compact = text.replace(/\s+/g, "");
    var plain = nonFormulaText(text);
    var pointIndex = -1;
    var modelContext = /(?:建立.{0,8}模型|数学模型|物理模型|列写|列方程|信号流图|结构图|方框图|热平衡方程|质量守恒|梅逊公式)/.test(context);
    var designContext = /(?:校正装置|串联校正|校正网络|控制器设计|数字控制器|最少拍控制器|观测器|状态反馈设计|反馈.*设计|设计.{0,16}(?:校正|控制器|观测器|补偿器))/.test(context);
    var figureContext = /(?:根轨迹|奈氏|奈奎斯特|伯德|Bode|相平面|幅相频率特性)/i.test(context);

    if (!compact) return SCORING_CATEGORIES[CATEGORY_CONCEPT];

    if (q && typeof q === "object") {
      pointIndex = getQuestionScoringPoints(q).indexOf(point);
    }

    if (/(?:定义为|定义是|定义式|所谓|完整定义|含义|概念|本质|特点是|特点为|性质是|具有.{0,12}性质|组成|分类|区别|功能是|作用为|作用是|主要作用|作用包括|物理意义)/.test(text) ||
      /(?:是指|称为)/.test(text)) {
      scores[CATEGORY_CONCEPT] += 9;
    }
    if (/(?:体现了|体现为|意味着|说明.{0,16}(?:关系|区别|效应)|仅适用于|适用于|一般结论|通用关系)/.test(text)) {
      scores[CATEGORY_CONCEPT] += 6;
    }
    if (/(?:若|当|对于任意).{0,48}(?:则|成立|可得|可写为)/.test(text) &&
      type !== "计算分析题" && !/(?:≈|\d+\s*(?:^\circ|°))/i.test(text)) {
      scores[CATEGORY_CONCEPT] += 5;
    }
    if (/(?:三阶系统|一般系统|任意系统).{0,28}(?:时|满足|有)/.test(text) &&
      !/(?:=\s*-?\d|≈)/.test(text)) {
      scores[CATEGORY_CONCEPT] += 4;
    }
    if (/(?:前提|假设|零初始|适用条件|成立条件|必须|只适用|需要满足)/.test(text)) {
      scores[CATEGORY_CONCEPT] += 6;
    }
    if (/(?:条件|要求|范围)/.test(text) && !/[=≈<>≤≥]/.test(text)) {
      scores[CATEGORY_CONCEPT] += 2;
    }

    if (/(?:质量守恒|能量守恒|热平衡|基尔霍夫|欧姆定律|牛顿定律|蓄液量|节点电压)/.test(text)) {
      scores[CATEGORY_MODEL] += 10;
    }
    if (/(?:建立|列写|列方程|列式|建模|设.{0,18}(?:为|表示)|选.{0,16}状态)/.test(text)) {
      scores[CATEGORY_MODEL] += 8;
    }
    if (/(?:传递函数为|开环传递函数为|闭环传递函数为|建立.{0,16}传递函数|列写.{0,16}传递函数|微分方程为|状态方程为|输出方程为|观测方程为|结构图|信号流图|方框图|前向通路|前向通道|反馈通路|反馈通道|回路增益|互不接触|梅逊)/.test(text)) {
      scores[CATEGORY_MODEL] += 5;
    }
    if (formulaCount > 0 && pointIndex >= 0 && pointIndex <= 1 && modelContext &&
      !/(?:代入|化简|整理|展开|消去|求解|求得|算得|计算|反变换)/.test(text)) {
      scores[CATEGORY_MODEL] += 7;
    }
    if (/(?:令|设).{0,18}(?:为|表示)/.test(text) && modelContext &&
      !/(?:导数为零|等于零)/.test(text)) {
      scores[CATEGORY_MODEL] += 4;
    }
    if (/(?:系统为|闭环传递函数|开环传递函数|特征方程).{0,24}(?:为|等于|=)|时间常数为|静态增益为/.test(text)) {
      scores[CATEGORY_MODEL] += 5;
    }
    if (modelContext && /零初始条件下.{0,16}(?:取|作).{0,8}(?:拉普拉斯|拉氏)变换/.test(text)) {
      scores[CATEGORY_MODEL] += 7;
    }

    if (/(?:代入|化简|整理|展开|消去|求解|求出|求得|算得|计算|求导|积分|反变换|取拉普拉斯变换|取拉氏变换|解方程|令.{0,20}导数为零)/.test(text)) {
      scores[CATEGORY_COMPUTE] += 8;
    }
    if (/(?:得到|可得|得出|由此得|从而得|即得|根为|对应为|校验得|算得)/.test(text)) {
      scores[CATEGORY_COMPUTE] += 2;
    }
    if (/由定义.{0,40}(?:=|\\int|\\sum)/.test(text)) {
      scores[CATEGORY_COMPUTE] += 4;
    }
    if (/(?:≈|\\approx|\d+\s*(?:^\circ|°))/i.test(plain) && /[=≈]/.test(text)) {
      scores[CATEGORY_COMPUTE] += 1;
    }
    if (/(?:零点|极点|相角裕度|幅值裕度|剪切频率|穿越频率|超调量|调节时间|阻尼比|自然频率|误差|增益|相角|幅值|频率|时间常数).{0,16}(?:为|约|仅|≈|=|达到)/.test(text) &&
      (formulaCount > 0 || /\d/.test(text))) {
      scores[CATEGORY_COMPUTE] += 5;
    }
    if (formulaCount > 0 && plain.length < 8 &&
      !(modelContext && pointIndex >= 0 && pointIndex <= 1) &&
      !(designContext && /(?:G_c\s*\(|\bD\s*\(z\)|观测器|\\dot\s*w|状态估计)/.test(text)) &&
      !(figureContext && /(?:实轴|渐近线|分离点|会合点|出射角|入射角|虚轴交点|区域|曲线|起点|终点)/.test(text))) {
      scores[CATEGORY_COMPUTE] += 5;
    }

    if (/^(?:画|绘制|画出|作出|作图|标出|标明|描出|画出大致图像)/.test(text)) {
      scores[CATEGORY_FIGURE] += 12;
    }
    if (/(?:由图|图中|图可得|读得|读出|观察.{0,12}曲线|从.{0,12}曲线|横轴|纵轴|坐标轴)/.test(text)) {
      scores[CATEGORY_FIGURE] += 9;
    }
    if (/(?:实轴区段|渐近线重心|渐近线.{0,8}角度|出射角|入射角|分离点|会合点|方向角|分支数|虚轴交点|开环极点|开环零点|复数分支|根轨迹形状|根轨迹走向|轨迹方向)/.test(text)) {
      scores[CATEGORY_FIGURE] += figureContext ? 10 : 2;
    }
    if (figureContext &&
      /(?:幅频|相频|渐近线斜率|dB\/dec|低频|高频|相位滞后|相角超前|穿越点|水平线|实轴负半轴|曲线)/i.test(text)) {
      scores[CATEGORY_FIGURE] += 6;
    }
    if (figureContext &&
      /(?:起点|终点|开始于|终止于|趋向|穿过|转折频率|轨迹.{0,12}(?:进入|离开)|位于.{0,20}区域)/.test(text)) {
      scores[CATEGORY_FIGURE] += 6;
    }
    if (/(?:扇环区域|区域为|位于.{0,20}区域|曲线.{0,16}(?:起点|终点|穿过|趋向))/.test(text)) {
      scores[CATEGORY_FIGURE] += 8;
    }
    if (/(?:根轨迹|奈氏图|奈奎斯特图|伯德图|Bode图|相平面图|概图)/.test(text) &&
      /(?:画|绘制|图中|由图|读出|标出|曲线|横轴|纵轴)/.test(text)) {
      scores[CATEGORY_FIGURE] += 3;
    }

    if (/^(?:[A-Da-d][.．、:：]?\s*)?(?:正确|错误|成立|不成立)/.test(text)) {
      scores[CATEGORY_JUDGMENT] += 12;
    }
    if (/(?:判断|判定|判据|结论|表明|说明|可见|综上)/.test(text)) {
      scores[CATEGORY_JUDGMENT] += 6;
    }
    if (/(?:^|[；;，,])(?:[0ⅠⅡⅢIV]+型系统|系统为.{0,12}型系统)/.test(text)) {
      scores[CATEGORY_JUDGMENT] += 6;
    }
    if (/(?:稳定范围|不稳定|临界稳定|渐近稳定|大范围.{0,6}稳定|局部.{0,6}稳定|能控|不能控|可观|不可观|可控性|可观性)/.test(text)) {
      scores[CATEGORY_JUDGMENT] += 5;
    }
    if (/(?:消振条件|不形成.{0,10}极限环|不存在.{0,10}极限环|存在.{0,10}极限环|极限环.{0,10}稳定)/.test(text)) {
      scores[CATEGORY_JUDGMENT] += 8;
    }
    if (/(?:劳斯条件|稳定条件|判据.{0,16}(?:给出|表明|得到))/.test(text) &&
      /(?:<|>|≤|≥|=|范围|条件)/.test(text)) {
      scores[CATEGORY_JUDGMENT] += 6;
    }
    if (/(?:临界值|临界增益|临界参数|等幅振荡).{0,24}(?:=|为|对应)/.test(text)) {
      scores[CATEGORY_JUDGMENT] += 5;
    }
    if (/(?:满足|不满足|成立|不成立|右半平面|左半平面|包围次数|\b[ZNP]\s*=)/.test(text)) {
      scores[CATEGORY_JUDGMENT] += 3;
    }
    if (/(?:因此|所以|故|从而|由此|可见|由此可知)/.test(text) && categoryText(point).length <= 140) {
      scores[CATEGORY_JUDGMENT] += 2;
    }
    if (/(?:因此|所以|故|可见).{0,24}(?:不能|无法|只能|仅能|不宜)/.test(text)) {
      scores[CATEGORY_JUDGMENT] += 4;
    }
    if (/(?:[A-Za-zα-ωΑ-Ω0-9][A-Za-zα-ωΑ-Ω0-9_]*\s*(?:<|>|≤|≥)\s*[^，。；;]+)/.test(text)) {
      scores[CATEGORY_JUDGMENT] += 2;
    }

    if (/(?:设计|整定|参数选择)/.test(text)) {
      scores[CATEGORY_DESIGN] += 10;
    }
    if (/(?:校正装置|校正器|补偿器|控制器)/.test(text) &&
      /(?:设计|确定|选择|整定|采用)/.test(text)) {
      scores[CATEGORY_DESIGN] += 8;
    }
    if (/(?:超前校正|滞后校正|超前网络|滞后网络|PID|PI控制|PD控制|期望特性)/.test(text) &&
      /(?:采用|设计|确定|取|一种可行|选择|整定)/.test(text)) {
      scores[CATEGORY_DESIGN] += 5;
    }
    if (/(?:采用|选择|一种可行|可行设计|可取).{0,24}(?:校正|控制器|观测器|补偿器|方案)/.test(text)) {
      scores[CATEGORY_DESIGN] += 7;
    }
    if (designContext && formulaCount > 0 &&
      /(?:G_c\s*\(|\bD\s*\(z\)|观测器|\\dot\s*w|状态估计)/.test(text)) {
      scores[CATEGORY_DESIGN] += 8;
    }
    if (/(?:满足.{0,18}(?:裕度|误差|指标|要求)|达到.{0,18}(?:裕度|误差|指标|要求))/.test(text) &&
      designContext) {
      scores[CATEGORY_DESIGN] += 3;
    }

    if (/(?:绘制|画出|作图|标出|根轨迹|奈氏|伯德|相平面|曲线)/.test(context)) {
      scores[CATEGORY_FIGURE] += 2;
    }
    if (designContext && type === "作图与设计题") {
      scores[CATEGORY_DESIGN] += 3;
    }
    if (/(?:判断|判定|稳定性|能控性|能观性|稳定范围|判据)/.test(context)) {
      scores[CATEGORY_JUDGMENT] += 2;
    }
    if (/(?:建立|列写|传递函数|微分方程|状态方程|信号流图|结构图|方框图)/.test(context)) {
      scores[CATEGORY_MODEL] += 2;
    }
    if (type === "计算分析题") scores[CATEGORY_COMPUTE] += 1;
    if (type === "选择题" || type === "填空题" || type === "简答题") {
      scores[CATEGORY_CONCEPT] += 2;
    }

    if (formulaCount > 0 && /^(?:\\[\(\[]|\$\$|\$)/.test(text) && plain.length < 10) {
      scores[CATEGORY_CONCEPT] -= 2;
    }

    return chooseCategory(scores);
  }

  function normalizeForComparison(text) {
    return stripLeadingNumbering(text)
      .replace(/[\s，,。.!！?？；;：:、（）()【】\[\]$]/g, "")
      .toLowerCase();
  }

  function nonFormulaText(text) {
    return toText(text)
      .replace(/\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$(?:\\\$|[^$])*\$/g, "")
      .replace(/[\s，,。.!！?？；;：:、（）()【】[\]]/g, "");
  }

  function plainCharacterOverlap(left, right) {
    var a = normalizeForComparison(nonFormulaText(left));
    var b = normalizeForComparison(nonFormulaText(right));
    if (a.length < 8 || b.length < 8) return 0;

    var aChars = Object.create(null);
    var bChars = Object.create(null);
    for (var i = 0; i < a.length; i += 1) aChars[a.charAt(i)] = true;
    for (var j = 0; j < b.length; j += 1) bChars[b.charAt(j)] = true;

    var aKeys = Object.keys(aChars);
    var bKeys = Object.keys(bChars);
    var shared = aKeys.filter(function (ch) {
      return bChars[ch];
    }).length;
    return shared / Math.min(aKeys.length, bKeys.length);
  }

  function isDuplicate(candidate, selected) {
    var candidateKey = normalizeForComparison(candidate);
    if (!candidateKey) return true;

    var candidateFormulas = extractFormulas(candidate);
    for (var i = 0; i < selected.length; i += 1) {
      var prior = selected[i];
      var priorKey = normalizeForComparison(prior);
      if (candidateKey === priorKey) return true;

      var shorter = Math.min(candidateKey.length, priorKey.length);
      if (shorter >= 18 && (candidateKey.indexOf(priorKey) !== -1 || priorKey.indexOf(candidateKey) !== -1)) {
        return true;
      }

      if (candidateFormulas.length) {
        var priorFormulaText = extractFormulas(prior).join("");
        var formulasAlreadyShown = candidateFormulas.every(function (formula) {
          return priorFormulaText.indexOf(formula) !== -1;
        });
        if (formulasAlreadyShown && nonFormulaText(candidate).length < 24) return true;
      }

    }
    return false;
  }

  function isExactDuplicate(candidate, selected) {
    var candidateKey = normalizeForComparison(candidate);
    if (!candidateKey) return true;
    return selected.some(function (prior) {
      return normalizeForComparison(prior) === candidateKey;
    });
  }

  function asFutureScoringPoints(value) {
    if (!Array.isArray(value)) return [];
    var points = [];

    value.forEach(function (item) {
      if (typeof item !== "string" && typeof item !== "number") return;
      var point = cleanPoint(item);
      if (point && !isExactDuplicate(point, points)) points.push(point);
    });
    return points.slice(0, MAX_POINTS);
  }

  function choiceLetters(answer) {
    var value = toText(answer).trim();
    if (!CHOICE_ONLY_RE.test(value)) return [];

    var letters = (value.match(/[A-Da-d]/g) || []).map(function (letter) {
      return letter.toUpperCase();
    });
    return letters.filter(function (letter, index) {
      return letters.indexOf(letter) === index;
    });
  }

  function optionTextForAnswer(q, answer) {
    var letters = choiceLetters(answer);
    if (!letters.length || !Array.isArray(q.options)) return answer;

    if (!letters.length) return answer;

    var mapped = letters.map(function (letter) {
      return q.options.map(toText).find(function (item) {
        return new RegExp("^\\s*" + letter + "(?:[.．、:：]|\\s|$)", "i").test(item);
      });
    }).filter(Boolean);
    return mapped.length === letters.length ? mapped.join("；") : answer;
  }

  function answerCandidates(q) {
    var answer = optionTextForAnswer(q, q.answer);
    var units = splitTopLevel(answer, "；;。\n");

    if (!units.length && cleanPoint(answer)) units = [cleanPoint(answer)];
    return units.reduce(function (result, unit) {
      splitLongPoint(unit).forEach(function (part) {
        if (part && !isExactDuplicate(part, result)) result.push(part);
      });
      return result;
    }, []);
  }

  function targetedTerms(q) {
    var context = [
      q.chapterId,
      q.type,
      Array.isArray(q.knowledgePoints) ? q.knowledgePoints.join(" ") : "",
      q.stem
    ].join(" ");
    var terms = [];

    if (/根轨迹/.test(context)) {
      terms.push("实轴", "渐近线", "分离点", "会合点", "虚轴", "出射角", "稳定范围");
    }
    if (/稳态误差|系统型别|静态误差/.test(context)) {
      terms.push("型系统", "K_p", "K_v", "K_a", "稳态误差");
    }
    if (/频率|频域|裕度|奈奎斯特|Bode|伯德/.test(context)) {
      terms.push("剪切频率", "穿越频率", "相角裕度", "幅值裕度", "稳定");
    }
    if (/校正|PID|控制器/.test(context)) {
      terms.push("G_c", "校正", "K_v", "相角裕度", "K_a");
    }
    if (/信号流图|方框图|梅逊/.test(context)) {
      terms.push("前向通路", "回路", "互不接触", "总传输");
    }
    if (/状态空间|能控|能观|李雅普诺夫|状态转移/.test(context)) {
      terms.push("矩阵", "秩", "能控", "能观", "李雅普诺夫", "特征值");
    }
    if (/非线性|描述函数|极限环/.test(context)) {
      terms.push("描述函数", "负倒", "极限环", "自持振荡", "交点");
    }
    return terms;
  }

  function scoreCandidate(text, index, total, q, terms) {
    var score = 0;
    var formulas = extractFormulas(text);
    var length = text.length;

    score += Math.min(formulas.length, 3) * 12;
    if (CONCLUSION_RE.test(text)) score += 10;
    if (/(?:因此|所以|故|从而|即|得出|得到|表明|判断|结论)/.test(text)) score += 8;
    if (/(?:例子|示例|例如|比如|工程|生活)/.test(text)) score += 18;
    if (/(?:由图读得|取|设|令)/.test(text)) score += 7;
    if (length >= 12 && length <= 180) score += 7;
    else if (length <= MAX_POINT_LENGTH) score += 3;
    else score -= 5;

    if (total > 1) {
      if (index === total - 1) score += 9;
      if (index === 0) score += 5;
    }

    terms.forEach(function (term) {
      if (text.indexOf(term) !== -1) score += 4;
    });

    return score;
  }

  function solutionCandidates(q) {
    var solution = stripLeadingMeta(q.solution);
    var rawUnits = [];

    splitTopLevel(solution, "\n").forEach(function (line) {
      var cleanedLine = stripLeadingNumbering(line);
      if (!cleanedLine) return;
      splitTopLevel(cleanedLine, "；;。！？!?\n").forEach(function (unit) {
        if (unit) rawUnits.push(unit);
      });
    });

    var expanded = [];
    rawUnits.forEach(function (unit) {
      var parts = splitLongPoint(unit);
      var stepCueCount = (unit.match(/(?:先|再|然后|接着|代入|整理|得到|因此|所以|故|判断)/g) || []).length;
      var formulaCount = extractFormulas(unit).length;
      if (parts.length === 1 && (stepCueCount >= 2 || (stepCueCount >= 1 && formulaCount >= 2))) {
        parts = splitTopLevel(unit, "，,");
      }
      parts.forEach(function (part) {
        if (part) expanded.push(part);
      });
    });

    var terms = targetedTerms(q);
    return expanded
      .map(function (text, index) {
        return {
          text: text,
          index: index,
          score: scoreCandidate(text, index, expanded.length, q, terms)
        };
      })
      .filter(function (item) {
        return !isDiscardable(item.text);
      });
  }

  function takeUnique(source, target, limit, allowDuplicate) {
    for (var i = 0; i < source.length && target.length < limit; i += 1) {
      var point = source[i].text || source[i];
      if (allowDuplicate || !isDuplicate(point, target)) target.push(point);
    }
  }

  function selectAnswerPoints(q) {
    var candidates = answerCandidates(q);
    var hasMultipleParts = /(?:[（(]\s*[1-9]\s*[）)])/.test(toText(q.answer)) ||
      candidates.length > 2;
    var selectedChoiceCount = q.type === "选择题" ? choiceLetters(q.answer).length : 0;
    var hasShortNaturalItems = candidates.length > 1 &&
      /[；;]/.test(toText(q.answer)) &&
      candidates.every(function (point) {
        return point.length <= 160;
      });
    var limit;

    if (selectedChoiceCount > 1) limit = Math.min(MAX_POINTS, selectedChoiceCount);
    else if (hasShortNaturalItems) limit = Math.min(MAX_POINTS, candidates.length);
    else if (hasMultipleParts) limit = 3;
    else if (q.type === "计算分析题" || q.type === "作图与设计题" || q.type === "简答题") limit = 2;
    else limit = 1;

    if (candidates.length <= limit) return candidates;

    var terms = targetedTerms(q);
    var ranked = candidates.map(function (text, index) {
      return {
        text: text,
        index: index,
        score: scoreCandidate(text, index, candidates.length, q, terms)
      };
    }).sort(function (a, b) {
      return b.score - a.score || a.index - b.index;
    });

    var chosen = [];
    takeUnique(ranked, chosen, limit, false);
    return chosen;
  }

  function selectSolutionPoints(q, candidates, selected, limit) {
    if (limit <= 0 || !candidates.length) return selected;
    var answerPointCount = selected.length;

    function noveltyAdjusted(item) {
      var overlap = 0;
      selected.forEach(function (point) {
        overlap = Math.max(overlap, plainCharacterOverlap(item.text, point));
      });
      return item.score - overlap * 18;
    }

    function bestOf(items) {
      return items.filter(function (item) {
        return !isDuplicate(item.text, selected);
      }).sort(function (a, b) {
        return noveltyAdjusted(b) - noveltyAdjusted(a) || a.index - b.index;
      })[0];
    }

    var firstMethod = bestOf(candidates.filter(function (item) {
      return item.index <= Math.max(1, Math.floor(candidates.length / 3)) &&
        (extractFormulas(item.text).length > 0 ||
          CONCLUSION_RE.test(item.text) ||
          q.type === "简答题");
    }));
    var conclusion = q.type === "简答题" ? null : bestOf(candidates.filter(function (item) {
      return item.index >= Math.floor(candidates.length / 2) &&
        (CONCLUSION_RE.test(item.text) || extractFormulas(item.text).length > 0);
    }));

    [firstMethod, conclusion].forEach(function (item) {
      if (item && selected.length < limit && !isDuplicate(item.text, selected)) {
        selected.push(item.text);
      }
    });

    var ranked = candidates.slice().sort(function (a, b) {
      return noveltyAdjusted(b) - noveltyAdjusted(a) || a.index - b.index;
    });
    takeUnique(ranked, selected, limit, false);

    var answerPart = selected.slice(0, answerPointCount);
    var solutionPart = selected.slice(answerPointCount).sort(function (a, b) {
      var aItem = candidates.find(function (item) { return item.text === a; });
      var bItem = candidates.find(function (item) { return item.text === b; });
      return (aItem ? aItem.index : MAX_POINTS) - (bItem ? bItem.index : MAX_POINTS);
    });
    selected.length = 0;
    Array.prototype.push.apply(selected, answerPart.concat(solutionPart));
    return selected;
  }

  function getQuestionScoringPoints(q) {
    if (!q || typeof q !== "object") return [];

    var futurePoints = asFutureScoringPoints(q.scoringPoints);
    if (futurePoints.length) return futurePoints;

    var answerPoints = selectAnswerPoints(q);
    var selected = answerPoints.slice(0, MAX_POINTS);

    if (selected.length < MAX_POINTS) {
      var desiredSolutionPoints;
      if (q.type === "选择题") desiredSolutionPoints = 2;
      else if (q.type === "填空题") desiredSolutionPoints = 1;
      else if (q.type === "简答题") desiredSolutionPoints = 3;
      else desiredSolutionPoints = 2;
      var limit = Math.min(MAX_POINTS, selected.length + desiredSolutionPoints);

      selectSolutionPoints(q, solutionCandidates(q), selected, limit);
    }

    return selected.filter(function (point, index, points) {
      return point && points.indexOf(point) === index;
    });
  }

  root.getQuestionScoringPoints = getQuestionScoringPoints;
  root.getScoringCategory = getScoringCategory;
  root.SCORING_CATEGORIES = SCORING_CATEGORIES.slice();
})(typeof window !== "undefined" ? window : this);
