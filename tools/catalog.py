"""Build the static Supply Station catalogue from reviewed local packages."""
import argparse
from datetime import datetime
import hashlib
import io
import json
import re
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
TYPES = {'expedition': ('expeditions', {'.zip', '.atlasexpedition'}),
         'music': ('music', {'.zip', '.atlasradio'}),
         'theme': ('themes', {'.atlastheme', '.json'})}
LIMIT = 256 * 1024 * 1024
HEX6 = re.compile(r'^#[0-9a-fA-F]{6}$')
LAYOUTS = {'orbit', 'dusk', 'horizon'}

def require(test, message):
    if not test:
        raise ValueError(message)

def check_iso(value, label):
    require(isinstance(value, str) and value.endswith('Z'), f'Invalid {label} timestamp: {value}')
    try:
        datetime.fromisoformat(value.replace('Z', '+00:00'))
    except ValueError as err:
        raise ValueError(f'Invalid {label} timestamp: {value}') from err

def verify_preview(kind, local, preview, ident):
    if kind == 'theme':
        pack = json.loads(local.read_text(encoding='utf-8'))
        theme = pack.get('theme') or {}
        require(theme.get('id') == ident, f'Theme internal id mismatch for {ident}: {theme.get("id")}')
        require(isinstance(preview, dict), f'Missing theme preview for {ident}')
        require(preview.get('tokens') == theme.get('tokens'), f'Theme preview tokens mismatch for {ident}')
        require(isinstance(preview['tokens'], list) and len(preview['tokens']) == 8
                and all(isinstance(c, str) and HEX6.match(c) for c in preview['tokens']),
                f'Invalid theme preview tokens for {ident}')
        if 'ribbon' in theme or 'ribbon' in preview:
            require(preview.get('ribbon') == theme.get('ribbon'), f'Theme preview ribbon mismatch for {ident}')
            require(isinstance(preview['ribbon'], list) and 2 <= len(preview['ribbon']) <= 6
                    and all(isinstance(c, str) and HEX6.match(c) for c in preview['ribbon']),
                    f'Invalid theme preview ribbon (must have 2 to 6 hex colours) for {ident}')
        if 'sky' in theme or 'sky' in preview:
            require(preview.get('sky') == theme.get('sky'), f'Theme preview sky mismatch for {ident}')
    elif kind == 'music' and local.suffix.lower() == '.atlasradio':
        pack = json.loads(local.read_text(encoding='utf-8'))
        if 'id' in pack:
            require(pack.get('id') == ident, f'Music pack internal id mismatch for {ident}: {pack.get("id")}')
        art = pack.get('artwork')
        if preview is not None:
            require(isinstance(preview, dict), f'Invalid music preview for {ident}')
            require(preview == art, f'Music preview artwork mismatch for {ident}')
            require(preview.get('version') == 1 and preview.get('layout') in LAYOUTS
                    and preview.get('emblem') == 'cosmic-radio'
                    and isinstance(preview.get('base'), str) and HEX6.match(preview['base'])
                    and isinstance(preview.get('light'), str) and HEX6.match(preview['light']),
                    f'Invalid music preview recipe for {ident}')
            require(set(preview.keys()) <= {'version', 'layout', 'emblem', 'base', 'light'},
                    f'Unexpected music preview fields for {ident}')

def verify_expedition(local, ident, version):
    """Verify the package's own file manifest before cataloguing its ZIP."""
    label = getattr(local, 'name', ident + '.zip')
    try:
        with zipfile.ZipFile(local) as archive:
            names = archive.namelist()
            require(len(names) == len(set(names)), f'Duplicate paths in expedition ZIP: {label}')
            manifests = [n for n in names if n == 'Package.json' or n.endswith('/Package.json')]
            require(len(manifests) == 1, f'Expected exactly one Package.json in {label}')
            manifest_path = manifests[0]
            root = manifest_path.rsplit('/', 1)[0] + '/' if '/' in manifest_path else ''
            package = json.loads(archive.read(manifest_path).decode('utf-8'))
            require(str(package.get('id', '')).casefold() == ident.casefold(),
                    f'Expedition id mismatch: catalogue {ident}, ZIP {package.get("id")}')
            require(str(package.get('version', '')) == version,
                    f'Expedition version mismatch for {ident}: catalogue {version}, ZIP {package.get("version")}')
            records = package.get('files')
            require(isinstance(records, dict) and records, f'Missing file records in {manifest_path}')
            expected = set()
            for relative, record in records.items():
                rel = PurePosixPath(relative)
                require(not rel.is_absolute() and '..' not in rel.parts and relative == str(rel),
                        f'Unsafe manifest path in {ident}: {relative}')
                path = root + relative
                require(path in names and not path.endswith('/'), f'Missing package file {ident}:{relative}')
                data = archive.read(path)
                require(isinstance(record, dict) and len(data) == record.get('size'),
                        f'Package size mismatch {ident}:{relative}')
                require(hashlib.sha256(data).hexdigest() == record.get('sha256'),
                        f'Package SHA-256 mismatch {ident}:{relative}')
                expected.add(path)
            payload = {n for n in names if n.startswith(root) and not n.endswith('/') and n != manifest_path}
            require(expected == payload,
                    f'Package manifest coverage mismatch for {ident}: {len(expected)} listed, {len(payload)} payload files')
    except zipfile.BadZipFile as err:
        raise ValueError(f'Invalid expedition ZIP: {label}') from err

def build(root=ROOT):
    entries = json.loads((root / 'supplies.json').read_text(encoding='utf-8'))
    require(isinstance(entries, list), 'supplies.json must contain a list')
    seen, items = set(), []
    for entry in entries:
        ident, kind, name = entry['id'], entry['type'], entry['file']
        require(re.fullmatch(r'[a-z0-9][a-z0-9-]{2,63}', ident) and ident not in seen, 'Invalid or duplicate id')
        seen.add(ident)
        require(kind in TYPES, 'Unknown supply type')
        folder, suffixes = TYPES[kind]
        path = PurePosixPath(name)
        require(name == str(path) and len(path.parts) == 3 and path.parts[:2] == ('packages', folder)
                and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]*', path.name)
                and path.suffix.lower() in suffixes, 'Invalid package path: ' + name)
        local = (root / name).resolve()
        require(local.is_relative_to((root / 'packages' / folder).resolve()), 'Unsafe package path: ' + name)
        parts = entry.get('parts')
        if parts:
            require(kind == 'expedition' and path.suffix.lower() in {'.zip', '.atlasexpedition'}
                    and isinstance(parts, list) and len(parts) > 1, 'Invalid multipart expedition: ' + name)
            data = bytearray()
            for part in parts:
                part_name = part.get('file') if isinstance(part, dict) else None
                part_path = PurePosixPath(part_name or '')
                require(part_name == str(part_path) and len(part_path.parts) == 4
                        and part_path.parts[:3] == ('packages', 'expeditions', 'parts')
                        and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]*', part_path.name),
                        'Invalid expedition part path: ' + str(part_name))
                part_local = (root / part_name).resolve()
                require(part_local.is_relative_to((root / 'packages' / 'expeditions' / 'parts').resolve())
                        and part_local.is_file(), 'Missing expedition part: ' + part_name)
                raw = part_local.read_bytes()
                require(len(raw) == part.get('bytes') and hashlib.sha256(raw).hexdigest() == part.get('sha256'),
                        'Expedition part integrity mismatch: ' + part_name)
                data.extend(raw)
            require(0 < len(data) <= LIMIT, 'Package exceeds size limit: ' + name)
            if 'bytes' in entry:
                require(len(data) == entry['bytes'], 'Multipart package size mismatch: ' + name)
            if 'sha256' in entry:
                require(hashlib.sha256(data).hexdigest() == entry['sha256'], 'Multipart package SHA-256 mismatch: ' + name)
            require(local.is_file() and local.stat().st_size == len(data)
                    and hashlib.sha256(local.read_bytes()).digest() == hashlib.sha256(data).digest(),
                    'Direct ZIP differs from the multipart expedition: ' + name)
            verify_expedition(io.BytesIO(data), ident, entry['version'])
            local_bytes, local_digest = len(data), hashlib.sha256(data).hexdigest()
        else:
            require(local.is_file(), 'Missing package: ' + name)
            require(0 < local.stat().st_size <= LIMIT, 'Package exceeds size limit: ' + name)
            verify_preview(kind, local, entry.get('preview'), ident)
            if kind == 'expedition' and local.suffix.lower() in {'.zip', '.atlasexpedition'}:
                verify_expedition(local, ident, entry['version'])
            digest = hashlib.sha256()
            with local.open('rb') as stream:
                for chunk in iter(lambda: stream.read(1024 * 1024), b''):
                    digest.update(chunk)
            local_bytes, local_digest = local.stat().st_size, digest.hexdigest()
        items.append({k: entry[k] for k in ('id', 'type', 'title', 'description', 'version', 'license', 'file')} |
                     {k: entry[k] for k in ('published', 'updated', 'preview', 'audience', 'summary', 'themes', 'worlds', 'exploreLessons', 'hardmodeLessons', 'games', 'cover', 'safety', 'requires') if k in entry} |
                     ({'official': True} if entry.get('official') is True else {}) |
                     ({'parts': parts} if parts else {}) |
                     {'bytes': local_bytes, 'sha256': local_digest})
    ordered = sorted(items, key=lambda i: (i['title'].casefold(), i['id']))
    return json.dumps({'schemaVersion': 1, 'items': ordered},
                      indent=2, ensure_ascii=False) + '\n'

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    result = build()
    target = ROOT / 'catalog.json'
    if args.check:
        if not target.exists() or target.read_text(encoding='utf-8') != result:
            raise SystemExit('catalog.json is out of date. Run python3 tools/catalog.py')
    else:
        target.write_text(result, encoding='utf-8')
