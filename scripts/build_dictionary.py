"""Make content/dictionary.json from the official CC0 LOD data: one entry per line.

usage: python3 scripts/build_dictionary.py <new_lod-art.xml>
l lemma, p part of speech, f other forms seen in LOD, t translations, x short example sentences
"""
import json, re, sys
import xml.etree.ElementTree as ET

LANGS = ("fr", "en", "pt", "de")
def sentence(ex):
    out = ""
    for w in (x.text or "" for x in ex.find("text")):
        out += w if not out or out.endswith(("'", "(", "„")) or re.fullmatch(r"[,.!?;:)“…]+", w) else " " + w
    return out.strip()

entries, words = [], set()
for _, e in ET.iterparse(sys.argv[1]):
    if e.tag != "entry":
        continue
    lem = e.find("lemma")
    forms, exs, tr = set(), [], {k: [] for k in LANGS}
    if lem.get("nRuleForm"):
        forms.add(lem.get("nRuleForm"))
    for tag in ("pastParticiple", "form", "inflectedHeadword"):
        forms.update(t for x in e.iter(tag) for t in (x.text or "").split())
    for m in e.iter("meaning"):
        for t in m.findall("targetLanguage"):
            if t.get("lang") in tr:
                tr[t.get("lang")] += [x.text for x in t.findall("translation") if x.text and x.text not in tr[t.get("lang")]]
        exs += [sentence(x) for x in m.iter("example") if x.find("text") is not None]
    for s in [lem.text, *forms, *exs]:
        words.update(re.findall(r"[^\W\d_]+", s.lower()))
    good = sorted((x for x in exs if 3 <= len(x.split()) <= 10), key=len)
    p = e.find(".//partOfSpeech")
    entries.append({"l": lem.text, "p": (p.text or "") + (f" {p.get('gen')}" if p.get("gen") else "") if p is not None else "",
                    "f": sorted(forms - {lem.text}), "t": {k: v[:4] for k, v in tr.items() if v}, "x": good[-2:]})
    e.clear()
known = words - {w for d in entries for s in [d["l"], *d["f"], *d["x"]] for w in re.findall(r"[^\W\d_]+", s.lower())}
entries.append({"l": "", "p": "", "f": sorted(known), "t": {}, "x": []})  # words seen only in longer examples
with open("content/dictionary.json", "w", encoding="utf8") as f:
    f.write("[\n" + ",\n".join(json.dumps(d, ensure_ascii=False, separators=(",", ":")) for d in entries) + "\n]\n")
print(len(entries) - 1, "entries,", len(words), "word forms")
