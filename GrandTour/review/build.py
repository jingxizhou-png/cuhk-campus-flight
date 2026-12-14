"""Build the offline Grand Tour player. Only the HTML is written; keep the MP4 beside it."""
from pathlib import Path
import csv
import hashlib
import json
import math
from bisect import bisect_right

HERE = Path(__file__).resolve().parent
SRC = HERE.parent
OUT = HERE.parents[1] / 'outputs'
TITLE = 'CUHK Campus v11 - Grand Tour'
FPS = 30
SECONDS = 108
MALL = (74, 92)


def check(value, clue):
    if not value:
        raise ValueError(clue)


def finite(*xs):
    return all(isinstance(x, (int, float)) and math.isfinite(x) for x in xs)


def read_frames(src, n):
    info = json.loads((src / 'verifyvid/extended.json').read_text())
    target, track, stats = info['target'], info['decoded_track'], info['per_frame']
    check(info['pass'] and not any(info[k] for k in ('review_candidates', 'frame_errors', 'track_errors')),
          'Frame analysis has unresolved findings')
    check(track['status'] == 'completed' and track['coded_size'] == track['display_size'] == [3840, 2160],
          'Expected native UHD video')
    check(n == stats['count_checked'] == track['decoded_frames'] == target['frames'] and
          stats['size_histogram'] == {'3840x2160': n}, 'Unexpected video count or dimensions')
    check(target['fps'] == FPS and abs(track['nominal_fps']-FPS) < .001 and
          abs(track['duration_s'] - n/FPS) < .001, 'Unexpected frame rate or duration')
    rows = []
    with (src / 'verifyvid/extended.csv').open(encoding='utf-8-sig', newline='') as f:
        for i, row in enumerate(csv.DictReader(f)):
            check(int(row['frame']) == i and int(row['width']) == 3840 and int(row['height']) == 2160,
                  f'Invalid raster at frame {i}')
            pts = int(row['pts_num'])/int(row['pts_scale'])
            check(abs(pts - i/FPS) < .00011, f'Incorrect timestamp at frame {i}')
            values = [float(row[k]) for k in ('lap_rms', 'sobel_rms', 'edge_fraction', 'luma_mean', 'luma_sd')]
            check(finite(*values) and min(values) >= 0 and values[2] <= 1, f'Invalid statistics at frame {i}')
            rows.append([round(pts, 7), *values])
    check(len(rows) == n, 'Incomplete measurement file')
    return info, rows


def build(src=SRC, output=OUT):
    n = SECONDS * FPS
    info, metrics = read_frames(src, n)
    trace = json.loads((src / 'airtrace.json').read_text())
    chapters = json.loads((src / 'chapters.json').read_text())
    check(len(trace) == n, 'Incomplete flight data')
    starts = [round(float(c['start'])*FPS) for c in chapters]
    check(starts and starts[0] == 0 and starts[-1] < n and starts == sorted(set(starts)),
          'Chapters should be ordered and start at time 0')
    for c, idx in zip(chapters, starts):
        check(c['cn'] and isinstance(c['en'], str), f'Invalid chapter at frame {idx}')
        c['frame'] = idx
    rows, bound = [], 0
    for i, entry in enumerate(trace):
        frame, shot, local, cx, cy, bank, pitch, speed, rise, wheels, extent, x, y, z, gear, compression = entry
        j = bisect_right(starts, i)-1
        check((frame, shot, local) == (i, j, i-starts[j]), f'Chapter/telemetry mismatch at {i}')
        check(finite(cx, cy, bank, pitch, extent, x, y, z) and abs(cx) < .92 and abs(cy) < .92
              and 0 < extent < .92, f'Airframe outside projection threshold at {i}')
        bound = max(bound, extent)
        estimate = speed is None
        if estimate:
            # Only use positions from the same shot. Never differentiate across a cut.
            a = max(starts[j], i-1)
            b = min(starts[j+1]-1 if j+1 < len(starts) else n-1, i+1)
            if a < b:
                speed = math.hypot(trace[b][11]-trace[a][11], trace[b][13]-trace[a][13])*FPS/(b-a)
        check(all(value is None or finite(value) for value in (speed, rise, gear, compression)),
              f'Invalid speed or gear at {i}')
        rows.append([j, round(math.degrees(bank), 3), round(math.degrees(pitch), 3),
                     None if speed is None else round(speed*3.6, 3), estimate, rise, bool(wheels),
                     round(extent, 7), round(y, 3), gear, compression, *metrics[i]])
    # Find the runway contact nearest the requested Mall passage. Other landings
    # elsewhere in the tour must not become the highlighted landing.
    a, b = [round(t*FPS) for t in MALL]
    contact = [i for i in range(max(1,a-2*FPS), min(n,b+2*FPS)) if rows[i][6] and not rows[i-1][6]]
    landing = min(contact, key=lambda i: abs(i-(a+b)/2)) if contact else None
    lift = next((i for i in range(landing+1,n) if not rows[i][6]), None) if landing is not None else None
    lo = max(0, min(bisect_right(starts, a)-1, rows[landing][0] if landing is not None else len(starts)-1))
    focus = dict(begin=starts[lo], end=min(n, max(b, (lift or 0)+1)), landing=landing, lift=lift)
    movie = output / (TITLE + '.mp4')
    digest = None
    if movie.exists():
        check(movie.stat().st_size == info['source_bytes'], 'Expected the audited MP4 beside the player')
        h = hashlib.sha256()
        with movie.open('rb') as f:
            for chunk in iter(lambda: f.read(4*1024*1024), b''):
                h.update(chunk)
        digest = h.hexdigest()
    data = dict(fps=FPS, title=TITLE, chapters=chapters, rows=rows, focus=focus,
                bytes=info['source_bytes'], sha=digest, bound=round(bound, 7))
    template = (HERE / 'player.html').read_text()
    check(template.count('/*FLIGHT_DATA*/') == 1, 'Invalid player template')
    encoded = json.dumps(data, allow_nan=False, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    page = output / (TITLE + '.html')
    page.write_text(template.replace('/*FLIGHT_DATA*/', encoded))
    print(page, n, 'frames,', len(starts), 'chapters. Maximum projected bound', bound, 'Mall', focus)


if __name__ == '__main__':
    build()
