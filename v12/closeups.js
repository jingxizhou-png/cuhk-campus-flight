import * as T from 'three';
// Positions and targets in survey metres. Each shot is a live view of the flight
// scene, including the terrain underneath the roofline.
const stops = [
  ['崇基禮拜堂 · 西門', 'Chung Chi Chapel / West entrance', 13, [181, 36.5, 386, 196, 36, 386, 49]],
  ['崇基禮拜堂 · 南廊', 'Chung Chi Chapel / South gallery', 13, [235, 37.2, 419, 224, 33.2, 393, 41]],
  ['錢穆圖書館 · 北翼', 'Ch’ien Mu Library / North elevation', 6, [392, 162, -254, 379, 152, -231, 48]],
  ['錢穆圖書館 · 東翼', 'Ch’ien Mu Library / East elevation', 6, [416, 157, -222, 390, 151, -217, 42]],
  ['胡忠圖書館 · 東翼', 'Wu Chung Library / East elevation', 2, [22, 150, -175, -3, 148, -154, 48]],
  ['胡忠圖書館 · 南側', 'Wu Chung Library / South elevation', 2, [-33, 151, -124, -10, 148, -151, 47]],
  [
    '逸夫大講堂 · 東牆',
    'Shaw College Lecture Theatre / East wall',
    15,
    [-312, 91, -336, -329, 88.4, -323, 43],
  ],
  [
    '逸夫大講堂 · 西翼',
    'Shaw College Lecture Theatre / West wing',
    15,
    [-379, 91, -332, -357, 85, -322, 39],
  ],
  [
    '晨興書院 · 格林伯格樓東端',
    'Morningside College / Greenberg east end',
    19,
    [614.5, 74.1, 26.1, 595.7, 71.5, 33.15, 53],
  ],
  ['晨興書院 · 高座西立面', 'Morningside College / High Block west', 19, [525, 80, 59, 555, 82, 71, 60]],
  ['善衡書院 · 何添堂北面', 'S.H. Ho College / Ho Tim Hall north', 20, [508, 90, 82, 536, 86, 102, 65]],
  [
    '善衡書院 · 利國偉堂西南角',
    'S.H. Ho College / Lee Quo Wei Hall southwest',
    20,
    [469, 90, 150, 499, 79, 136, 56],
  ],
  [
    '和聲書院 · 臨山背牆',
    'Lee Woo Sing College / Hillside elevation',
    16,
    [-98.6626, 138, -239.3547, -78.2312, 119, -293.1929, 51],
  ],
  [
    '和聲書院 · 北座山坡側',
    'Lee Woo Sing College / North block and hillside podium',
    16,
    [-109.6142, 128, -370.4465, -56.8559, 111, -340.0234, 44],
  ],
  [
    '伍宜孫書院 · 西翼轉角',
    'Wu Yee Sun College / West wing corner',
    17,
    [-306.9592, 137, -253.4535, -253.3919, 124, -286.4919, 49],
  ],
  [
    '伍宜孫書院 · 東翼外牆',
    'Wu Yee Sun College / East wing elevation',
    17,
    [-143.5581, 134, -309.9342, -211.2672, 120, -300.5814, 49],
  ],
  ['敬文書院 · 臨山背牆', 'CW Chu College / Hillside', 18, [162, 37, -609, 156, 33, -619, 49]],
  ['敬文書院 · 西翼轉角', 'CW Chu College / West wing', 18, [121, 46, -679, 140, 31, -657, 44]],
  ['大學圖書館 · 南立面', 'University Library / South elevation', 1, [10, 116, 54, 5, 111, 20, 40]],
  ['大學圖書館 · 東南折角', 'University Library / Southeast corner', 1, [33, 117, 38, 19, 113, 20, 44]],
  ['崇基學院 · 崇基禮拜堂', 'Chung Chi College / Chapel', 13, [259, 41, 403, 232, 34, 391, 47]],
  [
    '新亞書院 · 錢穆圖書館',
    'New Asia College / Ch’ien Mu Library',
    6,
    [323, 150, -221, 357, 149, -217, 43],
  ],
  ['聯合書院 · 胡忠圖書館', 'United College  /  Wu Chung Library', 2, [-63, 147, -153, -16, 149, -153, 40]],
  ['逸夫書院 · 大講堂', 'Shaw College  /  Lecture Theatre', 15, [-345, 89, -369, -344, 86, -327, 39]],
  ['晨興書院 · 宿舍與庭院', 'Morningside College / Courtyard', 19, [596, 72, 78, 572, 69, 47, 56]],
  ['善衡書院 · 宿舍', 'S.H. Ho College / Residence halls', 20, [567, 92, 174, 521, 79, 128, 47]],
  [
    '和聲書院 · 綠庭',
    'Lee Woo Sing College / Green Courtyard',
    16,
    [-100.8545, 118, -340.3754, -65.1036, 109, -309.0884, 51],
  ],
  [
    '伍宜孫書院 · 雙翼院舍',
    'Wu Yee Sun College / Twin blocks',
    17,
    [-214.8817, 135, -402.8748, -230.6818, 119, -300.8534, 42],
  ],
  ['崇基學院 · 禮拜堂花磚', 'Chung Chi College / Chapel screens', 13, [251, 44, 414, 222, 33, 391, 49]],
  ['新亞書院 · 圓形廣場', 'New Asia College / Amphitheatre', 6, [346, 144, -174, 362, 143, -187, 49]],
  ['晨興書院 · 弧形立面', 'Morningside College / Greenberg Building', 19, [572, 69, 66, 574, 70, 51, 56]],
  ['善衡書院 · 草坪', 'S.H. Ho College / Lawn', 20, [546.2, 65, 134, 536, 63.51, 119, 68]],
  [
    '和聲書院 · 正門',
    'Lee Woo Sing College / Entrance',
    16,
    [-33.0727, 109, -312.8323, -54.088, 105, -311.0004, 51],
  ],
  [
    '伍宜孫書院 · 露天廣場',
    'Wu Yee Sun College / Amphitheatre',
    17,
    [-231.3592, 110, -329.7072, -226.0498, 111, -289.5598, 52],
  ],
  ['敬文書院', 'CW Chu College', 18, [170, 56, -729, 161, 33, -639, 45]],
  ['敬文書院 · 入口廣場', 'CW Chu College  /  Piazza', 18, [166, 26, -690, 163, 21.8, -645, 43]],
  ['新亞書院 · 院名牆', 'New Asia College / Memorial wall', 6, [355, 150, -188, 346, 142, -172, 53]],
  ['聯合書院', 'United College', 2, [-16, 165, -46, -38, 149, -105, 41]],
  ['聯合書院 · 淑女塔', 'United College  /  Lady Tower', 3, [60, 165, -114, 36.02, 168, -147.43, 56]],
  [
    '新亞書院 · 君子塔',
    'New Asia College  /  Gentleman Tower',
    7,
    [414, 164, -104, 384.69, 168, -134.26, 55],
  ],
  ['逸夫書院', 'Shaw College', 15, [-337, 102, -388, -382, 80, -438, 48]],
  ['和聲書院', 'Lee Woo Sing College', 16, [-109, 151, -249, -78, 124, -291, 50]],
  ['伍宜孫書院', 'Wu Yee Sun College', 17, [-160, 143, -249, -205, 121, -294, 50]],
  ['晨興書院', 'Morningside College', 19, [613, 99, 33, 567, 82, 66, 51]],
  ['善衡書院', 'S.H. Ho College', 20, [567, 88, 195, 513, 74, 132, 47]],
  [
    '崇基學院 · 牟路思怡圖書館',
    'Chung Chi College  /  Elisabeth Luce Moore Library',
    12,
    [436, 33, 383, 391, 22, 341, 38],
  ],
  ['崇基學院 · 未圓湖', 'Chung Chi College  /  Lake Ad Excellentiam', 23, [500, 23, 392, 455, 8, 376, 42]],
  ['大學圖書館', 'University Library', 1, [80, 119, 8, 23, 111, 0, 37]],

// V10 Academic views
  ["田家炳樓 · 西南角", "Tin Ka Ping / Southwest", 1, [-76, 123, 65, -40, 120, 2, 52]],
  ["田家炳樓 · 高層窗帶", "Tin Ka Ping / Upper floors", 1, [-73, 138, 41, -39, 129, 0, 46]],
  ["馮景禧樓 · 北面入口", "Fung King Hey / North entrance", 28, [-174, 131, -41, -177, 124, -6, 48]],
  ["馮景禧樓 · 南面", "Fung King Hey / South elevation", 28, [-182, 138, 43, -177, 127, 1, 42]],
  ["李兆基樓 · 東南角", "Lee Shau Kee / Southeast", 29, [-55, 137, 38, -91, 128, -4, 51]],
  ["李兆基樓 · 北側連橋", "Lee Shau Kee / North bridge", 29, [-63, 135, -56, -99, 126, -14, 47]],
  ["兆龍樓 · 西側斜窗簷", "Sui Loong Pao / West window hoods", 0, [46, 115, -10, 80, 110, -25, 30]],
  ["兆龍樓 · 東北轉角", "Sui Loong Pao / Northeast corner", 0, [122, 116, -48, 98, 110, -28, 33]],
  ["碧秋樓 · 道路側背牆", "Pi Ch’iu / Roadside elevation", 0, [123, 118, -54, 154, 109, -32, 40]],
  ["碧秋樓 · 北側近窗", "Pi Ch’iu / North window detail", 0, [166, 112, -46, 145, 109, -33, 50]],
  ["邵逸夫堂 · 懸挑外牆", "Sir Run Run Shaw Hall / Cantilever", 7, [225, 109.5, -20, 235, 108, -49, 40]],
  ["康本國際學術園 · 庭院", "Yasumoto International Academic Park / West", 25, [582, 56, 357, 628, 50, 359, 45]],
  ["康本國際學術園 · 東面", "Yasumoto International Academic Park / East", 25, [671, 57, 326, 644, 55, 346, 54]],
  ["伍何曼原樓 · 東南面", "Wu Ho Man Yuen Building / Southeast", 26, [706, 46, 368, 701, 45, 320, 48]],
  ["鄭裕彤樓 · 弧形外牆", "Cheng Yu Tung Building / Arc", 27, [628, 45, 774, 598, 51, 790, 48]],
  ["鄭裕彤樓 · 樓名與轉角", "Cheng Yu Tung Building / North corner", 27, [588, 55, 730, 585, 44, 781, 48]],
  ["科學館 · 百萬大道東端", "University Science Centre / West fan", 8, [271.1, 104.1, 1.1, 298, 107.87, 1.1, 38]],
  ["科學館 · 南翼帶窗", "Science Centre / South gallery", 8, [291.3, 109, 48.5, 302, 109, 35, 40]],
  ["李卓敏基本醫學大樓 · 北面拱廊", "Basic Medical Sciences / North arcade", 8, [389.5, 108.9, -28.5, 397.2, 111.35, -9.1, 52]],
  ["李卓敏基本醫學大樓 · 南牆", "Basic Medical Sciences / South elevation", 8, [430, 119, 34, 424, 115, 12, 37]],
  ["何善衡工程學大樓 · 北面天橋入口", "Ho Sin-Hang / North entrance", 29, [255, 106, 97, 251, 100, 143, 40]],
  ["何善衡工程學大樓 · 南面退台", "Ho Sin-Hang / South recess", 29, [233, 116, 240, 244, 96, 194, 50]],
  ["何善衡工程學大樓 · 東面出挑框架", "Ho Sin-Hang / East frames", 29, [295, 102, 213, 254, 98, 170, 43]],
  ["蒙民偉工程學大樓 · 南面連廊", "William M.W. Mong / South link", 30, [311, 97, 223, 310, 81, 174, 42]],
  ["蒙民偉工程學大樓 · 東南轉角", "William M.W. Mong / Southeast corner", 30, [363, 98, 193, 316, 83, 166, 41]],
  ["蒙民偉工程學大樓 · 東北側樓梯間", "William M.W. Mong / Northeast core", 30, [345, 100, 113, 316, 87, 147, 46]],
  ["香港中文大學醫院 · 起飛方向", "CUHK Medical Centre / Takeoff", 31, [878, 25, 376, 774, 27, 548, 36]],
  ["香港中文大學醫院 · 東北角", "CUHK Medical Centre / Northeast", 31, [790, 54, 559, 663, 43, 657, 41]],
  ["香港中文大學醫院 · 北立面", "CUHK Medical Centre / North", 31, [697, 47, 529, 665, 48, 660, 46]],
  ["香港中文大學醫院 · 南入口", "CUHK Medical Centre / South entrance", 31, [725, 54, 808, 659, 44, 672, 42]],
  ["香港中文大學醫院 · 西端", "CUHK Medical Centre / Station side", 31, [512, 51, 624, 665, 42, 667, 42]],
  ["利黃瑤璧樓 · 東北面", "Esther Lee / Northeast", 33, [392.674, 69.426, 584.444, 372.457, 55.079, 607.882, 49]],
  ["利黃瑤璧樓 · 西北翼", "Esther Lee / West wing", 33, [325.471, 72.683, 638.053, 350.669, 55.028, 608.78, 49]],
  ["利黃瑤璧樓 · 西南側", "Esther Lee / Southwest", 33, [335.435, 77.62, 664.281, 364.288, 57.56, 630.797, 49]],
  ["信和樓 · 內角", "Sino Building / Corner", 34, [262.435, 54.593, 446.407, 245.073, 45.411, 432.267, 49]],
  ["信和樓 · 西面", "Sino Building / West elevation", 34, [204.701, 62.954, 461.859, 221.511, 50.449, 441.142, 49]],
  ["信和樓 · 東面", "Sino Building / East elevation", 34, [267.044, 64.087, 421.707, 245.029, 48.076, 448.674, 49]],
  ["信和樓 · 側翼", "Sino Building / Side wing", 34, [210.157, 66.297, 481.637, 229.652, 52.0, 457.745, 49]],
  ["王福元樓 · 內庭", "Wong Foo Yuan / Courtyard", 35, [286.386, 54.607, 472.461, 270.15, 42.557, 492.286, 49]],
  ["王福元樓 · 東北角", "Wong Foo Yuan / Northeast", 35, [307.756, 55.726, 469.356, 289.778, 42.484, 491.329, 49]],
  ["梅雲堂 · 新亞山脊", "Mei Yun Tang / Ridge", 6, [313, 171, -149, 393, 142, -91, 20]],
  ["梅雲堂 · 北立面近窗", "Mei Yun Tang / Fins", 6, [397, 143, -110, 396, 143, -97, 44]],
  ["梅雲堂 · 連廊與天窗", "Mei Yun Tang / Skylights", 6, [345, 160, -126, 392, 144, -90, 31]],
  ["梅雲堂 · 東翼入口", "Mei Yun Tang / East", 6, [421, 139, -111, 393, 142, -96, 33]],
  ["梅雲堂 · 南面", "Mei Yun Tang / South", 6, [379, 154, -54, 383, 140, -85, 43]],
  ["梅雲堂 · 西翼", "Mei Yun Tang / West", 6, [356, 147, -114, 346, 144, -90, 34]],
  ["逸夫科學大樓 · 彩色幕牆", "Run Run Shaw Science Building / Glass", 2, [327.211, 115.714, 128.252, 323.61, 109.305, 102.272, 16.955]],
  ["逸夫科學大樓 · 南面", "Run Run Shaw Science Building / South", 2, [340, 108, 135, 325, 99, 80, 37]],
  ["北側住宅 · 遠景", "Northern residences / Panorama", 16, [-506, 59, -639, -323, 31, -886, 30]],
  ["北側住宅 · 平台", "Northern residences / Podium", 16, [-405, 58, -718, -325, 35, -863, 36]],
  ["北側住宅 · 露台與窗帶", "Northern residences / Balconies", 16, [-358, 33, -817, -287, 29, -864, 42]],
  ["北面山坡 · 林冠", "Northern ridge / Canopy", 16, [450, 122, -594, 136, 85, -612, 12]],
  ["中央校園 · 山脊", "Central Campus / Ridge", 2, [200, 159, 130, 296, 132, -174, 19]],
  ["山坡球場 · 俯瞰", "Hillside courts / Aerial", 16, [115, 111, -513, 106, 38.8, -513, 58]],
  ["山坡球場 · 網柱及圍網", "Hillside courts / Nets", 16, [90, 70, -511, 108, 38.8, -508, 58]],
  ["大學圖書館與田家炳樓", "University Library / Tin Ka Ping Building", 0, [64, 132, -22, -30, 127, 1, 22]],
  ["田家炳樓 · 天台", "Tin Ka Ping Building / Roof", 0, [46, 155, -11, -44, 138, 0, 26]],
  ["百萬大道 · 科學館方向", "University Mall / Science Centre", 2, [140, 113, 2, 244, 103, 2, 36]],
  ["邵逸夫堂 · 大道北側", "Sir Run Run Shaw Hall", 2, [253, 112, 8, 244, 103, -21, 33]],
  ["百萬大道 · 圖書館方向", "University Mall / Library", 0, [159, 106, 1, 76, 103, 1, 48]],
];
const $ = (id) => document.getElementById(id);
const clamp = T.MathUtils.clamp;
export function closeups(ui, canvas, mark, back, takeoff, button) {
  const bar = document.createElement('div');
  bar.id = 'cv';
  bar.innerHTML = `<style>
 #cinema:not(.details) #cv,#cinema.details > :is(#tcBar,#tcConsole,#tcCaption,#telemetry,#assist,#throttle,#quickGuide,#padRing,#tcResetBox,#tcInstructions),#cinema.details.frameless #cv{display:none}
 #cinema.details:before{background:linear-gradient(#06182140,transparent 14%, transparent 65%,#03132396)}
 #cinema.details.frameless:before,#cinema.details #tFade{opacity:0}
 #cinema #tcDetail{padding:0 14px;color:var(--accent)}
 #tcBar .tc-glass:first-child{gap:0}
 #tcDetail:before{content:'';width:1px;height:17px;background:#ffffff46;position:relative;left:-12px}
 #cv{position:absolute;inset:0;transition:opacity .2s}
 #cinema.starting #cv{opacity:0;visibility:hidden}
 #cvTop,#cvFoot{position:absolute;left:var(--pad);right:var(--pad);display:flex;align-items:center;justify-content:space-between;gap:12px}
 #cvTop{top:max(4vh,env(safe-area-inset-top))}
 #cvFoot{bottom:max(6vh,45px);align-items:flex-end}
 #cv nav{position:relative}
 #cinema :is(#cvBack,#cvFly,#cvPick){padding:0 15px}
 #cinema #cvQuality{padding:0 8px;font-variant-numeric:tabular-nums} @media(max-width:410px){#cinema #cvQuality{padding:0 2px;font-size:12px;min-width:29px}#cinema #cvFly svg,#cinema #cvBack svg{display:none}}
 #cinema #cvFly{background:#ffdb98;color:#152a33}
 #cvWords{text-shadow:0 2px 9px #021522db,0 1px 4px #00172288;display:grid;gap:7px}
 #cvName{font:600 clamp(26px,2.65vw,57px)/1.2 'Songti TC','Songti SC',serif;letter-spacing:.095em}
 #cvEnglish{color:#fff7df;letter-spacing:.15em;text-transform:uppercase;font:500 clamp(10px,.85vw,17px) 'Helvetica Neue',Arial}
 #cvNo{font-size:12px;letter-spacing:.17em;color:#ffe0a6;font-variant-numeric:tabular-nums}
 #cinema #cvChoices{position:absolute;right:0;bottom:calc(100% + 12px);border-radius:18px;display:flex;align-items:stretch;flex-direction:column;overflow:auto;touch-action:pan-y;width:275px;background:#071d26f5;max-height:min(66dvh,650px);padding:9px;overscroll-behavior:contain}
 #cinema #cvChoices button{justify-content:flex-start;flex-shrink:0;touch-action:pan-y;padding:0 12px}
 #cvKeys{position:absolute;top:calc(max(4vh,env(safe-area-inset-top)) + 60px);right:var(--pad);font-size:12px;background:#071e2a94;padding:7px 15px;border-radius:22px;letter-spacing:.07em}
 #cvLoad{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:#ffebc3;padding:10px 19px;border-radius:20px;background:#081e2ace;font-size:13px}
 #cvChoices button[aria-pressed=true]{background:#ffffff12}
 @media(max-width:885px){
 #cvFoot{flex-direction:column;align-items:flex-start;gap:20px;bottom:42px}
 #cvFoot nav{align-self:center}
 #cinema #cvChoices{right:50%;transform:translateX(50%);max-height:calc(100dvh - 214px)}
 #cvName{font-size:clamp(22px,5.2vw,34px)}#cvEnglish{font-size:10px;letter-spacing:.065em}
 #cvKeys{top:calc(4vh + 57px);font-size:10px}
 #cinema #tcDetail svg{display:none}
 }
 @media(max-width:550px){#cinema #tcDetail{padding:0 8px;font-size:12px}#tcDetail:before{display:none}
 #cinema #tcBar {gap:2px}
 #cinema :is(#cvBack,#cvFly,#cvPick){padding:0 9px}
 #cvTop{top:15px}#cvKeys{top:72px}#cinema #tcBar button{min-width:31px;gap:4px}
 }
 @media(max-width:365px){#cinema #tcDetail{font-size:11px}#cinema #tcBar #tcQuality{padding:0 3px}#cvBack svg,#cvFly svg{display:none}}
 @media(max-height:490px){#cvFoot{bottom:28px;gap:8px}#cvName{font-size:21px}#cvKeys,#cvNo{display:none}#cvEnglish{font-size:9px}#cinema #cvChoices{max-height:calc(100dvh - 155px)}}
 </style>
 <header id="cvTop"><div class="tc-glass">${button('cvBack', 'back', '返回 · V', '<span id="cvLabel">返回飞行</span>')}</div>
 <div class="tc-glass">${button('cvQuality', '', '切换画质 · U', '4K')}${button('cvClear', 'hide', '隐藏界面 · H')}${button('cvFly', 'aircraft', '附近驾驶', '附近驾驶')}</div></header>
 <div id="cvKeys">拖动环顾　·　双指滑动或滚轮变焦</div>
 <footer id="cvFoot"><section id="cvWords"><span id="cvNo"></span><div id="cvName" lang="zh-HK"></div><div id="cvEnglish"></div></section>
 <nav><div class="tc-glass">${button('cvPrev', 'prev', '上一处 · ←')}${button('cvPick', 'list', '选择地点', '校园近景')}${button('cvNext', 'next', '下一处 · →')}${button('cvReset', 'reset', '恢复视角 · R')}</div>
 <div id="cvChoices" class="tc-glass" hidden></div></nav></footer>
 <div id="cvLoad" hidden>正在载入近景</div>`;
  ui.append(bar);
  const menu = $('cvChoices'),
    drag = new Map(),
    target = new T.Vector3();
  let index = 88,
    active = false,
    fromHome = false,
    az,
    el,
    radius,
    fov,
    zero,
    base,
    dirty = false,
    loading = false,
    hidden = false,
    hints;
  function change(i) {
    index = (i + stops.length) % stops.length;
    const [cn, en, , [x, y, z, a, b, c, f]] = stops[index];
    menu.hidden = true;
    drag.clear();
    for (let i = 0; i < menu.children.length; i++)
      menu.children[i].setAttribute('aria-pressed', String(i === index));
    $('cvName').textContent = cn;
    $('cvEnglish').textContent = en;
    $('cvNo').textContent = String(index + 1).padStart(2, '0') + '   /   ' + stops.length;
    target.set(a, b, c);
    radius = Math.hypot(x - a, y - b, z - c);
    az = zero = Math.atan2(x - a, z - c);
    el = base = Math.asin((y - b) / radius);
    fov = f;
    loading = true;
    dirty = true;
    mark();
  }
  for (const [i, [cn]] of stops.entries()) {
    const b = document.createElement('button');
    b.textContent = cn;
    b.lang = 'zh-HK';
    b.onclick = () => change(i);
    menu.append(b);
  }
  function clear(on) {
    hidden = on;
    ui.classList.toggle('frameless', on);
    menu.hidden = true;
  }
  function enter(direct) {
    active = true;
    fromHome = direct;
    clear(false);
    ui.classList.add('details');
    $('cvLabel').textContent = direct ? '返回菜单' : '返回飞行';
    $('cvKeys').hidden = false;
    clearTimeout(hints);
    hints = setTimeout(() => ($('cvKeys').hidden = true), 4800);
    change(direct ? 88 : index);
    canvas.focus({ preventScroll: true });
  }
  function stop() {
    active = false;
    ui.classList.remove('details', 'frameless');
    menu.hidden = true;
    drag.clear();
    clearTimeout(hints);
    mark();
  }
  $('cvPrev').onclick = () => change(index - 1);
  $('cvNext').onclick = () => change(index + 1);
  $('cvPick').onclick = () => {
    menu.hidden = !menu.hidden;
    if (!menu.hidden) menu.scrollTop = menu.children[index].offsetTop - menu.clientHeight * 0.42;
  };
  $('cvQuality').onclick = () => $('tcQuality').click();
  $('cvClear').onclick = () => clear(true);
  $('cvReset').onclick = () => change(index);
  $('cvBack').onclick = () => {
    stop();
    back(fromHome);
  };
  $('cvFly').onclick = () => {
    stop();
    takeoff(stops[index][2]);
  };
  function key(e) {
    if (e.code === 'Tab') {
      clear(false);
      return;
    }
    const map = {
      KeyV: 'cvBack',
      ArrowLeft: 'cvPrev',
      ArrowRight: 'cvNext',
      KeyR: 'cvReset',
      Space: 'cvFly',
    };
    if (e.repeat) {
      e.preventDefault();
      return;
    }
    if (e.code === 'Escape') {
      if (hidden) clear(false);
      else if (!menu.hidden) menu.hidden = true;
      else $('cvBack').click();
    } else if (e.code === 'KeyH') clear(!hidden);
    else if (e.code === 'KeyU') $('tcQuality').click();
    else if (e.code === 'KeyF') $('tcFull').click();
    else if (map[e.code]) $(map[e.code]).click();
    else if (e.code === 'Enter') return;
    e.preventDefault();
  }
  function zoom(v) {
    fov = clamp(fov * v, 10, 71);
    dirty = true;
    mark();
  }
  function pointer(e, kind) {
    if (kind === 'down') {
      if (!menu.hidden) {
        menu.hidden = true;
        return;
      }
      canvas.setPointerCapture(e.pointerId);
      canvas.focus({ preventScroll: true });
      drag.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0 });
      return;
    }
    const u = drag.get(e.pointerId);
    if (!u) return;
    if (kind === 'up') {
      drag.delete(e.pointerId);
      if (u.moved < 5 && hidden) clear(false);
      return;
    }
    const x = e.clientX,
      y = e.clientY,
      dx = x - u.x,
      dy = y - u.y;
    if (drag.size === 2) {
      const v = [...drag.values()].find((k) => k !== u);
      zoom(clamp(Math.hypot(v.x - u.x, v.y - u.y) / Math.max(4, Math.hypot(v.x - x, v.y - y)), 0.7, 1.4));
      v.moved = 10;
    } else {
      const speed = (0.0029 * fov) / 45,
        span = index>=48?.075:[0, 6, 7, 10, 16, 26, 31].includes(index) ? 0.092 : 0.167;
      // The theatre forecourt, chapel screen, amphitheatre and curved hall
      // each have a wall or crown immediately behind one end of the arc.
      const tightL = index === 28 || index === 30;
      const tightR = index === 23 || index === 29;
      az = clamp(az - dx * speed, zero - (tightL ? 0.011 : span), zero + (tightR ? 0.011 : span));
      el = clamp(
        el + dy * speed,
        base - (tightL || tightR ? 0.012 : index < 34 ? 0.043 : 0.095),
        Math.min(1.25, base + 0.52),
      );
    }
    u.x = x;
    u.y = y;
    u.moved += Math.abs(dx) + Math.abs(dy);
    dirty = true;
    mark();
  }
  function draw(renderer, earth, scene, cam, lens, first, warmth) {
    const aspect = innerWidth / innerHeight;
    if (dirty || cam.aspect !== aspect) {
      cam.aspect = aspect;
      cam.fov = clamp(fov + Math.max(0, 1.35 - aspect) * 19, 10, 80);
      cam.near = 0.56;
      cam.far = 1270;
      cam.position.set(
        target.x + Math.sin(az) * radius * Math.cos(el),
        target.y + Math.sin(el) * radius,
        target.z + Math.cos(az) * radius * Math.cos(el),
      );
      cam.lookAt(target);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      earth.focus(cam, target, radius, 'tour', cam);
      dirty = false;
    }
    const q = earth.stats();
    if (loading && (q.pending || q.active)) {
      $('cvLoad').hidden = first;
      return first;
    }
    $('cvLoad').hidden = true;
    loading = false;
    lens.render(renderer, scene, cam, radius, warmth, 8);
    return false;
  }
  return {
    enter,
    refresh() {
      dirty = true;
      loading = true;
      mark();
    },
    draw,
    key,
    pointer,
    scroll: (e) => zoom(Math.exp(clamp(e.deltaY * (e.ctrlKey ? 0.008 : 0.0024), -0.25, 0.25))),
    get active() {
      return active;
    },
    get waiting() {
      return loading;
    },
  };
}
