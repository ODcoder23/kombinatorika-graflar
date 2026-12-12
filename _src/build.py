"""_src/pages/*.html shablonlaridan mustaqil sahifalar yig'adi.
Natija: sahifalar/<slug>/index.html (har biri GitHub Pages uchun alohida repo bo'la oladi)."""
import pathlib, re

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent
base = (SRC / "base.css").read_text(encoding="utf-8")
lib = (SRC / "lib.js").read_text(encoding="utf-8")

HEAD = """<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Serif:ital,wght@0,600;1,400&display=swap" rel="stylesheet">"""

for f in sorted((SRC / "pages").glob("*.html")):
    t = f.read_text(encoding="utf-8")
    t = t.replace("<!--HEAD-->", HEAD).replace("/*BASE*/", base).replace("/*LIB*/", lib)
    slug = f.stem
    d = OUT / slug
    d.mkdir(exist_ok=True)
    (d / "index.html").write_text(t, encoding="utf-8")
    title = re.search(r"<title>(.*?)</title>", t).group(1)
    print(f"{slug:32s} {len(t):7d}  {title}")

# Bosh sahifa (hub): barcha laboratoriyalar ro'yxati
TOPICS = [
    ("Kombinatorika", [
        (1, "toplamlar-venn", "To'plamlar va ular ustida amallar", "Uch to'plamli Venn diagrammasi, ifoda tahlilchisi, kiritish–chiqarish formulasi, De Morgan qonunlari."),
        (2, "parol-kombinatorika", "Kombinatorikaning asosiy qoidalari", "Parollar soni: qo'shish va ko'paytirish qoidalari, entropiya va buzish vaqti."),
        (3, "lotereya-ehtimoli", "Kombinatorika elementlari", "O'rinlashtirish, o'rin almashtirish, guruhlash; lotereya, gipergeometrik taqsimot va Monte-Karlo."),
        (4, "anagramma-takroriy", "Takroriy guruhlashlar", "Multito'plam o'rin almashtirishlari, anagrammalar, leksikografik tartib, yulduz va tayoqchalar."),
        (5, "paskal-uchburchagi", "Paskal uchburchagi va Nyuton binomi", "Interaktiv uchburchak, qoldiq bo'yicha naqshlar, xokkey tayoqchasi, panjara yo'llari."),
        (6, "backtracking-generator", "Kombinatorik algoritmlar", "Backtracking bilan generatsiya: rekursiya daraxti animatsiyasi, 6 ta rejim."),
        (7, "fibonachchi-binet", "Hosil qiluvchi funksiyalar", "Rekurrent munosabat → hosil qiluvchi funksiya → Binet formulasi; oltin spiral."),
    ]),
    ("Graflar nazariyasi", [
        (8, "graf-darajalari", "Graflar nazariyasiga kirish", "Graf muharriri, qo'l berib ko'rishish lemmasi, Kyonigsberg, Havel–Hakimi."),
        (9, "qoshnilik-matritsasi", "Graflarni ifodalash", "Qo'shnilik va insidentlik matritsalari, Aᵏ va marshrutlar, xarakteristik ko'phad."),
        (10, "eyler-gamilton", "Eyler va Gamilton sikllari", "Fleury algoritmi, Gamilton backtracking, Dirak va Ore shartlari, to'ldiruvchi graf."),
        (11, "ostov-daraxti", "Daraxtlar va ostov daraxti", "Kruskal va Prim animatsiyasi, Kirxgof teoremasi, Keli formulasi."),
        (12, "dfs-labirint", "Chuqurlik bo'yicha qidiruv (DFS)", "DFS bilan labirint yaratish va yechish, stek holati, BFS bilan taqqoslash."),
        (13, "bfs-eng-qisqa-yol", "Kenglik bo'yicha qidiruv (BFS)", "To'lqin bo'yicha masofalar, navbat, qatlamlar va eng qisqa yo'llar soni."),
        (14, "deykstra-marshrut", "Deykstra algoritmi", "Vaznli graf, relaksatsiya, ustuvor navbat, Bellman–Ford bilan tekshirish."),
        (15, "digraf-topologik", "Yo'naltirilgan graflar", "KBK va kondensatsiya, Kahn topologik tartibi, Redei teoremasi, de Breyn qulfi."),
    ]),
]
items = ""
for part, rows in TOPICS:
    items += f'<h3 class="part">{part}</h3>\n<div class="hub">\n'
    for n, slug, topic, desc in rows:
        title = re.search(r"<title>(.*?)</title>", (OUT / slug / "index.html").read_text(encoding="utf-8")).group(1)
        items += f'<a class="card lab" href="{slug}/index.html"><span class="num">{n}-mavzu · {topic}</span><span class="t">{title}</span><span class="d">{desc}</span><span class="go">Ochish →</span></a>\n'
    items += "</div>\n"
hub = (SRC / "hub.html").read_text(encoding="utf-8").replace("<!--HEAD-->", HEAD).replace("/*BASE*/", base).replace("<!--LIST-->", items)
(OUT / "index.html").write_text(hub, encoding="utf-8")
print("index.html (bosh sahifa)", len(hub))
