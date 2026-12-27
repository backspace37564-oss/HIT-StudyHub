"""Offline one-time import: python -B tools/extract_finals2026.py PATH_TO_Wave6_Night.

Only regeneration needs beautifulsoup4 and latex2mathml. Ship the JSON as a
classic script so the same page also works on file: without fetch or a server.
"""

import argparse
import json
import re
from datetime import date, timedelta
from html import escape, unescape
from pathlib import Path

from bs4 import BeautifulSoup
from latex2mathml.converter import convert


DEST = Path(__file__).resolve().parents[1] / "assets/finals2026/data.js"

# Short questions fit verbatim. The longer problems use the original marking
# criteria plus the decisive step from each worked solution.
MECHANICS = {
    "D1": "梁上梯形载荷拆为 12 kN 与 6 kN 两部分。对 A 取矩求出杆的水平拉力 7.5 kN，再隔离箱体。翻倒门槛 6.5 kN 低于滑动门槛 9.3 kN，先绕右下棱翻倒。",
    "D2": "销的对地速度为 (1, 4) m·s⁻¹。滑块竖直速度为零，可反求杆顺时针转速 1 rad·s⁻¹。将销的牵连、相对、科氏加速度相加，最后用杆长不变复核。",
    "D3": "从动滑轮右侧固定绳段出发，两侧切点速率分别为 0 和 2v。把四项动能化成等效质量 20 kg，下降 0.50 m 得 v = 2 m·s⁻¹。各轮转动方程分别给出相邻张力之差。",
    "D4": "先求两细杆中点的加权平均位置，再用平行轴定理求轴端惯量 5 kg·m²。质心下降 1 m，重力做功 60 J。由转动方程求角加速度，质心加速度同时含切向和法向两项。",
    "D5": "杆端上升时，动轮下降量为杆端升量的一半。整体虚功给出重物重量 180 N。逐次解除水平、竖直约束，得到固定铰反力 (−40, 30) N，绳张力 90 N。",
    "E1": "折臂上两部分分布载荷各贡献 6λ kN，对 H 取矩得杆压力 14λ kN。箱体摩擦边界在 λ = 6/5，支持力先在 λ = 6/7 移至边缘，故先翻倒。",
    "E2": "把销速度分别按槽板和杆写出，联立得到相对速率 2 m·s⁻¹。科氏加速度 8 m·s⁻² 向上，相对法向加速度 2 m·s⁻² 向下。用两段定长关系再求导，复核销加速度 (−4, 0) m·s⁻²。",
    "E3": "以轴心位移为变量，用质心速度列平动动能。等效质量随位置变，求功率时保留导数项。纯滚所需最小摩擦系数约 0.08739，给定 0.080 时必须换用滑动约束。",
    "E4": "随车系按相对下降量计重力功，同时计平移惯性力功，求得鼓轮角速率约 7.180 rad·s⁻¹。回到地面系，滑块和鼓轮的绝对加速度都要包含车的平移加速度。",
    "E5": "用杆长约束把两端虚位移联系起来。沿槽试移，绳长不变给出重物位移，虚功求得 P = 27 N。只解除斜槽约束再试移，法向力为 −70 N，实际方向与假设相反。",
}
PHYSICS = {
    "D11": "先写电子总能量增加量等于光子的能量损失。电子动量取入射光与出射光的动量矢量差，再代入相对论能量关系消去电子动量。",
    "D12": "原点处时间导数与空间导数同号，波向左行。张力和线密度给出波速 120 m·s⁻¹，波长 0.800 m。短时间内通过截面的能量应对瞬时功率积分。",
    "D13": "给暗纹标上带符号的级次。条纹间距 3.00 mm，原负向第二级暗纹在 −4.50 mm。插片后固定同一暗纹的光程差，求新的位置。",
    "D14": "上表面反射有 π 相变。膜到衬底 A 时折射率降低，下表面反射无相变。换成 B 后下表面也有 π 相变，两反射光不再有相对半波损失。",
    "D15": "对速率分布求导，取正速率极大值点，最概然速率约 424 m·s⁻¹。两个等宽窄区间可比较密度之比。若比较总动能，还要乘单粒子动能之比。",
    "D16": "气体降温 150 K，等压压缩，对外功约 −1.25 kJ。气体熵变按假想可逆等压过程求取，热库熵变用实际收到的热量除以恒定库温。",
    "D17": "用红限 540 nm 求逸出功约 2.30 eV。360 nm 照明时最大动能约 1.15 eV，先用该点求仪表偏移，再校正另一组遏止电压。",
    "D18": "由电离阈能 0.850 eV 反推初态主量子数为 4。跃迁到 6 需约 0.472 eV，对应波长约 2.63 μm。第二束光照射时分别判定两类原子的电离条件。",
    "D19": "余隙容积加活塞扫过体积得到瞬时容积。按时间同步截取一周，分别用压缩和膨胀过程求热容比，再把循环净功与闭合示功图面积比较。",
    "E11": "阱内通解先满足左端零值，再由右端零值筛选正整数波数序列。用全阱概率为 1 固定振幅，用积化和差验证不同本征态正交。",
    "E12": "用两端固定约束列模态频率，基频只能为 50.0 Hz。两峰对应二阶、五阶。排查缺峰时，逐阶检查激励点和探头位置是否落在波节。",
    "E13": "把总振幅拆成单缝衍射、组内双缝叠加和组间求和三因子。先找整数主极大位置，再剔除单缝零点与同组双缝相消的级次。",
    "E14": "沿快慢轴分解入射光，给慢轴分量加相位延迟，再沿正交检偏方向投影。取复振幅模平方求透射比，两种波长分别计算延迟。",
    "E15": "穿孔样本要给速率分布再乘一次速率并归一化。逸出分子平均平动能为 2<var>k</var><sub>B</sub><var>T</var>，高于室内均值。把带走的能量写成粒子数变化引起的内能变化。",
    "E16": "自由膨胀隔热且外压为零，理想气体温度不变。用假想可逆等温路径求熵变，1 mol 气体膨胀到三倍体积，熵增加约 9.13 J·K⁻¹。",
    "E17": "飞行时间为 6.00 × 10⁻⁸ s。无关联时将初始位置方差与动量展宽贡献的方差相加，二者相等时末端束斑最窄。",
    "E18": "两单态在窗口内各有概率 1/2，局部交叠积分为 −4/(3π)。保留相干交叉项，再对曝光时长平均。全阱正交不能消去窗口内的交叉项。",
    "E19": "遮光、开光、再遮光，取两次遮光读数均值作基线。保持两端温度和制冷系数不变，由输入功率差推算额外制冷功率，再换算吸收光功率。",
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def mathml(line):
    parts = line.split("$")
    require(len(parts) % 2, f"Missing closing delimiter: {line}")
    return "".join(convert(item) if i % 2 else escape(item) for i, item in enumerate(parts))


def table(text, heading, count):
    block = text.split("## " + heading, 1)[1].split("\n##", 1)[0]
    rows = [row for row in block.splitlines() if row.startswith("| ")][1:]
    require(len(rows) == count, f"Unexpected row count in {heading}")
    return [[mathml(cell.strip()) for cell in row.strip("|").split("|")] for row in rows]


def study_notes(mechanics, physics):
    decisions, traps, constants = [], [], []
    for cell, formula, detail in table(mechanics, "八个选法入口", 8):
        number, title = cell.split("　")
        decisions.append(dict(id="M" + number, title=title, formula=formula, detail=detail))
    for number, title, detail in table(physics, "25 大失分陷阱", 25):
        traps.append(dict(id="T" + number, title=title, detail=detail,
                          questions=re.findall(r"[DE]\d\d", detail)))
    for index, (title, formula, detail) in enumerate(table(physics, "常数与单位", 6), 1):
        constants.append(dict(id=f"C{index}", title=title, formula=formula, detail=detail))
    return dict(decisions=decisions, traps=traps, constants=constants)


def compact(text):
    # Native HTML parsers already put <math> in the MathML namespace and default
    # to inline layout. Preserve the source's token order and grouping.
    text = text.replace(' xmlns="http://www.w3.org/1998/Math/MathML"', '')
    text = text.replace(' display="inline"', '')
    text = re.sub(r'<span class="(?:eq-inline|inlineMath)">(<math.*?</math>)</span>', r'\1', text)
    # The outer math already acts as an inferred mrow. Keep all nested groups.
    def outer(match):
        body = match[1]
        depth = 0
        for tag in re.findall(r"</?mrow>", body):
            depth += 1 if tag == "<mrow>" else -1
            if depth < 0:
                return match[0]
        return "<math>" + body + "</math>" if not depth else match[0]

    text = re.sub(r'<math><mrow>(.*?)</mrow></math>', outer, text)
    return re.sub(r'&#x[0-9A-Fa-f]+;', lambda m: escape(unescape(m[0])), text)


def physics_papers(path):
    content = BeautifulSoup(path.read_text("utf8"), "html.parser")
    papers = json.loads(content.find(id="examData").string)["papers"]
    for code in "DE":
        questions = []
        for q in papers[code]["questions"]:
            if q["rubric"]:
                detail = "".join(f'<li><b>{r["p"]} 分</b>{r["t"].strip()}</li>' for r in q["rubric"])
                detail = '<p class="tip">' + PHYSICS[q["id"]] + "</p><ol>" + detail + "</ol>"
            else:
                detail = q["body"] + '<details><summary>查看精讲</summary>' + "".join(q["steps"]) + "</details>"
            questions.append(dict(id=q["id"], title=q["title"], points=q["pts"],
                                  detail=compact(detail)))
        yield dict(id="P" + code, subject="P", questions=questions)


def mechanics_papers(path):
    content = BeautifulSoup(path.read_text("utf8"), "html.parser")
    for code in "DE":
        questions = []
        for q in content.select(f'article[data-id^="{code}"]'):
            points = q.select(".answer li[data-points]")
            detail = "".join(f'<li><b>{r["data-points"]} 分</b>{r.div.decode_contents()}</li>'
                             for r in points)
            detail = "<ol>" + detail + "</ol>" + q.select_one(".pitfall").decode_contents()
            if "-S" in q["data-id"]:
                detail = (q.select_one(".stem").decode_contents() + '<details><summary>查看精讲</summary>'
                          + q.select_one(".solution").decode_contents() + detail + "</details>")
            else:
                detail = '<p class="tip">' + MECHANICS[q["data-id"]] + '</p>' + detail
            questions.append(dict(id=q["data-id"], title=q.h1.get_text(), points=int(q["data-score"]),
                                  detail=compact(detail)))
        yield dict(id="M" + code, subject="M", questions=questions)


def extract(base):
    hub = base / "W6_10_HIT_Finals_Command_Center/00_哈工大期末12天总控冲刺台.html"
    source = BeautifulSoup(hub.read_text("utf8"), "html.parser")
    original = json.loads(source.find(id="data").string,
                          object_hook=lambda obj: {k: v for k, v in obj.items() if k != "search"})
    data = {k: original[k] for k in ("days", "cards", "formulas")}
    for key, count in (("cards", 100), ("formulas", 107)):
        require(len(data[key]) == len({item["id"] for item in data[key]}) == count, key)
    expected = [(date(2026, 12, 27) + timedelta(days=i)).isoformat() for i in range(12)]
    require([d["date"] for d in data["days"]] == expected, "Unexpected exam calendar")
    for day in data["days"]:
        for task in day["tasks"]:
            # External file paths in the source schedule are unavailable on client devices.
            links = task.pop("links")
            for subject in "MP":
                if any(link.startswith(subject.lower() + "de-") for link in links):
                    task["papers"] = [subject + code for code in "DE"
                                      if code in task["title"]] or [subject + "D", subject + "E"]

    m = base / "W6_2_Mechanics_Final_DE"
    p = base / "W6_3_Physics_Final_DE"
    data.update(study_notes(
        (m / "03_理论力学F_考前72小时黄金公式与速判决策树.md").read_text("utf8"),
        (p / "03_大学物理B2_考前72小时公式常数与25大陷阱卡.md").read_text("utf8")))
    # Resolve the command center's two D/E references at import time, never at runtime.
    data["papers"] = [
        *mechanics_papers(m / "04_理论力学F_模拟DE与考前72h离线冲刺站.html"),
        *physics_papers(p / "04_大学物理B2_模拟DE与考前72h离线冲刺站.html"),
    ]
    for paper in data["papers"]:
        questions = paper["questions"]
        require(len(questions) == (8 if paper["subject"] == "M" else 19), paper["id"])
        require(sum(q["points"] for q in questions) == 100, paper["id"])
    for group in ("cards", "formulas", "decisions", "traps", "constants"):
        for item in data[group]:
            for key, value in item.items():
                if isinstance(value, str):
                    item[key] = compact(value)
            if "options" in item:
                item["options"] = [compact(s) for s in item["options"]]
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    require(not re.search(r"拉格朗日|电磁学|<script|<button|<img|<iframe|<foreignObject"
                          r"|base64,|\son\w+=|\s(?:src|href)=", text, re.I), "Unexpected content")
    return ("window.FINALS_DATA = " + text + ";\n").encode()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("wave6", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    payload = extract(args.wave6)
    require(len(payload) < 1_900_000, "Not enough room for the UI")
    if args.check:
        require(DEST.read_bytes() == payload, "Stale data.js")
    else:
        DEST.write_bytes(payload)
    print(f"{DEST.name}: {len(payload):,} bytes")
