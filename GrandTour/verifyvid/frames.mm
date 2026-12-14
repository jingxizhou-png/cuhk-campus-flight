// AVFoundation decodes the coded pixels without an AVVideoComposition or resizer.
// Each tile uses the original unscaled Y' plane, with neighbours across tile seams.
#import <AVFoundation/AVFoundation.h>
#import <CoreVideo/CoreVideo.h>
#import <CoreMedia/CoreMedia.h>
#include <arm_neon.h>
#include <vector>
#include <cstdio>
#include <cmath>
#include <algorithm>
#include <cstring>
#include <string>
using namespace std;
constexpr int C=8,R=5;
struct Stat {
    uint64_t n=0,y=0,y2=0,lap=0,sob=0,edge=0,black=0,white=0,delta=0,changed=0;
    void add(Stat b) {
      n+=b.n;y+=b.y;y2+=b.y2;lap+=b.lap;sob+=b.sob;edge+=b.edge;
      black+=b.black;white+=b.white;delta+=b.delta;changed+=b.changed;
    }
    double mean() const {return double(y)/n;}
    double sd() const {return sqrt(max(0.,double(y2)/n-mean()*mean()));}
    double L() const {return sqrt(double(lap)/n);}
    double G() const {return sqrt(double(sob)/n);}
    double f(uint64_t v) const {return double(v)/n;}
};
static inline int16x8_t px(const uint8_t* p) {return vreinterpretq_s16_u16(vmovl_u8(vld1_u8(p)));}
static inline uint32x4_t accumulate(uint32x4_t total, int16x8_t s) {
   auto a=vreinterpretq_s32_u32(total);
   a=vmlal_s16(a,vget_low_s16(s),vget_low_s16(s));
   return vreinterpretq_u32_s32(vmlal_high_s16(a,s,s));
}
static inline uint32x4_t hit(uint16x8_t m,uint32x4_t acc) {return vpadalq_u16(acc,vshrq_n_u16(m,15));}
static Stat measure(const uint8_t *p, int stride, const uint8_t *prev, int ps,
                    int x0,int x1,int y0,int y1,int nearBlack,int nearWhite) {
 Stat st;
 for(int iy=y0;iy<y1;++iy){
   auto m=p+stride*iy,t=m-stride,b=m+stride,old=prev+ps*iy;
   uint32x4_t z=vdupq_n_u32(0),lap=z,sob=z,s=z,s2=z,ed=z,lo=z,hi=z,ds=z,dc=z;
   int i=x0;
   for(;i+8<=x1;i+=8) {
     auto c=px(m+i),l=px(m+i-1),r=px(m+i+1),h=px(t+i),q=px(b+i);
     auto tl=px(t+i-1),tr=px(t+i+1),bl=px(b+i-1),br=px(b+i+1);
     auto lap4=l+r+h+q-(c<<2);
     auto gx=(tr-tl)+(br-bl)+((r-l)<<1);
     auto gy=(bl-tl)+(br-tr)+((q-h)<<1);
     lap=accumulate(lap,lap4);
     sob=accumulate(accumulate(sob,gx),gy);
     s=vpadalq_u16(s,vreinterpretq_u16_s16(c));s2=accumulate(s2,c);
     ed=hit(vcgeq_s16(vabsq_s16(gx)+vabsq_s16(gy),vdupq_n_s16(64)),ed);
     lo=hit(vcleq_s16(c,vdupq_n_s16(nearBlack)),lo);
     hi=hit(vcgeq_s16(c,vdupq_n_s16(nearWhite)),hi);
     auto d=vabd_u8(vld1_u8(m+i),vld1_u8(old+i));
     auto d8=d;
     ds=vpadalq_u16(ds,vmovl_u8(d8));
     dc=hit(vtstq_u16(vmovl_u8(d8),vmovl_u8(d8)),dc);
   }
   st.lap+=vaddlvq_u32(lap);st.sob+=vaddlvq_u32(sob);st.edge+=vaddvq_u32(ed);
   st.y+=vaddvq_u32(s);st.y2+=vaddvq_u32(s2);
   st.black+=vaddvq_u32(lo);st.white+=vaddvq_u32(hi);st.delta+=vaddvq_u32(ds);st.changed+=vaddvq_u32(dc);
   for(;i<x1;++i) {
     int c=m[i],ls=m[i-1]+m[i+1]+t[i]+b[i]-4*c;
     int gx=t[i+1]-t[i-1]+b[i+1]-b[i-1]+2*(m[i+1]-m[i-1]);
     int gy=b[i-1]-t[i-1]+b[i+1]-t[i+1]+2*(b[i]-t[i]);
     st.y+=c;st.y2+=c*c;st.lap+=ls*ls;st.sob+=gx*gx+gy*gy;
     st.black+=c<=nearBlack;st.white+=c>=nearWhite;st.edge+=(abs(gx)+abs(gy))>=64;
     st.delta+=abs(c-old[i]);st.changed+=c!=old[i];
   }
   st.n+=x1-x0;
 }
 return st;
}

// Count extreme colour and track U/V means on the same active image.
struct Chroma {double u,v,saturation;};
static Chroma chroma(CVPixelBufferRef im, int w, int h) {
 const auto uv=(const uint8_t*)CVPixelBufferGetBaseAddressOfPlane(im,1);
 int stride=CVPixelBufferGetBytesPerRowOfPlane(im,1);
 uint64_t su=0,sv=0,bad=0,ns=0;
 for(int y=0;y<h/2;y++) {
   const auto p=uv+y*stride;
   uint32x4_t u=vdupq_n_u32(0),v=u,hot=u;
   int x=0;
   for(;x+32<=w;x+=32){
     const auto c=vld2q_u8(p+x);
     u=vpadalq_u16(u,vpaddlq_u8(c.val[0]));
     v=vpadalq_u16(v,vpaddlq_u8(c.val[1]));
     const auto grey=vdupq_n_u8(128);
     auto d=vmaxq_u8(vabdq_u8(c.val[0],grey),vabdq_u8(c.val[1],grey));
     hot=vpadalq_u16(hot,vpaddlq_u8(vshrq_n_u8(vcgeq_u8(d,vdupq_n_u8(100)),7)));
   }
   su+=vaddvq_u32(u);sv+=vaddvq_u32(v);bad+=vaddvq_u32(hot);
   for(;x+1<w;x+=2){
     su+=p[x];sv+=p[x+1];bad+=max(abs(p[x]-128),abs(p[x+1]-128))>=100;
   }
   ns+=w/2;
 }
 return {double(su)/ns,double(sv)/ns,double(bad)/ns};
}
static bool fail(NSString *err) {fprintf(stderr,"%s\n",[err UTF8String]);return false;}
static bool run(const char* src,const char* csv,const char* info){
 NSURL *url=[NSURL fileURLWithPath:[NSString stringWithUTF8String:src]];
 AVURLAsset *asset=[AVURLAsset URLAssetWithURL:url options:@{AVURLAssetPreferPreciseDurationAndTimingKey:@YES}];
 AVAssetTrack *track=[[asset tracksWithMediaType:AVMediaTypeVideo] firstObject];
 if(!track)return fail(@"Cannot find a video track");
 NSError *err=nil; AVAssetReader *reader=[[AVAssetReader alloc] initWithAsset:asset error:&err];
 if(!reader)return fail([err localizedDescription]);
 CMFormatDescriptionRef fmt=(__bridge CMFormatDescriptionRef)track.formatDescriptions.firstObject;
 if(!fmt)return fail(@"Video track has no format description");
 FourCharCode f=CMFormatDescriptionGetMediaSubType(fmt);
 char codec[5]={char(f>>24),char(f>>16),char(f>>8),char(f),0};
 auto dim=CMVideoFormatDescriptionGetDimensions(fmt);
 auto tr=track.preferredTransform;
 AVAssetReaderTrackOutput *out=[[AVAssetReaderTrackOutput alloc] initWithTrack:track outputSettings:@{(id)kCVPixelBufferPixelFormatTypeKey:@(kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange)}];
 out.alwaysCopiesSampleData=NO;
 if(![reader canAddOutput:out])return fail(@"Unable to add unscaled NV12 decoder");
 [reader addOutput:out]; if(![reader startReading])return fail([reader.error localizedDescription]);
 FILE *file=fopen(csv,"w");if(!file)return fail(@"Cannot open output file");
 fprintf(file,"frame,pts_num,pts_scale,pts_s,duration_s,width,height,active_pixels,luma_mean,luma_sd,lap_rms,sobel_rms,edge_fraction,black_fraction,white_fraction,interframe_mad,changed_pixels,u_mean,v_mean,extreme_chroma");
 for(int i=0;i<C*R;i++)fprintf(file,",L%02d,G%02d,E%02d,M%02d,S%02d,D%02d",i,i,i,i,i,i);
 fputc('\n',file);
 size_t index=0; int pw=0,ph=0;
 CVPixelBufferRef prev=nil;
 auto queue=dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0);
 while(true) {
 @autoreleasepool {
   CMSampleBufferRef sb=[out copyNextSampleBuffer]; if(!sb)break;
   CVPixelBufferRef im=CMSampleBufferGetImageBuffer(sb);
   if(!im||!CMSampleBufferIsValid(sb)||!CMSampleBufferDataIsReady(sb)||CMSampleBufferGetNumSamples(sb)!=1)return fail(@"Missing or invalid decoded frame");
   CMTime pts=CMSampleBufferGetPresentationTimeStamp(sb),dur=CMSampleBufferGetDuration(sb);
   if(!CMTIME_IS_NUMERIC(pts))return fail(@"Missing frame timestamp");
   if(CVPixelBufferGetPixelFormatType(im)!=kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange)return fail(@"Unexpected pixel format");
   int w=CVPixelBufferGetWidth(im),h=CVPixelBufferGetHeight(im);
   if(w<80||h<200||CVPixelBufferGetWidthOfPlane(im,0)!=w||CVPixelBufferGetHeightOfPlane(im,0)!=h)return fail(@"Invalid luma dimensions");
   if(CVPixelBufferLockBaseAddress(im,kCVPixelBufferLock_ReadOnly)!=kCVReturnSuccess)return fail(@"Cannot access decoded pixels");
   auto old=(pw==w&&ph==h&&prev)?prev:im;
   const auto p=(const uint8_t*)CVPixelBufferGetBaseAddressOfPlane(im,0);
   int stride=CVPixelBufferGetBytesPerRowOfPlane(im,0);
   const auto q=(const uint8_t*)CVPixelBufferGetBaseAddressOfPlane(old,0);
   int ps=CVPixelBufferGetBytesPerRowOfPlane(old,0);
   Stat parts[C*R];Stat *tiles=parts;
   dispatch_apply(C*R,queue,^(size_t j){
     int x=j%C,y=j/C;
     tiles[j]=measure(p,stride,q,ps,1+(w-2)*x/C,1+(w-2)*(x+1)/C,1+(h-152)*y/R,1+(h-152)*(y+1)/R,21,230);
   });
   Stat all;for(const auto &v:parts)all.add(v);
   fprintf(file,"%zu,%lld,%d,%.9f,%.9f,%d,%d,%llu,%.5f,%.5f,%.5f,%.5f,%.7f,%.7f,%.7f,%.6f,%llu",
      index,pts.value,pts.timescale,CMTimeGetSeconds(pts),CMTIME_IS_NUMERIC(dur)?CMTimeGetSeconds(dur):0.,w,h,all.n,
      all.mean(),all.sd(),all.L(),all.G(),all.f(all.edge),all.f(all.black),all.f(all.white),all.f(all.delta),all.changed);
   const auto uv=chroma(im,w,h-150);
   fprintf(file,",%.5f,%.5f,%.8f",uv.u,uv.v,uv.saturation);
   for(const auto &v:parts)fprintf(file,",%.4f,%.4f,%.6f,%.3f,%.3f,%.4f",v.L(),v.G(),v.f(v.edge),v.mean(),v.sd(),v.f(v.delta));
   fputc('\n',file);
   if(prev){CVPixelBufferUnlockBaseAddress(prev,kCVPixelBufferLock_ReadOnly);CVPixelBufferRelease(prev);}
   prev=CVPixelBufferRetain(im);pw=w;ph=h;
   CFRelease(sb);++index;
   if(index%150==0){fflush(file);fprintf(stderr,"%zu frames checked\n",index);}
 }
 }
 if(prev){CVPixelBufferUnlockBaseAddress(prev,kCVPixelBufferLock_ReadOnly);CVPixelBufferRelease(prev);}
 if(fclose(file))return fail(@"Writing per-frame metrics failed");
 if(reader.status!=AVAssetReaderStatusCompleted)return fail(reader.error.localizedDescription?:@"Decoder ended unexpectedly");
 FILE* meta=fopen(info,"w");if(!meta)return fail(@"Cannot save metadata");
 fprintf(meta,"{\"codec\":\"%s\",\"coded_size\":[%d,%d],\"display_size\":[%.0f,%.0f],\"transform\":[%.7g,%.7g,%.7g,%.7g,%.7g,%.7g],\"nominal_fps\":%.8f,\"duration_s\":%.9f,\"decoded_frames\":%zu,\"status\":\"completed\"}\n",codec,dim.width,dim.height,track.naturalSize.width,track.naturalSize.height,tr.a,tr.b,tr.c,tr.d,tr.tx,tr.ty,track.nominalFrameRate,CMTimeGetSeconds(track.timeRange.duration),index);
 return fclose(meta)==0;
}
int main(int argc,char **argv){@autoreleasepool{return argc==4&&run(argv[1],argv[2],argv[3])?0:2;}}
