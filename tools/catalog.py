"""Build the static Supply Station catalogue from reviewed local packages."""
import argparse
import hashlib
import json
import re
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
TYPES = {'expedition': ('expeditions', {'.zip', '.atlasexpedition'}),
         'music': ('music', {'.zip', '.atlasradio'}),
         'theme': ('themes', {'.atlastheme', '.json'})}
LIMIT = 256 * 1024 * 1024

def require(test, message):
    if not test:
        raise ValueError(message)

def build(root=ROOT):
    entries = json.loads((root / 'supplies.json').read_text())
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
        require(local.is_relative_to((root / 'packages' / folder).resolve()) and local.is_file(), 'Missing package: ' + name)
        require(0 < local.stat().st_size <= LIMIT, 'Package exceeds size limit: ' + name)
        for field in ('title', 'description', 'version', 'license'):
            require(isinstance(entry.get(field), str) and 0 < len(entry[field].strip()) <= 500, 'Invalid ' + field)
        digest = hashlib.sha256()
        with local.open('rb') as stream:
            for chunk in iter(lambda: stream.read(1024 * 1024), b''):
                digest.update(chunk)
        items.append({k:entry[k] for k in ('id','type','title','description','version','license','file')} |
                     {'bytes': local.stat().st_size, 'sha256': digest.hexdigest()})
    return json.dumps({'schemaVersion': 1, 'items': sorted(items, key=lambda i:i['title'].casefold())},
                      indent=2, ensure_ascii=False) + '\n'

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    result = build()
    target = ROOT / 'catalog.json'
    if args.check:
        if not target.exists() or target.read_text() != result:
            raise SystemExit('catalog.json is out of date. Run python3 tools/catalog.py')
    else:
        target.write_text(result, encoding='utf-8')
