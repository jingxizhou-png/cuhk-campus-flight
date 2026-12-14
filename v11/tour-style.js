export const tourStyle = `
#atlas.tourOn > :is(.slab,#foot,#pins,#markMe,#stream,#note){display:none!important}
#atlas.tourOn:after{background:none}
#atlas.tourOn.noCursor #survey{cursor:none}
#cinema{--pad:clamp(20px,3.65vw,95px);--accent:#ffdb8c;position:absolute;inset:0;z-index:4;pointer-events:none;color:#fff;font-family:'Helvetica Neue','PingFang SC',sans-serif}
#cinema:before{content:'';position:absolute;inset:0;background:linear-gradient(178deg,#04172630,transparent 15%,transparent 68%,#04151e8a);transition:opacity 1s}
#cinema.rest:not(.titleOn):before,#cinema.clean:before{opacity:0}
#cinema #tFade{position:absolute;inset:0;background:#0a1d25;opacity:0;transition:opacity .55s}
#cinema.cut #tFade,#cinema.starting #tFade{opacity:1;transition:opacity .25s}
#cinema .tc-ui{position:absolute;transition:opacity .5s,visibility .5s;pointer-events:none}
#cinema:is(.rest,.clean,.starting) .tc-ui{visibility:hidden;opacity:0}
#cinema .tc-glass,#tcShots{pointer-events:auto;display:flex;align-items:center;gap:2px;background:rgba(7,24,31,.72);box-shadow:0 5px 22px #0920281c,inset 0 0 0 1px #ffffff38;border-radius:30px;padding:4px;backdrop-filter:blur(18px) saturate(125%);-webkit-backdrop-filter:blur(18px) saturate(125%)}
#tcBar{display:flex;left:var(--pad);right:var(--pad);top:max(4vh,env(safe-area-inset-top));align-items:center;justify-content:space-between}
#cinema button{height:40px;min-width:40px;border-radius:24px;display:flex;align-items:center;gap:8px;letter-spacing:.055em;font-size:13px;font-weight:500}
#cinema button[aria-pressed=true]{color:var(--accent)}
#cinema #tcHome,#cinema #tcReset{padding:0 13px}
#cinema #tcHome svg{height:17px}
#tcConsole{right:var(--pad);bottom:max(7vh,45px);display:flex;flex-direction:column;align-items:flex-end;gap:12px}
#cinema #tcPlay{background:#fff8e8;color:#122832;height:42px;min-width:42px;margin:1px 2px}
#cinema #tcPlay:hover{background:var(--accent)}
#cinema #tcPlay svg{fill:currentColor;stroke-width:1.1}
#cinema #tcMenu{padding:0 11px}
#cinema #tcSpeed{font:550 15px 'Helvetica Neue',sans-serif;min-width:57px}
#tcConsole i{width:1px;height:17px;margin:0 3px;background:#ffffff3d}
#tcResetBox{right:var(--pad);top:calc(max(4vh,env(safe-area-inset-top)) + 58px)}
#tcCaption{position:absolute;left:var(--pad);bottom:max(7vh,45px);text-shadow:0 2px 12px #00151fbd,0 1px 3px #03182063;transition:opacity .85s,transform .85s}
#tcName{font:600 clamp(32px,3.35vw,66px)/1.3 'Songti TC','Songti SC','Noto Serif CJK TC',serif;letter-spacing:.105em}
#tcEn{display:flex;align-items:center;gap:13px;color:#fff8e9;font:500 clamp(10px,.88vw,18px)/1.4 'Helvetica Neue',Arial,sans-serif;letter-spacing:.21em;margin:9px 0 1px 3px;text-transform:uppercase}
#tcEn:before{content:'';width:36px;height:2px;background:var(--accent);box-shadow:0 1px 4px #081c2a49}
#cinema.rest:not(.titleOn) #tcCaption,#cinema:is(.clean,.cut,.starting) #tcCaption{opacity:0;transform:translateY(7px)}
#scenicCredit{position:absolute;right:var(--pad);bottom:max(10px,env(safe-area-inset-bottom));font-size:10px;font-weight:500;letter-spacing:.035em;color:#fffef5d9;text-shadow:0 1px 3px #0a1d25,0 0 7px #0a1d25}
#tcShots{position:absolute;bottom:calc(100% + 12px);right:0;border-radius:18px;flex-direction:column;align-items:stretch;overflow-y:auto;max-height:min(61vh,540px);padding:9px;width:230px;overscroll-behavior:contain;scrollbar-color:#ffffff50 transparent;scrollbar-width:thin;touch-action:pan-y;background:#071d26e6}
#cinema #tcShots button{justify-content:flex-start;gap:16px;font-size:14px;padding:0 13px;flex-shrink:0;touch-action:pan-y;letter-spacing:.08em}
#tcShots em{width:6px;height:6px;border-radius:50%;background:#fff4}
#tcShots [aria-pressed=true] em{background:var(--accent)}
#cinema #tcShots button[aria-pressed=true]{background:#fff1}
@media(max-width:815px){
#tcEn{font-size:10px;letter-spacing:.15em}
#tcCaption{bottom:125px}
#tcConsole{bottom:44px;right:50%;transform:translateX(50%)}
#tcShots{left:50%;transform:translateX(-50%);width:min(320px,85vw);max-height:calc(100dvh - 205px)}
#scenicCredit{font-size:9px;letter-spacing:0;right:0;left:0;text-align:center}
#tcBar{top:max(17px,env(safe-area-inset-top))}
#cinema{--pad:18px}
#cinema #tcHome{padding:0 10px}
#cinema #tcReset{height:33px;min-height:33px}
}
@media(max-width:390px),(max-height:440px){
#cinema{--pad:12px}
#cinema button{min-width:35px;height:36px;font-size:12px}
#cinema #tcMenu{padding:0 7px}
#cinema #tcSpeed{min-width:46px;font-size:13px}
#cinema #tcPlay{min-width:37px;height:37px}
#tcEn{font-size:9px;letter-spacing:.11em}
#tcCaption{bottom:108px}
#tcBar{top:max(11px,env(safe-area-inset-top))}
#tcResetBox{top:60px}
}
@media(max-height:530px) and (min-width:612px){
#tcCaption,#tcConsole{bottom:33px}
#tcConsole,#tcShots{right:var(--pad);transform:none;left:auto}
#tcShots{right:0;width:220px;max-height:calc(100dvh - 172px)}
#tcEn{letter-spacing:.08em;font-size:9px;gap:7px;margin-top:5px}
#tcName{font-size:25px}
#tcEn:before{width:18px}
}
@media(prefers-reduced-motion:reduce){
#cinema :is(.tc-ui,#tcCaption,#tFade){transition-duration:.1s}
}
`;
