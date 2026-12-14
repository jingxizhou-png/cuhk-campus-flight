"""Audit the native unscaled frames of a 30 fps CUHK flyby, locally on Apple Silicon.

Run: python3 check.py /path/to/video.mp4 EXPECTED_COUNT --tag v8
Outputs <tag>.json and <tag>.csv alongside this script. The CSV uses zero-based
frame indices in display order, including any fades and all intermediate frames.
Exit 0 = structural and visual screens passed, 1 = inspect the report, 2 = read error.
"""
import argparse
import csv
import json
import math
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from statistics import median

DIR=Path(__file__).resolve().parent
metrics=('luma_mean','luma_sd','lap_rms','sobel_rms','edge_fraction','black_fraction','white_fraction','u_mean','v_mean','extreme_chroma','textured_tiles')
def run(args):
    tag=args.tag
    base=DIR / tag
    src=Path(args.input).resolve(strict=True)
    before=src.stat()
    width,height=map(int,args.size.split('x'))
    fps=30
    with tempfile.TemporaryDirectory(dir=DIR) as tmp:
        tmp=Path(tmp)
        exe=DIR/'readframes'
        if not exe.is_file() or (DIR/'frames.mm').stat().st_mtime>exe.stat().st_mtime:
            subprocess.run(['sh',str(DIR/'compile.sh')],cwd=DIR,check=True)
        subprocess.run([str(exe),str(src),str(tmp/'raw.csv'),str(tmp/'meta.json')],cwd=DIR,check=True)
        meta=json.loads((tmp/'meta.json').read_text())
        if before.st_size!=src.stat().st_size or before.st_mtime_ns!=src.stat().st_mtime_ns:
            raise RuntimeError('The input changed while being decoded.')
        with open(tmp/'raw.csv') as fd:
            reader=csv.DictReader(fd)
            columns=reader.fieldnames
            rows=[{k:float(v) if '.' in v else int(v) for k,v in row.items()} for row in reader]
        n=len(rows)
        if not n or n!=meta['decoded_frames']:
            raise RuntimeError('Missing measurements or empty clip')
        issues=[]
        expected_size=[width,height]
        def check(p,msg):
            if not p: issues.append(msg)
        check(meta['codec'] in ('avc1','avc3'),'expected H.264 in an AVC container')
        check(meta['coded_size']==expected_size and meta['display_size']==expected_size,'track dimensions')
        check(meta['transform']==[1,0,0,1,0,0],'nonidentity video transform')
        check(abs(meta['nominal_fps']-fps)<.001,'nominal frame rate')
        check(n==args.count,'decoded frame count')
        check(abs(meta['duration_s']-args.count/fps)<.001,'track duration')
        # Preserve exact integer PTS values. Allow timebase rounding only, never a whole missing frame.
        pts=[r['pts_num']/r['pts_scale'] for r in rows]
        deltas=[t-s for s,t in zip(pts,pts[1:])]
        errors=[t-i/fps for i,t in enumerate(pts)]
        flags={};warnings={};exceptions={};cuts=[]
        def flag(group,label,i):
            group.setdefault(label,[]).append(i)
        for i,r in enumerate(rows):
            tol=min(0.0001,.51/r['pts_scale'])+1e-9
            if abs(errors[i])>tol or (i and abs(deltas[i-1]-1/fps)>2*tol):
                flag(flags,'off_grid_pts',i)
            if i and deltas[i-1]<=0:flag(flags,'out_of_order_pts',i)
            if r['duration_s'] and abs(r['duration_s']-1/fps)>2*tol:flag(flags,'sample_duration',i)
            if [r['width'],r['height']]!=expected_size:flag(flags,'wrong_resolution',i)
            if (r['width']-2)*(r['height']-152)!=r['active_pixels']:flag(flags,'coverage_error',i)
            if r['frame']!=i:flag(flags,'index_gap',i)
            r['pts_error_us']=round(errors[i]*1e6,5)
            r['textured_tiles']=sum(r['L%02d'%k]>=2 and r['E%02d'%k]>=.005 for k in range(40))
            if i and r['changed_pixels']==0:flag(flags,'unchanged_luma_frame',i)
        # Terminal fades are counted and measured. Only explicitly declared monotonic fades
        # are exempt from the blank/contrast warning. Timing and dimensions are never exempt.
        start=n-args.end_fade
        if args.end_fade:
            if not (0<start<n):raise ValueError('end fade must be shorter than the clip')
            check(rows[-1]['luma_sd']<rows[start-1]['luma_sd']*.22 and all(rows[j]['luma_sd']<=rows[j-1]['luma_sd']+1.1 for j in range(start,n)), 'end fade does not look like a gradual fade')
        for i,r in enumerate(rows):
            group=exceptions if i>=start else warnings
            if r['luma_sd']<2 or r['black_fraction']>.985 or r['white_fraction']>.985:
                flag(exceptions if i>=start else flags,'blank_or_extreme_luma',i)
            if r['textured_tiles']<3 or r['lap_rms']<1.5 or r['sobel_rms']<6.0 or r['edge_fraction']<.002:
                flag(group,'little_detail',i)
            if r['extreme_chroma']>.50:flag(warnings,'extreme_colour',i)
            # Compare against both temporal flanks so a normal hard cut is not counted as a dip.
            left=rows[max(0,i-9):i]
            right=rows[i+1:i+10]
            sides=[a for a in (left,right) if len(a)>=3]
            def ref(key,above=False):
                vals=[median(q[key] for q in side) for side in sides]
                if not vals: return r[key]
                return (max if above else min)(vals)
            for k in ['lap_rms','sobel_rms','edge_fraction']:
                r[k+'_ratio']=round(r[k]/max(ref(k),.00001),5)
            if r['lap_rms_ratio']<.59 and (r['sobel_rms_ratio']<.8 or r['edge_fraction_ratio']<.64):flag(group,'local_clarity_dip',i)
            if r['lap_rms']>max(22.,2.7*ref('lap_rms',True)) and r['sobel_rms']>1.6*ref('sobel_rms',True):flag(group,'abrupt_detail_spike',i)
            if ref('textured_tiles')-r['textured_tiles']>12:flag(group,'lost_detail_area',i)
            if i and r['interframe_mad']>max(17.,3.65*ref('interframe_mad',True)):
                cuts.append(i)
            r['abrupt_tiles']=0
            if 0<i<n-1:
                a,b=rows[i-1],rows[i+1]
                if any(abs(r[k]-.5*(a[k]+b[k]))>t and abs(a[k]-b[k])<t*.55 for k,t in [('luma_mean',17),('u_mean',10),('v_mean',10)]):
                    flag(group,'one_frame_flash',i)
                # For isolated corrupt blocks, require a large reversal between two stable neighbours.
                for j in range(40):
                    k='M%02d'%j
                    if abs(a[k]-b[k])<11 and abs(r[k]-.5*(a[k]+b[k]))>29:
                        r['abrupt_tiles']+=1
                if r['abrupt_tiles']>=2: flag(group,'tile_flash',i)
        for p,q in zip(cuts,cuts[1:]):
            if q==p+1:flag(warnings,'consecutive_abrupt_changes',p)
        totals={}
        for k in metrics:
            vals=sorted((r[k],i) for i,r in enumerate(rows))
            totals[k]=dict(min=vals[0][0],min_frame=vals[0][1],p05=vals[round((n-1)*.05)][0],median=median(v[0] for v in vals),p95=vals[round((n-1)*.95)][0],max=vals[-1][0],max_frame=vals[-1][1])
        byframe=[[] for _ in rows]
        for key,group in [('error',flags),('review',warnings),('declared',exceptions)]:
            for label,items in group.items():
                for i in items:byframe[i].append(key+'_'+label)
        for i,r in enumerate(rows):
            r['findings']='|'.join(byframe[i])
            r['scene_boundary_candidate']=int(i in cuts)
        filename=DIR/(tag+'.csv')
        with open(tmp/'checked.csv','w',newline='') as fd:
            out=csv.DictWriter(fd,fieldnames=list(rows[0]))
            out.writeheader();out.writerows(rows)
        os.replace(tmp/'checked.csv',filename)
        results={
          'pass':not issues and not flags and not warnings,
          'source_name':src.name,'source_bytes':before.st_size,'measurements':filename.name,
          'target':{'width':width,'height':height,'fps':fps,'frames':args.count,'end_fade_frames':args.end_fade},'decoded_track':meta,
          'per_frame':{'count_checked':n,'size_histogram':{},'first_pts_seconds':pts[0],'last_pts_seconds':pts[-1],
            'max_abs_pts_error_us':round(max(abs(e) for e in errors)*1e6,6),
            'max_abs_step_error_us':round(max([0]+[abs(v-1/fps) for v in deltas])*1e6,6),
            'pixels_checked_per_frame':sorted(set(r['active_pixels'] for r in rows)),
            'all_luma_pixels_checked':sum(r['active_pixels'] for r in rows)},
          'metrics':totals,'track_errors':issues,'frame_errors':flags,'review_candidates':warnings,
          'declared_end_fade_findings':exceptions,'possible_scene_cuts':cuts,
          'method':{
            'input':'AVFoundation native decode to NV12 video-range, with no resize or composition. All timestamps and frame indices are zero based.',
            'mask':'Exclude the lowest 150 rows and one additional pixel around the active rectangle for 3x3 support. Colour reads the entire active UV plane.',
            'native_units':'8-bit video-range Y. Lap RMS uses the four-neighbour second derivative. Sobel RMS uses the Euclidean gradient of the unnormalized 3x3 Sobel filter. Edge fraction counts abs(Gx)+abs(Gy) >= 64. Black <= 21 and white >= 230.',
            'grid':'8 columns x 5 rows in row-major order, 00 to 39. L = Laplacian RMS, G = Sobel RMS, E = edge fraction, M = mean luma, S = luma standard deviation, D = absolute luma difference from previous frame. Textured tiles require L >= 2 and E >= 0.005.',
            'temporal':'Ratios compare each value to the lower median of up to nine preceding and nine following frames. A local detail dip requires a Laplacian ratio below 0.59 and either Sobel below 0.80 or edge fraction below 0.64. A cut candidate alone is informational.',
            'scope':'These thresholds screen for potentially damaged frames. Natural variation, compression, motion and scene edits can influence metrics. They do not prove optical detail, source resolution, physical accuracy or an absence of all artifacts.'}
        }
        for r in rows:
            key='%dx%d'%(r['width'],r['height'])
            h=results['per_frame']['size_histogram'];h[key]=h.get(key,0)+1
        summary=DIR/(tag+'.json')
        (tmp/'summary.json').write_text(json.dumps(results,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
        os.replace(tmp/'summary.json',summary)
        print('PASS' if results['pass'] else 'REVIEW',meta)
        print(results['per_frame'])
        for key in ['lap_rms','sobel_rms','edge_fraction','textured_tiles']:print(key,totals[key])
        print('Track errors',issues)
        for key,g in [('Frame errors',flags),('Review',warnings),('Declared fade',exceptions)]:
            print(key,{k:(len(a),a[:12]) for k,a in g.items()})
        print('Reports',summary,filename)
        return 0 if results['pass'] else 1

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input')
    parser.add_argument('count',type=int)
    parser.add_argument('--size',default='3840x2160')
    parser.add_argument('--tag',default='v8')
    parser.add_argument('--end-fade',type=int,default=0)
    args=parser.parse_args()
    if not re.fullmatch('[a-zA-Z0-9_-]+',args.tag) or args.count<1 or args.end_fade<0:parser.error('invalid output tag or frame count')
    try: sys.exit(run(args))
    except Exception as e:
        print('Read failed',str(e),file=sys.stderr)
        sys.exit(2)
