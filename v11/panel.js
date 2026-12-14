export const panelCss = `
#cinema:not(.manual) #tcShots .offRoute,#cinema.manual :is(#tcCaption,#tcPrev,#tcNext,#tcSpeed),#cinema:not(.manual) :is(#telemetry,#throttle,#tcCamera,#assist,#padRing,#quickGuide),#cinema:is(.clean,.cut,.starting) :is(#telemetry,#throttle,#assist,#padRing,#quickGuide),#cinema:not(.tip) #quickGuide,#cinema.holding #quickGuide,#cinema.holding #throttle,#cinema:has(#tcShots:not([hidden])) :is(#throttle,#quickGuide){display:none}
#cinema #tcMode{padding:0 13px 0 9px}
#cinema #tcCamera{padding:0 8px}
#cinema #tcQuality{padding:0 9px}
#tcBar,#tcConsole{z-index:2}
#tcShots{z-index:3}
#gearState{display:table;width:max-content;font-weight:600;font-size:12px;color:#ffdf9c;background:#0b202bd9;border-radius:10px;letter-spacing:.08em;margin-bottom:8px;padding:6px 13px}
#gearState[hidden]{display:none}
@media(max-width:680px){.gauges section:nth-child(2){display:none}#cinema #assist{white-space:normal;max-width:85vw;width:max-content;bottom:auto;top:25%}#gearState{font-size:10px}#quickGuide{max-width:96%;overflow:hidden}}
#telemetry{position:absolute;bottom:max(7vh,45px);left:var(--pad);text-shadow:0 1px 5px #031625af;letter-spacing:.04em}
#district{font:600 clamp(22px,2.1vw,40px)/1.35 "Songti TC","Songti SC",serif;display:flex;align-items:center;gap:12px;letter-spacing:.08em;margin:0 0 10px 4px}
#district em{width:24px;height:2px;box-shadow:0 1px 4px #03162599;background:var(--accent)}
.gauges{display:flex;gap:22px;align-items:center;min-height:72px;border-radius:18px;padding:10px 19px 12px;background:rgba(7,24,31,.68);box-shadow:0 5px 22px #0920281c,inset 0 0 0 1px #ffffff35;backdrop-filter:blur(16px);font-variant-numeric:tabular-nums}
.gauges section{position:relative;line-height:1.08;min-width:60px}
.gauges section:first-child{min-width:72px}
.gauges span{display:block;color:#d8e5e8;font-size:11px;letter-spacing:.17em;margin-bottom:4px}
.gauges b{font:500 23px/1.12 'Helvetica Neue',Arial,sans-serif;font-variant-numeric:tabular-nums}
.gauges small{padding-left:4px;color:#e2e7e8;font-size:11px}
#powerTrack{position:absolute;bottom:-6px;height:2px;left:0;right:0;background:#ffffff2e}
#thrustBar{display:block;height:100%;width:100%;background:var(--accent);transform-origin:left center}
#dial{width:38px;height:38px;display:grid;place-items:center;border:1px solid #ffffff58;border-radius:50%;margin-left:-13px;position:relative}
#dial:before{content:"N";background:#1d323b;border-radius:3px;font:bold 9px/10px Arial;padding:1px 2px;position:absolute;top:-6px;left:50%;transform:translateX(-50%)}
#atlas #needle{height:28px;width:28px;stroke:none;color:var(--accent)}
#padRing{position:absolute;transform:translate(-50%,-50%);width:clamp(90px,14vmin,140px);aspect-ratio:1;border-radius:50%;border:1.5px solid #ffffffa8;background:#07192235;display:grid;place-items:center}
#padRing i{width:30%;aspect-ratio:1;border-radius:50%;background:#fff5cfdd;box-shadow:0 2px 10px #031a2a59}
#throttle{position:absolute;top:50%;right:var(--pad);transform:translateY(-50%);display:grid;gap:8px}
#throttle button{pointer-events:auto;border:1px solid #ffffff48;border-radius:50%;width:48px;height:48px;backdrop-filter:blur(14px);background:#071c27a6;color:#fff9ea;font:400 24px/1 Arial;touch-action:none}
#atlas #throttle button:is(.engaged,:hover){background:#172c34ed;color:var(--accent)}
#assist,#quickGuide{position:absolute;left:50%;transform:translateX(-50%);background:#071c27b8;backdrop-filter:blur(15px);text-align:center;max-width:90%;white-space:nowrap;font-size:13px;letter-spacing:.08em;border-radius:26px;padding:10px 18px}
#assist{bottom:calc(max(7vh,45px) + 154px);color:#ffdfa6}
#quickGuide{top:calc(max(4vh,env(safe-area-inset-top)) + 66px);animation:guideFade 5.5s both}
@keyframes guideFade{0%,100%{opacity:0}10%,85%{opacity:1}}
#tcInstructions{position:absolute;inset:0;background:#03131a75;z-index:5;pointer-events:auto;display:grid;place-items:center}
#tcInstructions section{position:relative;border-radius:24px;background:#0b202bf5;color:#f5f6ef;border:1px solid #ffffff47;box-shadow:0 10px 90px #0004;width:min(470px,94vw);max-height:90dvh;overflow:auto;padding:clamp(18px,3vw,35px);touch-action:pan-y;overscroll-behavior:contain;font:14px/1.7 "PingFang SC",sans-serif}
#tcInstructions small{color:var(--accent);letter-spacing:.2em}
#tcInstructions h2{font-size:27px;margin:5px 0 14px;letter-spacing:.1em}
#tcInstructions p{margin:8px 0;color:#d4e2e4}
#tcInstructions dl{display:grid;grid-template-columns:1fr 1fr;margin:15px 0;font-size:13px}
#tcInstructions dt,#tcInstructions dd{margin:0;padding:5px 0;border-top:1px solid #ffffff1f}
#tcInstructions dd{text-align:right;color:var(--accent)}
#cinema #closeGuide{position:absolute;top:15px;right:15px;font-size:22px}
.touchControls{display:none}
@media(max-width:815px){
 #telemetry{bottom:112px}
 #district{font-size:20px}
 .gauges{gap:14px;min-height:60px;padding:8px 14px 10px}
 .gauges b{font-size:19px}
 .gauges section,.gauges section:first-child{min-width:55px}
 #dial{width:32px;height:32px;margin-left:0}
 #assist{bottom:222px}
 #quickGuide{font-size:12px}
 #throttle button{height:44px;width:44px}
 #scenicCredit{padding:0 6px;font-size:8px}
}
@media(pointer:coarse),(max-width:620px){.desktopControls{display:none}.touchControls{display:inline}}
@media(max-width:550px){
 #cinema #tcHome{font-size:0;gap:0}
 #cinema #tcFull,#cinema #tcWarm{display:none}
 #cinema #tcMode,#cinema #tcMenu{padding:0 7px}
 #cinema:not(.manual) #tcMode svg{display:none}
 #cinema #tcSpeed{min-width:39px;font-size:13px}
 #cinema button{min-width:35px}
 #tcInstructions section{font-size:13px}
 #telemetry{left:50%;transform:translateX(-50%)}
 #district{justify-content:center;margin:0 0 9px;white-space:nowrap}
 #district em{display:none}
 #scenicCredit{letter-spacing:-.025em}
}
@media(max-width:359px){#cinema #tcAudio,#cinema #tcMenu svg{display:none}}
@media(max-width:550px) and (max-height:700px){
 #district{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(100dvh - 275px);font-size:17px}
 #cinema.tip #district{visibility:hidden}
 #telemetry{bottom:101px}
 #assist{bottom:178px}
}
@media(max-height:530px){
 #telemetry{bottom:33px}
 #tcConsole{bottom:33px}
 #district{font-size:18px;margin:0 0 5px 4px}
 #quickGuide{display:none}
 #assist{bottom:115px;font-size:11px;padding:6px 12px}
 .gauges{gap:10px;padding:7px 10px 10px;min-height:53px}
 .gauges section,.gauges section:first-child{min-width:50px}
 .gauges b{font-size:17px}
 #dial{display:none}
}
@media(max-height:530px) and (max-width:611px){
 #cinema #tcConsole{right:12px;transform:none}
 #cinema #tcMode svg,#cinema #tcCamera span,#district{display:none}
 .gauges small{font-size:9px}
}
`;
