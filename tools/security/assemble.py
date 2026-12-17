"""Validate the actual Pages content and optionally create a clean release directory."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import argparse
import json
import re
import shutil

ROOT = Path(__file__).resolve().parents[2]
LIST = Path(__file__).with_name('release-files.txt')
ORIGIN = 'https://deveshbinwal.com'
SCRIPTS = {'assets/site.js', 'assets/gallery.js', 'assets/home.js'}
EXT = {'.html', '.ico', '.png', '.jpg', '.jpeg', '.svg', '.webp', '.gif', '.woff2',
       '.js', '.css', '.mp4', '.webm', '.txt', '.xml'}
POLICY = set("""default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' https://dcbinwal.goatcounter.com/count; font-src 'self'; media-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action mailto:; frame-src 'none'; worker-src 'none'; upgrade-insecure-requests""".split('; '))


def require(condition, message):
    if not condition:
        raise SystemExit(message)


class Page(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.file = file
        self.policy = False
        self.ids = set()
        self.links = []
        self.scripts = []
        self.privacy = False
        self.referrer = False
        self.feed((ROOT / file).read_text(encoding='utf8'))
        self.close()
        require(self.policy and self.referrer, f'{file}: missing browser protection')
        if file != 'awards.html':
            require(self.privacy, f'{file}: privacy link missing')
            require('assets/site.js' in self.scripts, f'{file}: site script missing')

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        require(not any(k.startswith('on') or k == 'style' for k in a), f'{self.file}: inline code')
        if 'id' in a:
            require(a['id'] not in self.ids, f'{self.file}: duplicate id')
            self.ids.add(a['id'])
        if tag == 'meta':
            if a.get('http-equiv', '').lower() == 'content-security-policy':
                require(set(a['content'].split('; ')) == POLICY, f'{self.file}: policy changed')
                self.policy = True
            if a.get('name') == 'referrer':
                self.referrer = a.get('content') == 'strict-origin-when-cross-origin'
        if tag == 'script':
            require(self.policy, f'{self.file}: script before policy')
            if 'src' in a:
                source = a['src'].split('?')[0]
                require(source in SCRIPTS, f'{self.file}: unapproved script')
                self.scripts.append(source)
            else:
                require(a.get('type') == 'application/ld+json', f'{self.file}: inline script')
        if tag == 'form':
            require(self.file == 'contact.html' and a.get('action','').startswith('mailto:'), 'Check form destination')
        require(tag not in {'style','iframe','object','embed','base'}, f'{self.file}: unexpected element')
        for key in ('src','href','poster'):
            if key not in a:
                continue
            value = a[key]
            if value == 'contact.html#privacy':
                self.privacy = True
            u = urlsplit(value)
            if u.scheme or u.netloc:
                require(u.scheme in ('https','mailto') and tag in ('a','link'), f'{self.file}: unexpected external resource')
            else:
                target = (unquote(u.path).lstrip('/') or 'index.html') if u.path else self.file
                self.links.append((target, unquote(u.fragment)))


def build(out):
    items = LIST.read_text(encoding='utf8').splitlines()
    files = {}
    for src in items:
        p = ROOT / src
        target = src.removeprefix('static/')
        require(p.is_file() and p.resolve().is_relative_to(ROOT) and not p.is_symlink()
                and p.relative_to(ROOT).as_posix() == src and '..' not in p.parts
                and target not in files and not src.startswith(('assets/docs/', 'tools/', '.git'))
                and (p.suffix.lower() in EXT or src in {'.nojekyll','CNAME'})
                and (p.suffix != '.js' or src in SCRIPTS), f'Unapproved or missing file: {src}')
        files[target] = p
    require(files['CNAME'].read_text().strip() == 'deveshbinwal.com', 'Check domain')
    require(not any(f.endswith('.pdf') for f in files), 'Unexpected document')
    pages = {f:Page(f) for f in files if f.endswith('.html')}
    for f, page in pages.items():
        for target, anchor in page.links:
            require(target in files, f'{f}: missing local asset or page {target}')
            if anchor and target in pages:
                require(anchor in pages[target].ids, f'{f}: missing anchor on {target}')
        for data in re.findall(r'<script type="application/ld\+json">(.*?)</script>', files[f].read_text(encoding='utf8'), re.S):
            json.loads(data)
    for f in files:
        if f.endswith('.css'):
            style = files[f].read_text(encoding='utf8')
            require('@import' not in style, 'Unexpected CSS import')
            for asset in re.findall(r'url\([\'"]?([^\'")]+)', style):
                require((Path(f).parent / asset).as_posix() in files, 'Missing CSS asset')
    if out:
        out.mkdir(parents=True, exist_ok=False)
        for name, path in files.items():
            dest = out / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path, dest)
    print(f'Validated {len(files)} release files and {sum(len(p.links) for p in pages.values())} local references.')


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--out', type=Path, help='New directory for this release')
    build(cli.parse_args().out)
