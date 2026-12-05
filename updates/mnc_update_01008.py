#!/usr/bin/env python3
"""MNC Creative Suite v0.10.08 incremental installer.
Run from 47-mnc-tcg: python3.11 mnc_update_01008.py --run
Requires local v0.10.07. Does not write existing projects, assets or backups.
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

VERSION = '0.10.08'
BASE = '0.10.07'
COMMIT = '6b5c62a06e5c338ff88bc75e0e727e6a2194299b'
SOURCE = f'https://raw.githubusercontent.com/flarnrules/mnc-creative-suite/{COMMIT}/studio/'
MODULES = {
    'front-layout.js': ('3abf1f8f0e58c3a236b3fdb59d92192a86b2407a', 'd1b2e2bf59879b026c72c7ff4ff9ca47c51ea4d0', 49279),
    'layout-design.js': ('29f367eb55270b7df6b409b8e6b055b4c83cf8bc', '55340df23c76d3534022d9816be258e7dde1be9e', 16949),
    'layout-designer.js': ('f060846005d2786f152e115fffbee6c8ac35fc15', '98dac354d0609710639b9f0e736324cb291e0793', 106012),
    'type-design.js': ('44fba2a66e5d1c216095debbaa1bd35e7a7eb41d', 'eb47f22c243df01a1c2fa8d5430d80f4568e1d9f', 7711),
}

def blob_sha(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode('ascii') + data).hexdigest()

def fetch(name, sha, size):
    request = urllib.request.Request(SOURCE + name, headers={'User-Agent': 'MNC-local-updater/0.10.08'})
    with urllib.request.urlopen(request, timeout=45) as response:
        data = response.read(size + 1)
    if len(data) != size or blob_sha(data) != sha:
        raise RuntimeError('Integrity check failed: ' + name)
    return data

def updated_html(html):
    if BASE not in html or 'collectionOrganizer' not in html or 'movie-data-local.js' not in html:
        raise RuntimeError('Expected the local v0.10.07 build.')
    for name in ('workspace-home.js', 'binder-fit.js'):
        if name not in html:
            raise RuntimeError('Expected workspace module: ' + name)
    html = html.replace(BASE, VERSION)
    for name in MODULES:
        pattern = r'src="' + re.escape(name) + r'(?:\?[^"]*)?"'
        html, count = re.subn(pattern, f'src="{name}?v={VERSION}"', html)
        if count != 1:
            raise RuntimeError('Expected exactly one HTML reference to ' + name)
    return html

def install(root):
    releases = root / '.mnc' / 'releases'
    source = releases / BASE
    target = releases / VERSION
    launcher = root / 'mnc_01008.py'
    previous = root / 'mnc_01007.py'
    if target.exists() or launcher.exists():
        if target.is_dir() and launcher.is_file() and (target / 'mnc-release.json').is_file():
            meta = json.loads((target / 'mnc-release.json').read_text(encoding='utf-8'))
            if meta.get('sourceCommit') == COMMIT and meta.get('version') == VERSION and all(
                (target / 'studio' / name).is_file() and blob_sha((target / 'studio' / name).read_bytes()) == entry[1]
                for name, entry in MODULES.items()
            ):
                print('v0.10.08 is already installed.', flush=True)
                return launcher
        raise RuntimeError('Partial or conflicting v0.10.08 installation exists. No files changed.')
    if not (source / 'studio' / 'index.html').is_file() or not previous.is_file() or not (root / 'mnc.py').is_file():
        raise RuntimeError('Run from 47-mnc-tcg with local v0.10.07 installed.')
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
    with tempfile.TemporaryDirectory(prefix='mnc-01008-', dir=releases) as tmp:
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
        (stage / 'README.md').write_text('MNC v0.10.08 — Project Home, print batches, Back Designer effects and guarded binder fit. Launch mnc_01008.py. Private local resources retained; do not publish the local release.\n', encoding='utf-8')
        stage.rename(target)
        try:
            with launcher.open('x', encoding='utf-8') as out:
                out.write(launch)
        except Exception:
            shutil.rmtree(target)
            raise
    print('Installed v0.10.08. Existing projects, assets, backups and older releases untouched.', flush=True)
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
