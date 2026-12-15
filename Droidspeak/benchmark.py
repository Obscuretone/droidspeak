"""Count the entries used for the Droidspeak 0.4 vocabulary benchmark.
Run python3 benchmark.py /path/to/klingon-assistant-data
The script reads local files. No internet access is required.
Use https://github.com/De7vID/klingon-assistant-data/tree/0f6018ece74a3f5a4b61ddcd4c7a28b010bb7fd0
from the 2026.07.24b release of the boQwI' database. See the manual, section 11.
"""
from pathlib import Path
import sys
import re
import xml.etree.ElementTree as ET

def report(folder):
    rows = []
    for n in range(1, 26):
        source, = folder.glob(f"mem-{n:02d}-*.xml")
        for table in ET.fromstring("<root>" + source.read_text(encoding="utf-8") + "</root>").iter("table"):
            if table.get("name") != "mem":
                continue
            record = {el.get('name'): el.text or '' for el in table.findall("column")}
            rows.append((record["entry_name"], record["part_of_speech"]))
    sentences = [(k,pos) for k,pos in rows if re.match(r'sen\b', pos)]
    remainder = [(k,pos) for k,pos in rows if not re.match(r'sen\b',pos)]
    lexical = [k for k,pos in remainder if not re.search(r'\b(pref|suff)\b',pos)
               and not re.search(r'^-|-$',k)]
    single = [k for k in lexical if not re.search(r'\s',k)]
    print("Records",len(rows))
    print("Sentences excluded",len(sentences))
    print("Bound forms excluded",len(remainder)-len(lexical))
    print("Lexical entries",len(lexical))
    print("Multiword entries",len(lexical)-len(single))
    print("Single-word entries",len(single))
    print("Distinct normalized single-word spellings",len({k.rstrip('.!?') for k in single}))

if __name__ == '__main__':
    report(Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd())
