"""Explicit subject evidence first. Never classify sensitive interests by venue."""
import re

RULES = {
    "art": r"展[覽览]|[畫画]展|巡[迴回]展|展板|藝術展|作品展|攝影展|exhibition|inc4sc4\b|人物畫|art print",
    "design": r"[設设][計计](?!師致謝)|\bdesign(?:ers?)?\b|平面排版|typography|letterpress",
    "architecture": r"建[築筑]|architecture|architectural|urban planning|城市規劃",
    "tech": r"科技|創科|人工智[能慧]|[機机]械人|\bAI\b|[編编]程|網絡安全|網安|robotics|\btech(nology)?\b|cybersecurity",
    "startup": r"[創创][業业]|初創|初创|start-?up[s]?\b|entrepreneur",
    "workshop": r"工作坊|研[習习]班|[課课]程|培[訓训]班|[講讲]座|workshop|masterclass|inc4sc14\b",
    "film": r"放映|[電电]影|\bfilms?\b|Omnimax|cinema|inc4sc5\b",
    "music": r"音[樂乐]|演唱[會会]|交響|合唱|管弦|[鋼钢]琴|music|concert|inc4sc(?:1|9)\b",
    "show": r"舞[劇剧]|[戲戏粵粤歌話话][劇剧]|演出|舞蹈|theatre|opera\b|dance\b|multi-arts|inc4sc[2367]\b",
    "heritage": r"文物|文化遺產|非遺|非遗|古[蹟迹]|[歷历]史|傳統文化|heritage|history\b",
    "outdoor": r"[戶户]外|露天|outdoor|行山|自然生態|觀鳥|hiking|nature walk",
    "walk": r"城市漫[遊游]|[導导][賞赏][團团]|city walk|walking tour|[遊游]街",
    "food": r"美食|烹[飪饪]|cooking|food & drinks|飲食文化|品茶",
    "social": r"社交聚[會会]|交流[會会]|meetup|networking|social drinking|商務配對|識朋友|聚腳|聯誼",
    "language": r"[語语]言交流|[語语]言交[換换]|language exchange|練口語|語伴|语伴",
    "market": r"市集|快[閃闪]|pop[- ]?up\b|(?:winter|craft|flea|artisan) market",
    "sports": r"[運运][動动][會会]|健身|瑜伽|馬拉松|足球|太極|yoga|wellness|\bsports?\b|marathon",
    "festival": r"[節节][慶庆]|嘉年[華华]|藝術節|音樂節|festival\b|carnival|ComplexCon",
    "family": r"[親亲]子|[兒儿]童|小朋友|一家大細|[闔合]家|family|children|kids\b",
    "friendly": r"LGBTQ?\+?[- ]?(?:友善|friendly)",
}

def classify(e):
    name = " ".join(filter(None,[e["title"],e.get("title_en"),e.get("category_evidence")]))
    desc = " ".join(filter(None,[e.get("description"),e.get("description_en")]))
    tags = [k for k,pattern in RULES.items() if re.search(pattern,name,re.I)]
    # Use specific phrases in descriptions, avoiding credits for e.g. stage design.
    for key,pattern in {
        "design":r"設計展覽|设计展览|設計工作坊|design exhibition|graphic design workshop",
        "architecture":r"建築導賞|建築歷史|architectural heritage",
        "social":r"建立人脈|拓展人脈|networking session|識新朋友",
        "language":r"語言交換|语言交换|language exchange",
        "tech":r"人工智[能慧]|生成式AI|artificial intelligence",
    }.items():
        if key not in tags and re.search(pattern,desc,re.I):
            tags.append(key)
    if "language" in tags and "social" not in tags:
        tags.append("social")
    if e.get("source_name")=="DPO":
        tags = ["tech"]+[t for t in tags if t!="tech"]
    if "Hong Kong Design Centre" in (e.get("organizer") or "") and "design" not in tags and "art" in tags:
        tags.append("design")
    if re.search(r"博物[館馆]|\bmuseum\b",name+" "+e.get("venue",""),re.I):
        tags.append("museum")
    context=name+" "+desc+ " "+" ".join(e.get("aliases",[]))+" "+" ".join(e.get("tags",[]))
    explicit=r"(?<![a-zA-Z])LGBT(?:QIA|Q|I)?\+?(?![A-Z+]|[- ]?(?:友善|friendly))|\b(?:queer|gay|lesbian|bisexual|transgender|non.binary)\b|WednesGay|同志(?:影展|[電电]影|文化|社群|遊行|游行)|酷[兒儿]|性[別别]多元|同性[戀恋]|性小[眾众]|性少[數数]|(?:hong kong|gay|queer) pride (?:march|parade|festival)"
    if re.search(explicit,context,re.I) and not re.search(r"\b(?:gay street|gaylord)\b",name,re.I):
        tags.append("lgbtq")
    if re.search(r"\b(?:queer book club|book club|WednesGay|gay exclusive dinner|peer support)\b",name,re.I):
        tags.append("social")
    for label,key in {"运动":"sports","展览":"art","科技":"tech","技术":"tech","社交":"social","音乐":"music","创业":"startup","美食":"food","亲子":"family"}.items():
        if label in e.get("tags",[]):
            tags.append(key)
    if re.search(r"\b(?:lecture|seminar|drink & draw|art jamming)\b",name,re.I):
        tags.append("workshop")
    return list(dict.fromkeys(tags)) or ["other"]
