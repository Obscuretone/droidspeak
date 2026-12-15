"""Build the seven static files for the HTTPS site."""
from pathlib import Path
import shutil
root=Path(__file__).resolve().parents[1]
app=root/'Listen'
dest=root/'public'
dest.mkdir(exist_ok=True)
page=(app/'index.html').read_text().replace('href="lab"', 'href="lab.html"')
page=page.replace('href="lab#', 'href="lab.html#')
(dest/'index.html').write_text(page)
for clip in ['voices','workshop','moods','dialogue']:
    shutil.copyfile(app/(clip+'.mp3'),dest/(clip+'.mp3'))
lab=(root/'Droidspeak'/'Droidspeak.html').read_text()
(dest/'lab.html').write_text(lab.replace('href="Droidspeak.pdf"', 'href="spec.pdf"'))
shutil.copyfile(root/'Droidspeak'/'Droidspeak.pdf',dest/'spec.pdf')
