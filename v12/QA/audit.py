"""Check paired screenshots and per-camera survey loads. No pixel rewriting."""
import argparse, csv, hashlib, json, math
from pathlib import Path
from statistics import median
import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('root', nargs='?', type=Path, default=HERE.parent, help='folder containing before/ and after/')
parser.add_argument('--out', type=Path, default=HERE)
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
names = (HERE/'cameras.txt').read_text(encoding='utf-8').splitlines()
if len(names) != 108:
    raise ValueError('Expected 108 camera names')
cv.setNumThreads(2)

def load_stats(folder):
    # Reshoots append another status line. Use the last entry for each JPEG.
    rows = [json.loads(l) for l in (folder/'cam.jsonl').read_text().splitlines() if l.strip()]
    stats = {int(r['i']):r for r in rows}
    missing = set(range(len(names))) - stats.keys()
    if missing:
        raise ValueError(f'{folder}: missing indices {sorted(missing)}')
    return stats

def inspect(path, stats):
    raw = path.read_bytes()
    im = cv.imdecode(np.frombuffer(raw, np.uint8), cv.IMREAD_GRAYSCALE)
    if im is None or not raw.endswith(b'\xff\xd9'):
        raise ValueError(f'JPEG truncated: {path}')
    h, w = im.shape
    flags = []
    if (w,h) != (3840,2160):
        flags.append('尺寸异常')
    if any(stats[k] for k in ['active','pending','failed']) or stats['visible'] < 1:
        flags.append('载入异常')
    mu, sigma = (float(v[0,0]) for v in cv.meanStdDev(im))
    if sigma < 5:
        flags.append('亮度变化过小')
    # 4-neighbour Laplacian and normalized 3x3 Sobel magnitude in 8-bit luma units.
    lap = cv.norm(cv.Laplacian(im, cv.CV_16S, ksize=1), cv.NORM_L2)/math.sqrt(im.size)
    mag = cv.magnitude(cv.Sobel(im,cv.CV_32F,1,0,scale=1/8),cv.Sobel(im,cv.CV_32F,0,1,scale=1/8))
    edge = 100 * np.count_nonzero(mag >= 20)/im.size
    grad = cv.norm(mag, cv.NORM_L2)/math.sqrt(im.size)
    return dict(宽=w,高=h,字节=len(raw),正在载入=stats['active'],排队=stats['pending'],失败=stats['failed'],
                可见=stats['visible'],亮度均值=mu,亮度标准差=sigma,拉普拉斯均方根=lap,
                梯度均方根=grad,强边占比百分数=edge,SHA256=hashlib.sha256(raw).hexdigest()), flags

def pct(a,b):
    return 100*(b/a-1) if a else None

def fmt(v):
    return round(v,4) if isinstance(v,float) else v

folders = [args.root/'before', args.root/'after']
stats = [load_stats(d) for d in folders]
results, failures, watch = [], [], []
for i,name in enumerate(names):
    old,new = [inspect(d/f'cam{i}.jpg', s[i]) for s,d in zip(stats, folders)]
    (a,af),(b,bf) = old,new
    if af or bf:
        failures.append(i+1)
    changes = {k:pct(a[k],b[k]) for k in ['亮度标准差','梯度均方根','拉普拉斯均方根','强边占比百分数']}
    alerts = [k for k,d in changes.items() if d is not None and d <= -15]
    if alerts:
        watch.append(i+1)
        print(f'{i+1} {name} {alerts}',flush=True)
    results.append({'序号':i+1,'机位':name,'基础检查':'、'.join(['V11 '+v for v in af]+['V12 '+v for v in bf]) or '通过',
                    '下降至少15%的指标':'、'.join(alerts),
                    **{k+'变化百分数':fmt(v) for k,v in changes.items()},
                    **{v+k:fmt(rec[k]) for k in b for v,rec in (('V11',a),('V12',b))}})
with (args.out/'stills.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(results[0]))
    w.writeheader()
    w.writerows(results)
summary = ['# 校园近景 4K 检查','',
    f'共 {len(results)} 对机位。两版均通过尺寸、解码、亮度变化及载入检查的机位有 {len(results)-len(failures)} 个。详见 [stills.csv](stills.csv)。','',
    '两版分别用相同机位离线渲染静帧，使用 0.955 JPEG 品质参数。检查对象是静帧，不覆盖实时飞行途中全部画面或网络下载。每帧应为 3840 × 2160，可解码且带有 JPEG 结束标记，亮度标准差至少为 5，渲染器报告有可见瓦片且没有排队、载入中或失败的瓦片。','',
    '## 同一机位变化','',
    '以下数值是各机位相对变化的中位数，单位为百分比。当旧版值为零时，相对变化留空并从该项统计中排除。局部立面仍需对照原图查看。','',
    '| 机位 | 亮度标准差 | 梯度均方根 | 拉普拉斯均方根 | 强边占比 |','|---|---:|---:|---:|---:|']
for group,subset in [('全部',results),('01–88',results[:88]),('89–108',results[88:])]:
    summary.append('| '+group+' | '+' | '.join(f'{median(row[k+"变化百分数"] for row in subset if row[k+"变化百分数"] is not None):+.2f}%' for k in changes)+' |')
summary.extend(['','分析采用解码后的 8 位亮度平面。梯度取 3 × 3 Sobel 梯度幅值除以 8，强边占比统计梯度达到 20 的像素比例，拉普拉斯采用四邻域差分。树叶、窗框、噪点、反差与遮挡均会影响这些值。高分无法证明实景纹理达到原生 4K，也不能单独评价几何还原程度。','',
    '为便于复查，表格标出了任一指标下降至少 15% 的机位。该阈值仅用来筛选画面，不决定基础检查结果。',''])
for r in results:
    if r['序号'] in watch+failures:
        summary.append(f"- {r['序号']}　{r['机位']}　{r['下降至少15%的指标'] or r['基础检查']}")
if not watch and not failures:
    summary.append('本次没有触发复查条件的机位。')
summary.extend(['','## 复核方法','',
    '使用 Python 3、NumPy 和 OpenCV。将两版原始静帧分别放入同一目录下的 `before` 和 `after`，两者均应有 `cam0.jpg` 至 `cam107.jpg` 及 `cam.jsonl`。日志每行记录 `i`、`active`、`pending`、`failed`、`visible`，同一机位重拍时以最后一条为准。机位序号从 1 开始，文件编号从 0 开始。','',
    '运行 `python3 audit.py /path/to/captures --out ./results` 生成表格和摘要。CSV 包含每张 JPEG 的 SHA-256，可用于验证输入文件。'])
text='\n'.join(summary)+'\n'
(args.out/'audit.md').write_text(text,encoding='utf-8')
print(text)
if failures:
    raise SystemExit('Basic checks failed: '+str(failures))
