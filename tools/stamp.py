"""Give every <script src="js/NAME.js"> in index.html a ?v=<hash of the file>, so browsers fetch a changed file at once.
Run after editing anything in js/:   python3 tools/stamp.py"""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
page = root / 'index.html'
html = page.read_text(encoding='utf-8')
def tag(m):
    name = m.group(1)
    v = hashlib.sha1((root / 'js' / (name + '.js')).read_bytes()).hexdigest()[:10]
    return f'<script src="js/{name}.js?v={v}"></script>'
new = re.sub(r'<script src="js/([\w-]+)\.js(?:\?v=\w+)?"></script>', tag, html)
if new != html:
    page.write_text(new, encoding='utf-8'); print('index.html: script versions updated')
else:
    print('index.html: already up to date')
