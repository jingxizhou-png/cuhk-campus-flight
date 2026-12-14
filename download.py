"""Download original CUHK game files from the project's GitHub Releases."""
import argparse
import hashlib
import json
import os
import time
import urllib.request
from pathlib import Path
from urllib.error import URLError
from http.client import HTTPException

BASE = 'https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/'
MANIFEST = Path(__file__).with_name('manifest.json')
BLOCK = 1024 * 1024


def checksum(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for piece in iter(lambda: f.read(BLOCK), b''):
            h.update(piece)
    return h.hexdigest()


def download(row, folder):
    path = folder / row['name']
    url = BASE + 'v' + str(row['version']) + '/' + row['asset']
    if (path.parent != folder or row['url'] != url or '/' in row['asset']
            or Path(row['name']).name != row['name']):
        raise ValueError('Invalid manifest entry')
    if path.exists():
        if path.stat().st_size == row['size'] and checksum(path) == row['sha256']:
            print('Verified', path.name)
            return
        raise FileExistsError('Local file differs. Please choose a different --output folder.')
    tmp = path.with_name(path.name + '.part')
    if tmp.is_symlink():
        raise FileExistsError('Cannot resume a symbolic link')
    for count in range(4):
        try:
            n = tmp.stat().st_size if tmp.exists() else 0
            if n < row['size']:
                req = urllib.request.Request(url)
                if n:
                    req.add_header('Range', 'bytes=%d-' % n)
                with urllib.request.urlopen(req, timeout=90) as reply:
                    resume = reply.status == 206 and n > 0
                    if resume and not reply.headers.get('Content-Range','').startswith('bytes %d-' % n):
                        raise IOError('Unexpected download range')
                    with tmp.open('ab' if resume else 'wb') as dest:
                        for piece in iter(lambda: reply.read(BLOCK), b''):
                            dest.write(piece)
                            print('\r%5.1f%%  %s' % (100 * dest.tell() / row['size'], path.name),
                                  end='', flush=True)
            if tmp.stat().st_size < row['size']:
                raise IOError('Incomplete transfer')
            if tmp.stat().st_size != row['size'] or checksum(tmp) != row['sha256']:
                tmp.unlink()
                raise IOError('Checksum mismatch')
            if path.exists():
                raise FileExistsError(path)
            os.rename(tmp, path)
            print('\nVerified', path.name)
            return
        except (URLError, HTTPException, OSError) as err:
            if count == 3 or isinstance(err, (FileExistsError, PermissionError)):
                raise
            print('\nRetrying', path.name, str(err))
            time.sleep(2 ** (count + 1))


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    choice = cli.add_mutually_exclusive_group(required=True)
    choice.add_argument('--version', type=int, choices=range(1, 12))
    choice.add_argument('--all', action='store_true')
    cli.add_argument('--output', type=Path, default=Path('downloads'))
    options = cli.parse_args()
    items = json.loads(MANIFEST.read_text(encoding='utf-8'))
    options.output.mkdir(exist_ok=True, parents=True)
    for row in items:
        if options.all or row['version'] == options.version:
            download(row, options.output)


if __name__ == '__main__':
    main()
