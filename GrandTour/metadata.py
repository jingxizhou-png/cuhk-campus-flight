from pathlib import Path
import json
shots=json.load(open('chapters.json'))
chapters=[';FFMETADATA1','title=飛越中大 · CUHK Grand Tour','artist=CUHK Campus V11','comment=Crosswind Eleven · Campus Tour. Original score. 3D survey © Lands Department, HKSAR. Mapzen, USGS, modified Copernicus Sentinel data (2025).']
for row,nxt in zip(shots,shots[1:]+[dict(start=108)]):
 chapters+=['[CHAPTER]','TIMEBASE=1/1000','START='+str(row['start']*1000),'END='+str(nxt['start']*1000),'title='+row['cn']]
Path('chapters.ffmeta').write_text('\n'.join(chapters)+'\n')
