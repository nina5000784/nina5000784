"""Rebuild content/lod.json and content/audio from the official CC0 LOD data.

usage: python3 -I scripts/build_content.py <new_lod-art.xml> <iwwersiicht.csv>
Both files come from data.public.lu. Fails if a word, translation, sentence or
recording is missing: nothing is filled in by hand.
"""
import csv, json, pathlib, sys, urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor

root = pathlib.Path(__file__).resolve().parent.parent
spec = json.loads((root / "content/lessons.json").read_text())
sentences = [s["lb"] for l in spec["lessons"] for s in l["sentences"]] + [s["lb"] for s in spec["speaking"] + spec["listening"]]
wanted = [w for l in spec["lessons"] for w in l["words"]]
# Only the female-voice set is CC0; the male-voice set is CC BY-NC.
female = {}
for r in csv.DictReader(open(sys.argv[2], encoding="utf-8-sig"), delimiter="\t"):
    if r["voice"] == "Fraestëmm" and r["text"] in sentences:
        female.setdefault(r["text"], r)
missing = [s for s in sentences if s not in female]
assert not missing, f"no CC0 recording for {missing}"

out, jobs, found = [], [], set()
for e in ET.parse(sys.argv[1]).getroot().iter("entry"):
    for m in e.iter("meaning"):
        if m.get("id") not in wanted:
            continue
        tr = {t.get("lang"): " / ".join(x.text for x in t.findall("translation")[:2]) for t in m.findall("targetLanguage")}
        assert all(tr.get(k) for k in ("fr", "en", "pt", "de")), (m.get("id"), tr)
        eid = e.get("id")
        out.append(dict(id=m.get("id"), kind="word", lb="".join(e.find("lemma").itertext()), ipa=e.findtext("ipa"),
                        translations={k: tr[k] for k in ("fr", "en", "pt", "de")}, source="LOD (CC0)",
                        source_url=f"https://lod.lu/artikel/{eid}", audio=eid.lower()))
        jobs.append((eid.lower(), f"https://lod.lu/uploads/{{}}/{eid.lower()}"))
        found.add(m.get("id"))
assert found == set(wanted), set(wanted) - found
for text, r in female.items():
    x = r["example_id"]
    out.append(dict(id=x, kind="sentence", lb=text, ipa=None, translations={}, source="LOD (CC0)",
                    source_url=f"https://lod.lu/artikel/{r['entry_id']}", audio=x))
    jobs.append((x, f"https://lod.lu/uploads/examples/{{}}/{x[:2]}/{x}"))

def fetch(job):
    name, url = job
    for d, ext, magic in (("OGG", "ogg", b"OggS"), ("AAC", "m4a", b"ftyp")):
        p = root / f"content/audio/{name}.{ext}"
        if not p.exists():
            req = urllib.request.Request(f"{url.format(d)}.{ext}", headers={"User-Agent": "content-build"})
            data = urllib.request.urlopen(req, timeout=30).read()
            # Some LOD ".m4a" files are raw ADTS AAC streams; the seed script serves each with its real type.
            assert magic in data[:16] or (ext == "m4a" and data[0] == 0xFF and data[1] & 0xF6 == 0xF0), (name, data[:16])
            p.write_bytes(data)
with ThreadPoolExecutor(4) as ex:
    list(ex.map(fetch, jobs))
(root / "content/lod.json").write_text(json.dumps(sorted(out, key=lambda x: (x["kind"], x["id"])), ensure_ascii=False, indent=1) + "\n")
print(len(out), "texts,", len(jobs), "recordings")
