#!/usr/bin/env python3
"""MNC Creative Suite v0.10.07 incremental installer.
Run from 47-mnc-tcg: python3.11 mnc_update_01007.py --run
Requires local v0.10.06. Does not write existing projects, assets or backups.
"""
from pathlib import Path
import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request

VERSION = '0.10.07'
BASE = '0.10.06'
COMMIT = '9919003f15c69da3f82703f82b3f3627f53615f3'
SOURCE = f'https://raw.githubusercontent.com/flarnrules/mnc-creative-suite/{COMMIT}/studio/'
MODULES = {
    'back-model.js': ('8f14603f9ee0190301e1fd9597c209b16d542c00', 'c598bb7bbcb38f4d889c5fa493b6cd56a9917710', 6626),
    'back-render.js': ('9d57bb3a2f9bb445d799ca801d2a75a4bb368072', '9df7fe03dbfc4bfc3b11c5c73212f0d7ea329b74', 8919),
    'back-studio.js': ('510393adccf6d83a70a6aebaf2290d791d9b81f6', '0af0be11f448ddb340552e92f2ddac05140b9501', 21562),
    'back-studio.css': ('8f56d941962a51a1638afc7951ddfb213ca0f01d', '6c86c0298575a7ef98f6ab6a1ff1f1dcfc0da143', 2625),
    'set-model.js': ('17c84872bc8fa064d857fe019868ab2dcde2553d', 'b9b44b12c2ef8146380cba1bdb9c17eae8c07971', 7721),
    'workspace-home.js': (None, 'e6182fd775378d1e163dc8777c52893bca612f38', 12594),
    'workspace-home.css': (None, '226eb278e02dc156a4a7e15934768d3437ae3556', 2661),
    'binder-fit.js': (None, '018ed33bc7fb5c982000c000e248add8765e0d51', 6548),
    'binder-fit.css': (None, 'e19133042a2454f4a0d890c29b318de96bcc49ea', 2832),
}

def blob_sha(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode('ascii') + data).hexdigest()

def fetch(name, sha, size):
    request = urllib.request.Request(SOURCE + name, headers={'User-Agent': 'MNC-local-updater/0.10.07'})
    with urllib.request.urlopen(request, timeout=45) as response:
        data = response.read(size + 1)
    if len(data) != size or blob_sha(data) != sha:
        raise RuntimeError('Integrity check failed: ' + name)
    return data

def updated_html(html):
    if BASE not in html or 'collectionOrganizer' not in html or 'movie-data-local.js' not in html:
        raise RuntimeError('Expected the local v0.10.06 build with Collection Organizer and private movie data.')
    for required in ('id="backLayerEditor"', 'id="backLayerList"', 'id="backLayerOutline"', 'id="suiteTabs"', 'id="projectManager"'):
        if required not in html:
            raise RuntimeError('Expected local interface anchor missing: ' + required)
    for tag in ('</head>', '</body>'):
        if html.count(tag) != 1:
            raise RuntimeError('Unexpected local HTML structure: ' + tag)
    for name in ('workspace-home.js', 'binder-fit.js', 'workspace-home.css', 'binder-fit.css'):
        if name in html:
            raise RuntimeError('Conflicting existing workspace module: ' + name)
    html = html.replace(BASE, VERSION)
    for name in ('back-model.js', 'back-render.js', 'back-studio.js', 'set-model.js', 'back-studio.css'):
        attr = 'href' if name.endswith('.css') else 'src'
        pattern = attr + '="' + re.escape(name) + r'(?:\?[^"]*)?"'
        html, count = re.subn(pattern, f'{attr}="{name}?v={VERSION}"', html)
        if count != 1:
            raise RuntimeError('Expected exactly one HTML reference to ' + name)
    html = html.replace('</head>', '<link rel="stylesheet" href="workspace-home.css?v=0.10.07"><link rel="stylesheet" href="binder-fit.css?v=0.10.07"></head>', 1)
    return html.replace('</body>', '<script src="workspace-home.js?v=0.10.07"></script><script src="binder-fit.js?v=0.10.07"></script></body>', 1)

def install(root):
    releases = root / '.mnc' / 'releases'
    source = releases / BASE
    target = releases / VERSION
    launcher = root / 'mnc_01007.py'
    previous = root / 'mnc_01006.py'
    if target.exists() or launcher.exists():
        if target.is_dir() and launcher.is_file() and (target / 'mnc-release.json').is_file():
            meta = json.loads((target / 'mnc-release.json').read_text(encoding='utf-8'))
            if meta.get('sourceCommit') == COMMIT and meta.get('version') == VERSION and all(
                (target / 'studio' / name).is_file() and blob_sha((target / 'studio' / name).read_bytes()) == entry[1]
                for name, entry in MODULES.items()
            ):
                print('v0.10.07 is already installed.', flush=True)
                return launcher
        raise RuntimeError('Partial or conflicting v0.10.07 installation exists. No files changed.')
    if not (source / 'studio' / 'index.html').is_file() or not previous.is_file() or not (root / 'mnc.py').is_file():
        raise RuntimeError('Run from 47-mnc-tcg with local v0.10.06 installed.')
    for name, (old, _, __) in MODULES.items():
        path = source / 'studio' / name
        if old is None:
            if path.exists():
                raise RuntimeError('Unexpected pre-existing module: ' + name)
        elif not path.is_file() or blob_sha(path.read_bytes().replace(b'\r\n', b'\n')) != old:
            raise RuntimeError(name + ' differs from the expected source. No files changed.')
    html = updated_html((source / 'studio' / 'index.html').read_text(encoding='utf-8'))
    launch = previous.read_text(encoding='utf-8')
    anchor = "VERSION='" + BASE + "'"
    if launch.count(anchor) != 1:
        raise RuntimeError('Unexpected launcher version. No files changed.')
    launch = launch.replace(anchor, "VERSION='" + VERSION + "'", 1).replace('Local MNC ' + BASE + ' launcher', 'Local MNC ' + VERSION + ' launcher')
    compile(launch, str(launcher), 'exec')
    replacements = {}
    for name, (_, sha, size) in MODULES.items():
        replacements[name] = fetch(name, sha, size)
        print('Verified ' + name, flush=True)
    with tempfile.TemporaryDirectory(prefix='mnc-01007-', dir=releases) as tmp:
        stage = Path(tmp) / 'release'
        shutil.copytree(source, stage)
        for name, data in replacements.items():
            (stage / 'studio' / name).write_bytes(data)
        (stage / 'studio' / 'index.html').write_text(html, encoding='utf-8')
        node = shutil.which('node')
        if node:
            for name in MODULES:
                if name.endswith('.js'):
                    subprocess.run([node, '--check', str(stage / 'studio' / name)], check=True)
        meta = json.loads((stage / 'mnc-release.json').read_text(encoding='utf-8'))
        meta.update(version=VERSION, previousVersion=BASE, sourceCommit=COMMIT, localOnly=True)
        (stage / 'mnc-release.json').write_text(json.dumps(meta, indent=2) + '\n', encoding='utf-8')
        (stage / 'README.md').write_text('MNC v0.10.07 — Project Home, print batches, Back Designer effects and guarded binder fit. Launch mnc_01007.py. Private local resources retained; do not publish the local release.\n', encoding='utf-8')
        stage.rename(target)
        try:
            with launcher.open('x', encoding='utf-8') as out:
                out.write(launch)
        except Exception:
            shutil.rmtree(target)
            raise
    print('Installed v0.10.07. Existing projects, assets, backups and older releases untouched.', flush=True)
    return launcher

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path.cwd())
    parser.add_argument('--run', action='store_true')
    args = parser.parse_args()
    try:
        launcher = install(args.root.resolve())
        if args.run:
            raise SystemExit(subprocess.call([sys.executable, str(launcher)], cwd=launcher.parent))
        print('Launch:', sys.executable, launcher.name, flush=True)
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as exc:
        parser.exit(1, 'Update stopped safely: ' + str(exc) + '\n')

if __name__ == '__main__':
    main()
