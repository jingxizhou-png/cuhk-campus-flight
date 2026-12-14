import { closeups } from './closeups.js';
import { approaches } from './approaches.js';
import { flightDeck } from './airview.js';
import { panelCss } from './panel.js';
import * as T from 'three';
import { chapters, duration, step, sample } from './voyage.js';
import { aerialCamera, compose } from './aerial.js';
import { makeLens } from './lens.js';
import { tourStyle } from './tour-style.js';
const $ = (id) => document.getElementById(id);
const clamp = T.MathUtils.clamp;
const svg = (path) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
const glyph = {
  aircraft: 'M12 2l1.7 2v5l8 5v1.7L14 14v5l3 2v1l-5-1-5 1v-1l3-2v-5l-7.7 1.7V14l8-5V4z',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zm13 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  sound: 'M3 9v6h4l5 4V5L7 9ZM16 9q3 3 0 6m3-9q6 6 0 12',
  quiet: 'M3 9v6h4l5 4V5L7 9ZM16 10l5 5m-5 0 5-5',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 2.5v.3',
  back: 'M20 12H4m7-7-7 7 7 7',
  list: 'M9 5h11M9 12h11M9 19h11M4 5h.2M4 12h.2M4 19h.2',
  play: 'M6 4v16l14-8z',
  pause: 'M6 5h3v14H6zM15 5h3v14h-3z',
  prev: 'M6 5v14m13-13L9 12l10 6z',
  next: 'M18 5v14M5 6l10 6-10 6z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5M4.2 19.8l1.5-1.5M18.3 5.7l1.5-1.5',
  full: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
  map: 'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15',
  hide: 'M3 3l18 18M10 5a12 12 0 0 1 12 7 15 15 0 0 1-3 4M6 6a16 16 0 0 0-4 6c3 5 8 8 14 6m-6-8a3 3 0 0 0 4 4',
  reset: 'M3 6v6h6M4 11a8.7 8.7 0 1 1 1 6',
};
function button(id, icon, title, label = '') {
  return (
    '<button id="' +
    id +
    '" title="' +
    title +
    '" aria-label="' +
    title +
    '">' +
    (icon ? svg(glyph[icon]) : '') +
    label +
    '</button>'
  );
}
export function createTour({ atlas, scene, canvas, leave, mark, showMap, sound, quality }) {
  const ui = document.createElement('div');
  ui.id = 'cinema';
  ui.hidden = true;
  ui.innerHTML = `<style>${tourStyle}${panelCss}</style>
   <div id="tFade"></div>
   <div id="tcBar" class="tc-ui">
   <div class="tc-glass">${button('tcHome', 'back', '返回菜单 · Esc', '返回菜单')}${button('tcDetail', 'camera', '校园近景 · V', '校园近景')}</div>
   <div class="tc-glass">
   ${button('tcHelp', 'help', '驾驶说明 · ?')}
   ${button('tcAudio', 'sound', '环境声 · B')}
   ${button('tcQuality', '', '切换 4K / 流畅 · U', '4K')}
   ${button('tcMap', 'map', '在地图中查看 · M')}
   ${button('tcWarm', 'sun', '暖色光影 · K')}
   ${button('tcHide', 'hide', '隐藏界面 · H')}
   ${button('tcFull', 'full', '全屏 · F')}
   </div></div>
   <section id="tcCaption"><div lang="zh-HK" id="tcName"></div><div id="tcEn"></div></section>
   <nav id="tcConsole" class="tc-ui" aria-label="观景控制">
   <div id="tcShots" hidden role="group" aria-label="选择地点"></div>
   <div class="tc-glass">
   ${button('tcMenu', 'list', '选择地点', '地点')}<i></i>
   ${button('tcCamera', 'camera', '切换视角 · C', '<span id="cameraName">跟随</span>')}
   ${button('tcPrev', 'prev', '上一处 · ←')}
   ${button('tcPlay', 'pause', '暂停 · 空格')}
   ${button('tcNext', 'next', '下一处 · →')}<i></i>
   ${button('tcSpeed', '', '巡航速度', '1×')}
   ${button('tcMode', 'aircraft', '自动巡航 / 自由驾驶 · G', '<span id="chooseMode">自动巡航</span>')}
   </div></nav>
   <div id="telemetry">
     <div id="district"><em></em><span id="regionName" lang="zh-HK">百萬大道</span></div>
     <div id="gearState" hidden></div>
     <div class="gauges">
       <section><span>速度</span><b id="airspeed">54</b><small>km/h</small><div id="powerTrack"><i id="thrustBar"></i></div></section>
       <section><span>海拔</span><b id="altitude">174</b><small>m</small></section>
       <section class="agl"><span>轮下净高</span><b id="heightAGL">0</b><small>m</small></section>
       <section><span>航向</span><b id="bearing">270°</b></section>
       <div id="dial"><svg id="needle" viewBox="0 0 32 32"><path fill="currentColor" stroke="none" d="M16 3l8 23-8-5-8 5Z"/></svg></div>
     </div>
   </div>
   <div id="padRing" hidden><i></i></div>
   <div id="throttle"><button id="push" aria-label="加速">＋</button><button id="pull" aria-label="减速">−</button></div>
   <div id="assist" hidden></div>
   <div id="quickGuide"><span class="desktopControls">↑ ↓ 升降　　← → 转向　　W / S 调速　　L 公路进场　　/ 帮助</span><span class="touchControls">拖动控制升降与方向　·　长按 ＋ / − 调速</span></div>
   <div id="tcInstructions" hidden>
     <section>
       <button aria-label="关闭说明" id="closeGuide">×</button>
       <small>CUHK　/　CU-11</small><h2>飞行操作</h2>
       <p>在画面上按住并拖动，向上拉升、向下俯冲，左右转向。拖得越远，反应越快。松开后机翼回正。</p>
       <p>用双指上下滑动调速，左右滑动转向。捏合可变焦。按住 ⌥ 或鼠标右键拖动可环顾四周。</p>
       <p>按 L 定位到吐露港公路上空，或从「地点」选练习路段。顺着道路飞行，按住 ↓ 下降，松开左右键辅助对正。接地后松开 ↓ 滑行，按 S 刹车。按住 W 和 ↑ 连续加速抬轮，约 42 km/h 后离地。按 C 可切换跟随、机头、俯瞰和侧后追拍。</p>
       <dl><dt>公路进场练习</dt><dd>L</dd>
       <dt>爬升 / 下降</dt><dd>↑ / ↓　或 E / Q</dd>
       <dt>左转 / 右转</dt><dd>← / →　或 A / D</dd>
       <dt>加速 / 减速</dt><dd>W / S　按住 Shift 加速</dd>
       <dt>慢飞 / 恢复原速</dt><dd>Z</dd>
       <dt>悬停 / 恢复原速</dt><dd>X</dd>
       <dt>4K / 流畅</dt><dd>U</dd>
       <dt>视角 / 自动巡航</dt><dd>C / G</dd>
       <dt>暂停 / 继续</dt><dd>空格</dd>
       <dt>校园近景 / 返回飞行</dt><dd>V</dd>
       <dt>回到百万大道</dt><dd>R</dd>
       <dt>地图 / 全屏 / 隐藏界面</dt><dd>M / F / H</dd>
       </dl>
       <p>游戏内设两段封闭公路和百万大道步行区练习段。只有对正路面且速度为 12–108 km/h 才能接地。贴近障碍时会限速，实景边缘会自动转回。Z 切换至约 18 km/h，升降与转向更细。再次按 Z 恢复原速。「地点」可切换观景位置。自动巡航时，拖动环顾并用双指缩放。</p>
       <details id="photoCredits" style="overflow-wrap:anywhere;font-size:12px"><summary style="color:#ffda93;cursor:pointer">建筑照片来源与许可</summary><p>新亚书院梅云堂的玻璃取样自建園春秋摄于 2023 年 7 月的<a href="https://commons.wikimedia.org/wiki/File:2023年7月-新亞梅雲堂.jpg" target="_blank" rel="noopener">北立面照片</a>。局部经透视校正、分区采样与反射混合。原照与投影改编均按 <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a> 提供。</p><p>部分窗组按同栋不同楼层推算。保留原始影像，投影和分区取样在渲染时完成。各张照片的投影改编沿用相应原作许可。</p><p>- 田家炳樓　tower-tin.jpg，1740 × 2223。Citobun 摄于 2014 年 1 月 22 日，<a target="_blank" rel="noopener" style="color:#ffda93" href="https://commons.wikimedia.org/wiki/File:Tin_Ka_Ping_Building.jpg">Tin Ka Ping Building.jpg</a>，<a target="_blank" rel="noopener" style="color:#ffda93" href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>。原图未改，田家炳楼的投影改编同样按 CC BY-SA 3.0 提供。以拍摄当时的西、南面代替测绘时的施工脚手架，校正顶层白墙、中部窗带和裙楼。棕榈树、旗杆遮挡范围以及东、北两面的窗列由其他可见楼层推算。楼顶机房和门篷为近似，未确认现时装修配色。</p><p>- 馮景禧樓　tower-fung.jpg，4000 × 1800。[中大中国语言学研究中心会场指引](https://www.cuhk.edu.hk/ics/clrc/pgforum/info_venue.html)内的[北侧入口实拍](https://www.cuhk.edu.hk/ics/clrc/pgforum/images/04.jpg)用于校正楼梯间、入口雨篷、空调架及两组窗带。南侧仅能从测绘判读外形，使用北侧办公室外墙推算，停车区遮挡的低层亦为近似。</p><p>- 李兆基樓　tower-lsk.jpg，1024 × 838。[中大法律学院会议页](https://webapp1.law.cuhk.edu.hk/2017conference/1117/conf/venue.php)的[东南角实拍](https://webapp1.law.cuhk.edu.hk/2017conference/1117/conf/images/LSK.jpg)用于楼名、转角玻璃、悬挑体和基座百叶。另用 tower-lsk-north.jpg，2048 × 1365，[香港教育研究所](https://hkier.cuhk.edu.hk/en/cgc)的[东北面实拍](https://hkier.cuhk.edu.hk/img/8dbb038f-6357-4c9d-83a1-ffee4323fcfe/DSC03720.jpg?crop=2048%2C1365%2C0%2C0&amp;fit=max&amp;fm=jpg&amp;q=80)校正北侧绿藤、东面横窗和幕墙。保留原连桥，树木遮挡处与连桥下方按相邻窗带估算。西面及相邻李達三樓沿用测绘。</p><p>- mall-pao-west.jpg，2183 × 1465。<a target="_blank" rel="noopener" style="color:#ffda93" href="https://commons.wikimedia.org/wiki/File:Sui_Loong_Pao_Building_2014-01.jpg">Sui Loong Pao Building 2014-01</a>，Citobun，<a target="_blank" rel="noopener" style="color:#ffda93" href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>。按西立面的三排窗、窗罩与凹槽构建几何，分开取样窗玻璃与墙身。东侧用航测轮廓和西侧对应开口推算。</p><p>- mall-pao-south.jpg，3264 × 2448。<a target="_blank" rel="noopener" style="color:#ffda93" href="https://commons.wikimedia.org/wiki/File:5._Student_Boycott_(15382119395).jpg">5. Student Boycott</a>，Michelle Lai Lai，<a target="_blank" rel="noopener" style="color:#ffda93" href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>。只投影画面右上方无遮挡的兆龙楼玻璃窗，树冠、摄影器材和人群未映射到墙面。北侧和底层以同楼可见窗格为参照重复采样。另参考[中大大学档案馆的正面照片](https://cu-uar.blogspot.com/2017/10/sui-loong-pao-building-then-and-now.html)核对各层的窗格分组，该页照片未打包。</p><p>- mall-pichiu.jpg，9248 × 6936。<a target="_blank" rel="noopener" style="color:#ffda93" href="https://commons.wikimedia.org/wiki/File:2023年8月-碧秋樓A.jpg">2023年8月-碧秋樓A</a>，建園春秋，<a target="_blank" rel="noopener" style="color:#ffda93" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>。原图转角右侧的窗带以 896 × 2496 像素矩形读入 GPU，保持像素一一对应。楼层与开口按航测对位，楼梯间、两端与树后窗格依照同楼照片估算。对应窗帘、反光会重复。</p><p>- mall-shaw.jpg，1990 × 1330。<a target="_blank" rel="noopener" style="color:#ffda93" href="https://commons.wikimedia.org/wiki/File:Sir_Run_Run_Shaw_Hall.jpg">Sir Run Run Shaw Hall</a>，Citobun，<a target="_blank" rel="noopener" style="color:#ffda93" href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>。邵逸夫堂的悬挑面板、格栅和题字分别做透视映射，挑梁有独立进深。侧后方的舞台塔、装卸区与屋顶保留航测模型。另参照<a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.shawfoundationhk.org/uploads/project-cuhk-sir-run-run-shaw-hall.jpg">邵氏基金会近照</a>，该页照片未打包。</p><p>- science-main.jpg 由 Will629 拍攝，<a target="_blank" rel="noopener" style="color:#ffda93" href="https://commons.wikimedia.org/wiki/File:CUHK_University_Mall_20221024.jpg">CUHK University Mall 20221024</a>，<a target="_blank" rel="noopener" style="color:#ffda93" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>。採用維基共享資源提供的 3840 × 2880 JPEG，原攝影檔 4000 × 3000。分段校正校徽、弧形前緣、深窗、欄板、挑底及側翼的水平帶窗。立面以實景整理，略去臨時橫額。南北翼外牆重用同一相片中可辨認的側翼模組，並按航測分別定位圓柱。雙螺旋梯、承托、門廳及鋪地按比例重建。另查對 <a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.sosbrutalism.org/cms/18861501">SOSBrutalism 的建築影像</a>，未將該網站相片打包。</p><p>- science-medletters.jpg 與 science-medarch.jpg 由 Biomedicinal 拍攝，<a target="_blank" rel="noopener" style="color:#ffda93" href="https://commons.wikimedia.org/wiki/File:Cuhk_medical_bldg_1.jpg">Cuhk medical bldg 1</a> 及 <a target="_blank" rel="noopener" style="color:#ffda93" href="https://commons.wikimedia.org/wiki/File:Cuhk_medical_bldg_2.JPG">Cuhk medical bldg 2</a>，<a target="_blank" rel="noopener" style="color:#ffda93" href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>。前者用在窗組和中英樓名，後者用在下層的拱廊。原始攝影只有 633 × 416 及 640 × 480。採用網站提供的 1280 像素寬預覽，預覽沒有增加原照細節。按航空測繪重排 18 跨窗屏、混凝土窗框及遮陽板。背面沿用同樓的窗扇、拱廊實景片段，未能核實各扇窗的實際開關和幕簾狀況。另查閱<a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.med.cuhk.edu.hk/facilities/choh-ming-li-basic-medical-sciences-building">中大醫學院大樓資料</a>。</p><p>- yia-court.jpg，2000 × 1606。<a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/07/TITB-01.jpg">校园发展处庭院原图</a>。用于康本国际学术园西侧开间与遮阳片的定位及纹理。东面按同楼可见开间推算。栏杆、部分反光和室内窗帘会重复。</p><p>- yia-overview.jpg，960 × 720。<a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/07/TITB.jpg">校园发展处双楼远景</a>。从同一张实拍中分别读取两栋楼的对应区域，应用于康本国际学术园顶部、侧面及伍何曼原楼的东南面和侧翼。局部可用像素很少，新增网格、百叶和悬挑构件补充轮廓。校方图片版权归相关权利人。两图见<a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.cdo.cuhk.edu.hk/portfolio/yasumoto-international-academic-park-and-wu-ho-man-yuen-building/">项目页</a>。</p><p>- cyt-street.jpg，4000 × 3000。<a target="_blank" rel="noopener" style="color:#ffda93" href="https://commons.wikimedia.org/wiki/File:HK_STD_%E6%B2%99%E7%94%B0_Sha_Tin_%E9%A6%AC%E6%96%99%E6%B0%B4_Ma_Liu_Shui_%E6%BE%A4%E7%A5%A5%E8%A1%97_Chak_Cheung_Street_CUHK_Cheng_Yu_Tung_Building_n_KMB_bus_stop_n_Hyatt_Regency_June_2025_R12S_01.jpg">郑裕彤楼，2025 年 6 月</a>，Littootze 622 Miammoel，<a target="_blank" rel="noopener" style="color:#ffda93" href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>。按塔楼北面十段弧线分面投影，平面玻璃、楼名与立柱分层处理，街灯等遮挡处重复使用同楼开间。背面未补拍。</p><div id="v11credits"><p>V11 低空细节</p><p>工程樓實景及測繪依據</p><p>三張 Wikimedia Commons 原片隨場景載入，保留原始檔案。投影時局部取樣、校正透視、調整曝光，部分窗格重複使用。各相片的衍生貼圖沿用對應的署名及相同方式分享許可。</p><p>- eng-pair.jpg · <a target="_blank" rel="noopener" style="color:#ffda93" href="https://commons.wikimedia.org/wiki/File:CUHK_engineering_buildings.JPG">CUHK engineering buildings.JPG</a> · Citobun · <a target="_blank" rel="noopener" style="color:#ffda93" href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a> · 2256 × 1496。兩座工程樓南立面，何善衡上部四組淺色板牆、狹窗與兩翼開窗，蒙民偉兩翼窗帶、中央連廊和綠色玻璃。</p><p>- eng-shb.jpg · <a target="_blank" rel="noopener" style="color:#ffda93" href="https://commons.wikimedia.org/wiki/File:CUHK_SHB.JPG">CUHK SHB.JPG</a> · Tlrmq · <a target="_blank" rel="noopener" style="color:#ffda93" href="https://creativecommons.org/licenses/by-sa/2.5/">CC BY-SA 2.5</a> · 2736 × 3648。何善衡北面左翼及入口上方，西面幕牆亦取自此樓玻璃窗。</p><p>- eng-bridge.jpg · <a target="_blank" rel="noopener" style="color:#ffda93" href="https://commons.wikimedia.org/wiki/File:CUHK_SHB_Bridge.JPG">CUHK SHB Bridge.JPG</a> · Tlrmq · <a target="_blank" rel="noopener" style="color:#ffda93" href="https://creativecommons.org/licenses/by-sa/2.5/">CC BY-SA 2.5</a> · 3648 × 2736。何善衡北面天橋所見上層板牆及低層入口。晚間門廳光照保留於照片內。</p><p><a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.cuhk.edu.hk/ugallery/images/milestones/1990s/1991-engineering.jpg">香港中文大學校史館</a>及<a target="_blank" rel="noopener" style="color:#ffda93" href="https://phdforum.se.cuhk.edu.hk/2016/images/cuhk_erb.jpg">中大工程樓群</a>照片只作東側出挑框架、橫窗和背向核心筒位置參考，未打包。</p><p>測繪底圖沿用校園現有香港地政總署三維網格，以水平剖面及垂直射線量度。何善衡東側三組立柱的橫樑並不等距，三者按各自剖面建模。南立面中段較上部後移約 2.4 米。蒙民偉南翼中部有離開主立面約 6.2 米的內凹窗牆。窗框、簷口、遮陽板與通風百葉以實體構件表達。</p><p>東西兩面及部分北面沒有逐窗近攝，使用同樓其他立面的實景局部補足，窗格布置、構件厚度、顏色和遮擋區為近似。原有屋頂設備、內角及天橋仍沿用測繪網格。原片的像素尺寸與畫面輸出尺寸各自獨立，極近距離可見解析度限制。</p><p>香港中文大學醫院與吐露港公路</p><p>依据<a target="_blank" rel="noopener" style="color:#ffda93" href="https://data.gov.hk/en-data/dataset/hk-landsd-openmap-3d-visualisation-map-tile-based-models">地政总署三维测绘</a>的多个高度截面定位医院楼体、南北翼的中央内凹、东西窗带和平台。三张原始 JPEG 分别投影到对应朝向，另建竖向遮阳条、百叶、裙楼入口支柱、玻璃雨篷边缘和外墙转角。中庭、机房、车道等沿用原测绘。</p><p>- 北面用《南华早报》<a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.scmp.com/news/hong-kong/health-environment/article/3169054/coronavirus-hong-kong-500-sample-collection">2022 年报道</a>的<a target="_blank" rel="noopener" style="color:#ffda93" href="https://cdn.i-scmp.com/sites/default/files/d8/images/canvas/2022/03/03/816dfc0a-a577-494e-8d4f-bfa59a07377d_0c42f09f.jpg">西北侧航拍</a>，文件 med-north.jpg，2000 × 1333。依照片校正伍宜孙伉俪楼、陈廷骅基金会大楼、赛马会医疗大楼及中央标志。</p><p>- 南面及西面用《南华早报》<a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.scmp.com/news/hong-kong/health-environment/article/3298775/university-hospital-hong-kong-seeks-more-time-repay-hk4-billion-loan">2025 年报道</a>的<a target="_blank" rel="noopener" style="color:#ffda93" href="https://cdn.i-scmp.com/sites/default/files/d8/images/canvas/2025/02/14/d3fa3b71-fdf7-4862-92a6-b065507e6737_dad77e72.jpg">西南侧航拍</a>，文件 med-south.jpg，4095 × 2730。分段校正朝车站的楼名、外墙百叶、入口和南面玻璃幕墙。</p><p>- 东面用《香港商报》<a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.hkcd.com/userfiles/1608284670.jpg">东南角航拍</a>，文件 med-east.jpg，2048 × 1150。校正朝公路的双翼窗带、侧墙楼名和露台。</p><p>- 吐露港公路西侧、单车径旁约 13 × 9.5 米的小楼只有测绘能确认尺度和轮廓。采用简化混凝土外墙和压顶，阴影、分缝和颜色为近似，未辨明门窗或建筑用途。</p><p>原图版权归各自权利人，未核实公开分发许可。照片角度、拍摄年份及清晰度不一，转角、侧向可见面、低层和绿化遮挡的局部以同楼邻近窗格或墙段补齐。照片中的反光固定，不能视为每个方向都达到独立原生 4K 的实测纹理。</p><p>利黃瑤璧樓</p><p><a target="_blank" rel="noopener" style="color:#ffda93" href="https://cuhk.edu.hk/chi/yue20/info_directions.html">香港中文大學第二十屆國際粵方言研討會交通指引</a>刊载了从大学站 A、C 出口朝向利黄瑶璧楼的<a target="_blank" rel="noopener" style="color:#ffda93" href="https://cuhk.edu.hk/chi/yue20/ELB.jpg">原始实景照片</a>。存档为 est.jpg，原图 5312 × 2988 像素，EXIF 显示拍摄日期为 2015 年 11 月 11 日。主体白色窗带、中央红褐色竖带及两端楼梯可辨，底层部分被树遮挡，背面不可见。网页未列出摄影者或开放授权，版权归原权利人，未确认公开再分发许可。</p><p>信和樓與王福元樓</p><p><a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.avsu.cuhk.edu.hk/zh-hant/classroom_service/lower_level/">香港中文大学视听服务组校园底层课室列表</a>载有两栋楼的正面实拍。二者白色墙砖、红色遮阳板及突出窗台相似，楼名可据入口题字区分。<a target="_blank" rel="noopener" style="color:#ffda93" href="https://cuhk.edu.hk/cdo/bldgdir.htm">中大校园发展处楼宇名录</a>中，C3d 为信和樓，C3b 为王福元樓，英文名为 Wong Foo Yuan Building。</p><p>- <a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.avsu.cuhk.edu.hk/cache/img/8b1dc13b46f33c45283382e1e0752200.jpg">信和樓入口与庭院</a>存为 sino.jpg，780 × 519。可见两翼、弧形玻璃砖窗、中央凸窗及入口雨篷，低层被树和平台遮挡。</p><p>- <a target="_blank" rel="noopener" style="color:#ffda93" href="https://www.avsu.cuhk.edu.hk/cache/img/3679e826133818fd08504b6ef85d0848.jpg">王福元樓正面</a>存为 wong.jpg，780 × 519。可见入口题字、凸窗、红色水平遮阳板及两翼部分窗列，照片未覆盖顶层和背面。</p><p>两张照片为校方网页原始文件，文件说明分别为 IMG_20200619_092149_1 和 IMG_20200619_092454。网页版权标注为 © 1998–2020 Audio Visual Services Unit, Registry, The Chinese University of Hong Kong，未另列摄影者或照片开放授权，未确认公开分发许可。</p><p>新增照片以原 JPEG 保存。利黄瑶璧楼的正面按三段白色翼楼和两条红色窗列投影，树后局部借用同立面相邻窗列。信和楼及王福元楼按各自的窗带、凸窗和遮阳板分开投影，部分侧翼和遮挡处使用同楼局部片段。背面未取得独立正射照片。</p><p>其他校舍按香港特区政府地政总署三维实景模型中直墙的实测纹理推算窗带、高度和分格。分格、窗台厚度和玻璃反射为近似视觉重建，不是逐窗摄影或竣工测量。地图及照片的年份可能不同，部分窗户、树冠与基座仍缺乏细节。仅供本地体验，未核实开放授权的照片在发布前须另获许可。</p></div></details>
     </section>
   </div>
   <div id="tcResetBox" hidden class="tc-glass tc-ui">${button('tcReset', 'reset', '恢复取景 · R', '恢复取景')}</div>
   <div id="scenicCredit" lang="zh-HK">© 香港特別行政區政府地政總署　·　Mapzen / USGS　·　Copernicus Sentinel 2025</div>`;
  atlas.append(ui);
  const deck = flightDeck(scene, sound);
  let manual = true,
    high = $('start4k')?.checked ?? !matchMedia('(pointer: coarse)').matches,
    help = false,
    tipTimer,
    showTip = false;
  const cam = aerialCamera(),
    ahead = aerialCamera(),
    lens = makeLens();
  const shots = $('tcShots');
  const cursors = new Map();
  const speeds = [1, 1.5, 2, 0.5, 0.75];
  const start = 31.35 * step;
  const sights = [...chapters, ...approaches];
  const order = [
    sights.length-3,sights.length-2,sights.length-1,
    chapters.length - 1,
    ...chapters.slice(0, -1).map((_, i) => i),
    ...approaches.slice(0,-3).map((_, i) => i + chapters.length),
  ];
  let on = false,
    running = true,
    clean = false,
    warm = false,
    ready = false;
  let time = start,
    last = 0,
    focusTime = 0,
    stamp = 0,
    speed = 0,
    current = -1;
  let jumpTo = null,
    jumpStart = 0,
    hideTimer,
    nameTimer,
    releaseAt = 0;
  let colour = 0,
    angle = 0,
    tilt = 0,
    zoom = 1,
    aim = 0,
    rise = 0,
    scale = 1;
  const details = closeups(
    ui,
    canvas,
    mark,
    (fromHome) => {
      if (fromHome) return close();
      last = focusTime = 0;
      controls();
      canvas.focus({ preventScroll: true });
    },
    (i) => {
      manual = true;
      running = true;
      last = focusTime = 0;
      restore(true);
      controls();
      skip(i);
      canvas.focus({ preventScroll: true });
    },
    button,
  );
  function inspect(direct = false) {
    if (!direct && (!ready || jumpTo !== null)) return;
    if (clean) setClean(false);
    guide(false);
    cursors.clear();
    deck.stop();
    clearTimeout(hideTimer);
    clearTimeout(tipTimer);
    ui.classList.remove('rest', 'tip', 'cut');
    atlas.classList.remove('noCursor');
    details.enter(direct);
    last = focusTime = 0;
    mark();
  }
  $('tcDetail').onclick = () => inspect();
  function wake() {
    if (!on || clean || !ready || details.active) return;
    ui.classList.remove('rest');
    atlas.classList.remove('noCursor');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!on || manual || !shots.hidden || !running || cursors.size || ui.matches(':has(:focus-visible)'))
        return;
      ui.classList.add('rest');
      atlas.classList.add('noCursor');
    }, 3600);
  }
  function caption(i, again = false) {
    if (current === i && !again) return;
    current = i;
    const c = chapters[i];
    $('tcName').textContent = c.cn;
    $('tcEn').textContent = c.en;
    for (const b of shots.children) b.setAttribute('aria-pressed', String(+b.dataset.i === i));
    ui.classList.add('titleOn');
    clearTimeout(nameTimer);
    nameTimer = setTimeout(() => ui.classList.remove('titleOn'), 5200);
  }
  function setClean(value) {
    clean = value;
    ui.classList.toggle('clean', clean);
    atlas.classList.toggle('noCursor', clean);
    if (clean) {
      menu(false);
      canvas.focus({ preventScroll: true });
    } else {
      wake();
      if (current >= 0) caption(current, true);
    }
  }
  function menu(value) {
    deck.release();
    shots.hidden = !value;
    $('tcMenu').setAttribute('aria-expanded', String(value));
    if (value) {
      if (manual)
        for (const button of shots.children)
          button.setAttribute('aria-pressed', String(sights[Number(button.dataset.i)].pin === deck.region));
      const b = shots.querySelector('[aria-pressed=true]');
      if (!b) shots.scrollTop = 0;
      if (b) shots.scrollTop = b.offsetTop - shots.clientHeight * 0.5 + b.offsetHeight / 2;
    }
    wake();
  }
  const controls = () => {
    ui.classList.toggle('manual', manual);
    $('chooseMode').textContent = manual ? '自动巡航' : '自由驾驶';
    $('tcQuality').setAttribute('aria-pressed', String(high));
    $('tcAudio').innerHTML = svg(sound?.muted ? glyph.quiet : glyph.sound);
    $('tcAudio').setAttribute('aria-pressed', String(!sound?.muted));
    const p = $('tcPlay');
    p.innerHTML = svg(running ? glyph.pause : glyph.play);
    p.title = running ? '暂停 · 空格' : '继续 · 空格';
    p.setAttribute('aria-label', p.title);
    $('tcSpeed').textContent = speeds[speed] + '×';
    $('tcWarm').setAttribute('aria-pressed', String(warm));
    ui.classList.toggle('holding', !running);
    wake();
    mark();
  };
  function restore(immediate = false) {
    aim = rise = 0;
    scale = 1;
    releaseAt = 0;
    $('tcResetBox').hidden = true;
    if (immediate) {
      angle = tilt = 0;
      zoom = 1;
    }
    mark();
  }
  function toggle() {
    if (help) {
      guide(false);
      return;
    }
    deck.release();
    running = !running;
    if (running) {
      if (aim || rise || scale !== 1) releaseAt = performance.now() + 1200;
    }
    last = performance.now();
    menu(false);
    controls();
  }
  function skip(i) {
    if (!ready) return;
    jumpTo = manual ? i : (i + chapters.length) % chapters.length;
    jumpStart = performance.now();
    menu(false);
    ui.classList.add('cut');
    ui.classList.remove('titleOn');
    restore(true);
    stamp = 0;
    mark();
  }
  for (const i of order) {
    const b = document.createElement('button');
    b.innerHTML = '<em></em><span lang="zh-HK">' + (i>=sights.length-3?'进场 · ':'')+ sights[i].cn + '</span>';
    if (i >= chapters.length) b.className = 'offRoute';
    b.dataset.i = i;
    b.onclick = () => {
      skip(i);
      canvas.focus({ preventScroll: true });
    };
    shots.append(b);
  }
  function intro() {
    clearTimeout(tipTimer);
    ui.classList.toggle('tip', manual);
    tipTimer = setTimeout(() => ui.classList.remove('tip'), 5500);
  }
  function guide(value) {
    deck.release();
    menu(false);
    $('tcInstructions').hidden = !value;
    help = value;
    last = 0;
    mark();
    wake();
  }
  function mode() {
    if (!ready || jumpTo !== null) return;
    deck.release();
    cursors.clear();
    manual = !manual;
    ui.classList.remove('rest');
    atlas.classList.remove('noCursor');
    if (manual) {
      restore(true);
      deck.fromShot(time);
      intro();
    } else {
      const p = deck.pos;
      let near = 0,
        best = Infinity;
      for (let t = 0; t < duration; t += 0.65) {
        const [x, y, z] = sample(t),
          d = (x - p.x) ** 2 + (z - p.z) ** 2 + 0.3 * (y - p.y) ** 2;
        if (d < best) {
          best = d;
          near = t;
        }
      }
      deck.stop();
      time = near;
      restore(true);
      current = -1;
    }
    last = focusTime = 0;
    menu(false);
    controls();
  }
  function open(resume = false, direct = false) {
    if ($('start4k')) high = $('start4k').checked;
    showTip = !resume;
    if (resume) {
      on = true;
      ready = false;
      ui.hidden = false;
      help = false;
      shots.hidden = true;
      ui.className = 'starting';
      clean = false;
      jumpTo = null;
      atlas.classList.add('tourOn');
      canvas.focus({ preventScroll: true });
      last = focusTime = 0;
      quality(high);
      controls();
      return;
    }
    guide(false);
    manual = true;
    deck.reset(undefined, 15, 0, true);
    on = true;
    quality(high);
    running = true;
    ready = false;
    clean = false;
    warm = false;
    speed = 0;
    time = start;
    current = -1;
    last = focusTime = stamp = 0;
    colour = 0;
    jumpTo = null;
    ui.hidden = false;
    ui.className = 'starting';
    shots.hidden = true;
    atlas.classList.add('tourOn');
    canvas.focus({ preventScroll: true });
    restore(true);
    controls();
    for (const id of ['tcQuality', 'cvQuality']) {
      $(id).textContent = high ? '4K' : '流畅';
      $(id).setAttribute('aria-pressed', String(high));
    }
    if (direct) {
      showTip = false;
      inspect(true);
    }
  }
  function close(map = false) {
    if (!on) return;
    clearTimeout(nameTimer);
    clearTimeout(tipTimer);
    deck.stop();
    clearTimeout(hideTimer);
    on = false;
    quality($('start4k')?.checked ?? !matchMedia('(pointer: coarse)').matches);
    ui.hidden = true;
    ready = false;
    atlas.classList.remove('tourOn', 'noCursor');
    lens.close();
    cursors.clear();
    if (map) showMap(manual ? deck.region : (chapters[current]?.pin ?? -1), manual ? deck.pos : null);
    else leave();
  }
  $('tcHelp').onclick = () => guide(!help);
  $('closeGuide').onclick = () => guide(false);
  $('tcInstructions').onclick = (e) => {
    if (e.target === $('tcInstructions')) guide(false);
  };
  $('tcCamera').onclick = () => {
    deck.changeView();
    focusTime = 0;
    mark();
  };
  $('tcMode').onclick = mode;
  $('tcQuality').onclick = () => {
    high = !high;
    if ($('start4k')) $('start4k').checked = high;
    if (details.active) details.refresh();
    quality(high);
    focusTime = 0;
    controls();
  };
  $('tcAudio').onclick = () => {
    $('sound').click();
    controls();
  };
  $('tcHome').onclick = () => close();
  $('tcMap').onclick = () => close(true);
  $('tcFull').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
    wake();
  };
  if (!document.fullscreenEnabled) $('tcFull').hidden = true;
  $('tcPlay').onclick = toggle;
  $('tcReset').onclick = () => {
    restore();
    wake();
  };
  $('tcSpeed').onclick = () => {
    speed = (speed + 1) % speeds.length;
    controls();
  };
  $('tcMenu').onclick = () => menu(shots.hidden);
  $('tcMenu').setAttribute('aria-controls', 'tcShots');
  $('tcPrev').onclick = () => skip((jumpTo ?? current) - 1);
  $('tcNext').onclick = () => skip((jumpTo ?? current) + 1);
  $('tcWarm').onclick = () => {
    warm = !warm;
    controls();
  };
  $('tcHide').onclick = () => setClean(true);
  ui.addEventListener('pointermove', wake);
  ui.addEventListener('focusin', wake);
  ui.addEventListener('focusout', wake);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    deck.release();
  });
  window.addEventListener('blur', () => {
    cursors.clear();
    last = 0;
  });
  function key(e) {
    if (details.active) return details.key(e);
    if (!ready && e.code !== 'Escape') return;
    if (jumpTo !== null && e.code !== 'Escape') return;
    if (!help && e.code === 'KeyV') {
      e.preventDefault();
      if (!e.repeat) inspect();
      return;
    }
    if (e.code === 'Slash' && !e.repeat) {
      e.preventDefault();
      guide(!help);
      return;
    }
    if (help) {
      e.preventDefault();
      if (e.code === 'Escape' || e.code === 'Space') guide(false);
      return;
    }
    if(manual&&e.code==='KeyL'){
      e.preventDefault();
      if(!e.repeat){
        running=true;controls();skip(sights.length-3);
        ui.classList.remove('tip');
      }
      return;
    }
    if (manual && e.code === 'KeyR') {
      e.preventDefault();
      if (!e.repeat) {
        deck.reset(undefined, 15, 0, true);
        menu(false);
        last = focusTime = 0;
        mark();
        intro();
      }
      return;
    }
    if (manual && shots.hidden && running && deck.key(e)) {
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyC' && manual && !e.repeat) {
      $('tcCamera').click();
      return;
    }
    if (manual && e.code.startsWith('Arrow')) {
      e.preventDefault();
      return;
    }

    if (e.code === 'Tab') {
      if (clean) setClean(false);
      wake();
      return;
    }
    if (e.code === 'Escape') {
      e.preventDefault();
      if (!shots.hidden) menu(false);
      else close();
      return;
    }
    const bindings = {
      Space: 'tcPlay',
      KeyP: 'tcPlay',
      ArrowRight: 'tcNext',
      ArrowLeft: 'tcPrev',
      KeyM: 'tcMap',
      KeyG: 'tcMode',
      KeyB: 'tcAudio',
      KeyU: 'tcQuality',
      KeyF: 'tcFull',
      KeyK: 'tcWarm',
      KeyR: 'tcReset',
    };
    if (e.code === 'KeyH') {
      e.preventDefault();
      if (!e.repeat) setClean(!clean);
      return;
    }
    if (!bindings[e.code]) return;
    e.preventDefault();
    if (!e.repeat) $(bindings[e.code]).click();
  }
  function changed() {
    releaseAt = performance.now() + 2600;
    $('tcResetBox').hidden = false;
    mark();
    wake();
  }
  function pointer(e, kind) {
    if (details.active) return details.pointer(e, kind);
    if (manual) {
      if (kind === 'down') {
        if (help || !ready || jumpTo !== null) return;
        if (!shots.hidden) {
          menu(false);
          return;
        }
        if (clean && e.pointerType === 'touch' && e.clientY < 90) {
          setClean(false);
          return;
        }
        canvas.focus({ preventScroll: true });
        canvas.setPointerCapture(e.pointerId);
        cursors.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (!running && !e.altKey && e.button !== 2) return;
      }
      if (kind === 'up') {
        const p = cursors.get(e.pointerId);
        cursors.delete(e.pointerId);
        if (p && clean && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 4) setClean(false);
      }
      deck.pointer(e, kind);
      if (cursors.size || kind === 'up') mark();
      return;
    }
    if (kind === 'move' && e.pointerType === 'mouse') wake();
    const p = cursors.get(e.pointerId);
    if (kind === 'down') {
      if (!ready || jumpTo !== null) return;
      if (!shots.hidden) {
        menu(false);
        return;
      }
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(e.pointerId);
      cursors.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        moved: 0,
        unhide: clean || ui.classList.contains('rest'),
      });
      wake();
      return;
    }
    if (!p) return;
    if (kind === 'up') {
      cursors.delete(e.pointerId);
      if (e.type === 'pointerup' && p.moved < 5 && !cursors.size) {
        if (p.unhide) setClean(false);
        else setClean(true);
      } else if (releaseAt) releaseAt = performance.now() + 2350;
      return;
    }
    const x = e.clientX,
      y = e.clientY,
      dx = x - p.x,
      dy = y - p.y;
    p.moved += Math.hypot(dx, dy);
    if (cursors.size >= 2) {
      const q = Array.from(cursors.values()).find((v) => v !== p);
      const factor = Math.hypot(p.x - q.x, p.y - q.y) / Math.max(6, Math.hypot(x - q.x, y - q.y));
      scale = clamp(scale * clamp(factor, 0.7, 1.4), 0.48, 1.36);
      q.moved = p.moved = 16;
    } else {
      const fac = ((cam.fov * Math.PI) / 180 / innerHeight) * 1.12;
      aim -= dx * fac;
      rise -= dy * fac;
      rise = clamp(rise, -0.75, 1.15);
    }
    p.x = x;
    p.y = y;
    if (p.moved > 2) changed();
  }
  function scroll(e) {
    if (details.active) return details.scroll(e);
    if (!ready || jumpTo !== null) return;
    if (manual) {
      if ((running || e.ctrlKey) && !help && shots.hidden) {
        deck.wheel(e, !running);
        mark();
      }
      return;
    }
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY))
      aim += clamp(unit * e.deltaX * 0.002, -0.12, 0.12);
    else
      scale = clamp(
        scale * Math.exp(clamp(unit * e.deltaY * (e.ctrlKey ? 0.009 : 0.00125), -0.25, 0.25)),
        0.48,
        1.36,
      );
    changed();
  }
  const easing = () =>
    Math.abs(aim - angle) +
      Math.abs(rise - tilt) +
      Math.abs(scale - zoom) +
      Math.abs(colour - Number(warm)) >
    0.0001;
  function frame(now, earth, renderer, first) {
    const dt = last ? clamp((now - last) / 1000, 0, 0.1) : 0;
    last = now;
    deck.init(earth);
    earth.high(high, canvas.height);
    if (details.active) {
      const wait = details.draw(renderer, earth, scene, cam, lens, first, colour);
      if (first && !wait) {
        ready = true;
        ui.classList.remove('starting');
      }
      return wait;
    }
    const cutting = jumpTo !== null;
    if (cutting) {
      if (!stamp) {
        const focusAt = [
          0.6, 2.68, 7.18, 9.04, 10.73, 12.83, 15.45, 17.05, 18.16, 20.05, 22.55, 24.3, 27.06, 28.92,
        ];
        if (manual && sights[jumpTo].pose) {
          deck.reset(sights[jumpTo].pose, sights[jumpTo].speed, sights[jumpTo].pin, jumpTo>=sights.length-3);
        } else {
          time = jumpTo === chapters.length - 1 ? start : focusAt[jumpTo] * step;
          if (manual) deck.fromShot(time, true, sights[jumpTo].pin);
        }
        stamp = 1;
        focusTime = 0;
      }
    } else if (!manual && !first && running && !help && !document.hidden && !cursors.size && shots.hidden)
      time = (time + dt * speeds[speed]) % duration;
    if (running && releaseAt && now > releaseAt && !cursors.size) {
      angle = Math.atan2(Math.sin(angle), Math.cos(angle));
      restore();
    }
    const ease = 1 - Math.exp(-dt * (releaseAt ? 12 : 2.7));
    angle += (aim - angle) * ease;
    tilt += (rise - tilt) * ease;
    zoom += (scale - zoom) * ease;
    colour += (Number(warm) - colour) * (1 - Math.exp(-dt * 4));
    const drive = manual && !first && !cutting && !help && running && shots.hidden && !document.hidden;
    const { target, dist } = manual
      ? deck.update(cam, ahead, dt, now, drive)
      : compose(cam, time, angle, tilt, zoom);
    if (
      !focusTime ||
      now - focusTime > (manual ? 83 : 115) ||
      frame.ratio !== cam.aspect ||
      (!manual && cursors.size) ||
      easing()
    ) {
      if (!manual) compose(ahead, time + 1.8 * speeds[speed], angle, tilt, zoom);
      earth.focus(cam, target, dist, 'tour', ahead);
      focusTime = now;
      frame.ratio = cam.aspect;
    }
    if (first || cutting) {
      const s = earth.stats();
      if (s.active + s.pending || (cutting && now - jumpStart < 285)) return first;
    }
    lens.render(renderer, scene, cam, dist, colour, manual ? deck.time : time);
    if (first) {
      ready = true;
      if (showTip) intro();
      ui.classList.remove('starting');
      wake();
    }
    if (cutting) {
      jumpTo = null;
      ui.classList.remove('cut');
      stamp = 0;
      wake();
    }
    if (!manual)
      caption(
        chapters.findLastIndex((p) => p.t <= time),
        cutting,
      );
    return false;
  }
  return {
    open,
    frame,
    key,
    pointer,
    scroll,
    get active() {
      return on;
    },
    get idle() {
      if (details.active) return !details.waiting;
      return (!running || help || !shots.hidden) && !easing() && jumpTo === null && !cursors.size;
    },
  };
}
