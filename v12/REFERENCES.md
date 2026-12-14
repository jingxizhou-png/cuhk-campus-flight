# 影像和数据来源

## V12 实景核对

[34 张分区参考](REFERENCE-V12.md) · [实景素材和改编许可](CREDITS.md) · [108 个机位的对照结果](QA/audit.md)

本次保留地政总署原始图块。重点区域增加独立的建筑、前庭、球场与树冠几何，并按局部高度和范围裁去旧航测表面。新细节与飞行碰撞模型的精度不同。没有足够照片的区域仍能看到变形、贴图接缝或推算结构。

## V11 校园立面

[影像与许可](CREDITS.md)逐栋列出新增实拍、适用立面和估算范围。[新增的 20 个机位](PHOTOS.md)与 V10 和 V11 的离线对照页对应。[V10 机位](PHOTOS-V10.md)保留上版记录。[原有书院机位](PHOTOS-V9.md)记录前期校核。

已移除旧版四种通用表面材质与法线贴图。三张 4096 × 4096 的环境图集仅供窗户反射，数据来自十二处校园实景，每处有四个水平方向。它们没有计入外墙实拍数。
 
## 实景模型

三维地形、建筑网格及纹理来自[香港地政总署 3D Visualisation Map（Tile-based models）](https://data.gov.hk/en-data/dataset/hk-landsd-openmap-3d-visualisation-map-tile-based-models)，经[空间数据共享平台](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1671677054006_62261)取得。© 香港特别行政区政府地政总署，保留所有权利。© The Government of the Hong Kong Special Administrative Region. All rights reserved. Source: Lands Department. 请保留来源和版权声明。

采用 7-NE-17C、7-NE-22A、7-NE-22B、7-NE-17D、7-NE-21D、7-NE-22C、7-NE-22D、7-NE-21B、7-NE-16D、7-NE-17A、7-NE-16B、7-NE-17B 图幅中的校园及周边部分。图幅修订日期为 2023 年 10 月或 2024 年 1 月，航拍时间可能更早。建筑外墙、树冠下方、水面、不同图块交界处可能有变形、接缝或缺失。施工棚架、临时帐篷等反映采集当时情况。各区清晰度不同，本版加密了九所书院周边的源图块，并向北扩展约 300 米。

校园范围约 1.95 × 1.80 千米。1,805 个源图块分成 1,951 个渲染批次，合计 9,384,225 个三角形。原始模型转换为以大学图书馆地标经纬度为水平原点的东、上、南局部坐标，单位为米。顶点按批次局部包围盒量化，网格及纹理坐标使用 DEFLATE 压缩。影像保留源编码，浏览器按视距和显存预算解码并轻微调整色彩和对比度。

地名和地标位置参考[中大校园地图](https://www.cuhk.edu.hk/english/campus/cuhk-campus-map.html)及[校园分区图](https://www.cuhk.edu.hk/english/images/campus/campus-map.pdf)。地标资料 © The Chinese University of Hong Kong。部分标记按可见屋顶、雕塑和庭院调整。书院标签代表一个区域，不代表大门或行政办公室。地图坐标是估算值，未做实地测量。本作品独立制作，仅供浏览与游戏。

## 环校飞行的远景与影像

V7 航测网格共有 9,384,225 个三角形，V6 有 5,921,606 个。原始纹理从 1,033,084,928 像素增至 1,814,771,712 像素，增幅约 76%，包括新增的北部地带。该数值表示素材总量。画面清晰度还取决于机位、纹理采样、缓存、设备与窗口尺寸。源索引中有 13 个旧别名在公开压缩包中未找到，地图可能存在局部空隙。

下表按相同基准点周围水平半径 110 米统计。只计三角形中心落入圆内的航测网格，另加的建筑和树木未计入。敬文书院沿用 V6 的基准点，以免移动图标影响对比。其北侧在 V6 接近地图边缘，增长同时来自扩大覆盖和增加细节。

| 书院 | V6 三角形 | V7 三角形 |
| --- | ---: | ---: |
| 敬文 | 13,479 | 345,260 |
| 崇基 | 190,297 | 254,045 |
| 新亚 | 429,159 | 508,094 |
| 联合 | 455,326 | 511,924 |
| 逸夫 | 89,255 | 335,489 |
| 晨兴 | 310,097 | 449,760 |
| 善衡 | 308,617 | 440,688 |
| 伍宜孙 | 112,786 | 331,690 |
| 和声 | 131,438 | 444,421 |

主菜单背景 cover.jpg 与预览视频由本程序的三维场景渲染。动力滑翔机为原创模型。机影、光照、反射、雾气和水波为动态模拟。© 香港特别行政区政府地政总署。地名 © 香港中文大学。

- 远山高程来自 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，重采样为约 50 米间距的网格，覆盖约 20 × 20 千米。详见[来源与署名](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。
- 校外地表色彩参考 [Sentinel-2C L2A 影像](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_49QHE_20250324_0_L2A)，使用 2025 年 3 月 24 日的真彩色影像，原始像素约 10 米，经 [AWS Open Data](https://registry.opendata.aws/sentinel-2-l2a-cogs/) 获取。校外远景楼群根据亮度和高程近似生成，不能用于辨认单体建筑。Contains modified Copernicus Sentinel data (2025).
- 天空来自 Poly Haven 的 [Kloofendal 48d Partly Cloudy Puresky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)，经处理后用于场景背景。采用 CC0 许可，拍摄地在香港以外。

## V8 重点重建的范围

V8 沿用 V7 的原始航测数据。额外的模型和局部光影在运行时生成。学校照片对应的 14 个机位及 35 条独立实景参考链接收录在[实景索引](PHOTOS-V8.md)。[此前的照片索引](PHOTOS-V7.md)保留敬文书院及其余近景的资料。

崇基、新亚、联合及逸夫侧重礼拜堂、图书馆、大讲堂和广场。晨兴、善衡、和声、伍宜孙侧重院舍、开窗与公共空间。各建筑按航测网格估算轮廓与位置，按照片推算窗格、石材与柱廊尺寸。新亚圆形广场的定位也按网格重新核对。细节精度因可用照片、拍摄角度和遮挡程度而异。4K 指画面的渲染分辨率，无法推断每平方米的实测像素数。

## 校园照片参考

[校方书院相册](https://ccco.cuhk.edu.hk/about-us/photo-gallery/)及[按机位编排的照片索引](PHOTOS-V8.md)列出校园实景参考。敬文书院重点参考[院舍资料](https://cwchu.cuhk.edu.hk/about-cw-chu-college/college-premises/)和[校园发展处的空中全景](https://www.cdo.cuhk.edu.hk/portfolio/c-w-chu-college/)。根据航测墙面和照片重建立体窗框、庭院入口、石牌及西面露台。入口图案经过简化。玻璃反射取自同一场景的六个方向。

- [崇基学院图书馆](https://www.lib.cuhk.edu.hk/en/libraries/ccl/ccl50/gallery-now/)、[新亚书院](https://www.na.cuhk.edu.hk/college-life/campus-environment/)、[联合书院水塔](https://ccco.cuhk.edu.hk/wp-content/uploads/2024/07/2_Water-Tower-1.jpg)与[逸夫书院](https://www.shaw.cuhk.edu.hk/en/content/buildings_facilities)。
- [晨兴书院](https://www.morningside.cuhk.edu.hk/news-and-events/photo-gallery/college-campus-photo)、[善衡书院](https://www.shho.cuhk.edu.hk/photos/campus/)、[和声书院](https://www.ws.cuhk.edu.hk/campus-introduction/)与[伍宜孙书院](https://wys.cuhk.edu.hk/about-us/campus/)。

本版使用 740,933 个分布在树冠和低矮绿化上的采样点，生成近处的枝叶。采样点的数量并非树木数量。校园原有树冠网格仍然保留，低飞时局部可见枝叶与原图交叠。测绘未覆盖的树下地面和建筑内部没有逐处重建。楼体开窗、树种、树高、照明和装饰参考照片估计。

书院实景主要来自地政总署航拍。仲门、大学图书馆入口、未圆湖凉亭和拱桥采用航测网格定位，再依据照片估算形状、颜色、门窗、栏杆和屋面。照片仅供参考，未嵌入离线文件。

- [中大校园相册](https://www.cpr.cuhk.edu.hk/tc/cuhkphoto/university-main-campus/)和[校园地标](https://www.conferencecentre.cuhk.edu.hk/tc/planner-resources/guide-for-foreign-visitors/explore-cuhk/landmarks/)。
- [百万大道](https://www.conferencecentre.cuhk.edu.hk/wp-content/uploads/background/The-University-Mall.jpg)、[科学馆](https://www.conferencecentre.cuhk.edu.hk/wp-content/uploads/background/Run-Run-Shaw-Science-Building.jpg)。
- [崇基学院未圆湖](https://www.ccc.cuhk.edu.hk/en/content.php?wid=1749)和[未圆湖湖景照片](https://www.conferencecentre.cuhk.edu.hk/wp-content/uploads/background/Lake-Ad-Excellentiam.jpg)。
- [新亚书院文化地标](https://www.na.cuhk.edu.hk/chinese-culture/cultural-landmarks/?lang=zh-hans)、[和声书院正门](https://www.ws.cuhk.edu.hk/wp-content/uploads/2025/01/College-Main-Entrance-2023-Scaled.jpg)。

Terrain Tiles was accessed on 2026-12-13 from [AWS Open Data](https://registry.opendata.aws/terrain-tiles/). Mapzen. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data courtesy of the U.S. National Oceanic and Atmospheric Administration. The local processing and visualisation are independent of the data providers.

## 地面模拟

书院布局参考[联合书院资料](https://www.uc.cuhk.edu.hk/tc/about/history/)和[新亚书院文化地标](https://www.na.cuhk.edu.hk/chinese-culture/cultural-landmarks/?lang=zh-hans)。下列照片用于地面模拟的建筑外观和光照参考。该场景由代码绘制。

三处主体建筑的辨认依据是[中大官方相册](https://www.cpr.cuhk.edu.hk/tc/cuhkphoto/university-main-campus/)及[地标介绍](https://www.conferencecentre.cuhk.edu.hk/tc/planner-resources/guide-for-foreign-visitors/explore-cuhk/landmarks/)。

## 主轴和广场

- [中大传讯及公共关系处 · 林荫大道](https://www.cpr.cuhk.edu.hk/wp-content/uploads/resource/videoandphoto/photo-02.jpg)　宽阔的灰色路面、横向连续白色回纹与树列。
- [中大传讯及公共关系处 · 大学图书馆、仲门](https://www.cpr.cuhk.edu.hk/wp-content/uploads/resource/videoandphoto/photo-03.jpg)　图书馆立面和雕塑之间的光影关系。
- [中大传讯及公共关系处 · 科学馆](https://www.cpr.cuhk.edu.hk/wp-content/uploads/resource/videoandphoto/photo-04.jpg)　弧形挑檐、校徽、混凝土肋梁与深窗洞。
- [百万大道的树荫](https://www.hk01.com/%E7%A4%BE%E6%9C%83%E6%96%B0%E8%81%9E/372303/%E7%BD%B7%E8%AA%B2-%E4%B8%AD%E5%A4%A7%E5%B8%AB%E7%94%9F%E7%99%BE%E8%90%AC%E5%A4%A7%E9%81%93%E7%B5%84%E4%BA%BA%E9%8F%88-%E4%BF%83%E6%88%90%E7%AB%8B%E7%8D%A8%E7%AB%8B%E8%AA%BF%E6%9F%A5%E5%A7%94%E5%93%A1%E6%9C%83%E6%9F%A5%E8%AD%A6%E5%9F%B7%E6%B3%95)　观察树冠尺度和日光在大道上的明暗变化。

## 仲门与烽火台

- [仲门正面](https://en.wikipedia.org/wiki/Chinese_University_of_Hong_Kong)　不对称支柱与石阶。
- [中大校务网站照片](https://www.cuhk.edu.hk/governance/officers/english/)　雕塑的背面与开口。
- [逸夫堂 · 中大文化径](https://www.srrsh.cuhk.edu.hk/en/cuhk-culture-trail-guided-tour-2024-2025)　雕塑表面沟纹以及相对人物的体量。
- [香港地方志中心 · 中大校庆](https://hkchronicles.org.hk/%E9%A6%99%E6%B8%AF%E5%BF%97/%E7%A4%BE%E6%9C%83/%E9%A6%99%E6%B8%AF%E4%B8%AD%E6%96%87%E5%A4%A7%E5%AD%B8%E8%BF%8E%E7%94%B2%E5%AD%90%E6%A0%A1%E6%85%B6)　斜侧面转折与受光棱面。
- [不同光线下的深色铜面](https://news.mingpao.com/pns/%E6%B8%AF%E8%81%9E/photo1/20230424/s00002/1682270030273/1682270030343)　观察深色表面的色差。
- [中大雨景](https://www.cuhk.edu.hk/english/others/campus-operations-under-adverse-weather.html)　雨中剪影和金属明度的参考，游戏采用晴天。
- [仲门低视点](https://www.master-insight.com/article/38219)　上部体块与白色外墙的前后关系。

## 图书馆

- [维基共享资源 · 大学图书馆](https://commons.wikimedia.org/wiki/File%3ACUHK_UniversityLibrary.JPG)　白色立面与宽大的入口。
- [Aedas · 图书馆扩建](https://www.aedas.com/en/project/the-chinese-university-of-hong-kong-library-extension-2/)　玻璃幕墙与旧馆的材质对比。
- [开放建筑 · 香港](https://www.openhousehk.org/blogs/sites/cuhk-library)　折板、竖窗、底层门廊。
- [中大通讯 · 大学广场新貌](https://www.iso.cuhk.edu.hk/english/publications/newsletter/article.aspx?articleid=54576)　外墙、地面和绿化带的尺度对比。
- [大学图书馆摄影记录](https://potaihse.blogspot.com/2014/05/cuhk-library.html)　傍晚侧光下的明度层次。

## 科学馆

- [中大视听服务处](https://www.avsu.cuhk.edu.hk/en/classroom_service/middle_level/)　馆名、入口、立柱与窗框。
- [科学馆远景](https://en.wikipedia.org/wiki/Education_in_Hong_Kong)　林荫尽头的弧面体块。
- [中大理论计算机科学及通信科学研究所](https://www.itcsc.cuhk.edu.hk/Winter_School/Winter_School_2012/WS2012_Venue.htm)　从台阶看科学馆入口。
- [SOSBrutalism 建筑资料库](https://www.sosbrutalism.org/cms/18861501)　悬挑结构与柱廊。
- [科学馆正面日景](https://www.thestandard.com.hk/news/article/217780/CUHK-crowned-Hong-Kongs-best-global-university-US-News)　台阶、树丛与校徽。

## 植被、山色与光线

- [香港电影推广服务科的校园实景](https://fpf.ccidahk.gov.hk/tc/location/detail.php?id=685)
- [中文大学校园摄影记录](https://bglifejourney.blogspot.com/2017/05/HK-ChineseUniversity-Walk.html)
- [中大研究院图册中的仲门](https://www.gs.cuhk.edu.hk/download/CUHK_postgraduate_booklet.pdf#page=8)



# V9 北区与东区立面校核

四处建筑均以[香港地政总署三维实景模型](https://data.gov.hk/en-data/dataset/hk-landsd-openmap-3d-visualisation-map-tile-based-models)为几何基准。从模型的航测纹理正投影提取北面、西面和东面等立面，配合公开实景照片核对轮廓。楼层与构件高度由本地模型估算。相片仅供查照，各图版权归原作者。

## 联合书院胡忠图书馆

[Citobun 的东立面图](https://commons.wikimedia.org/wiki/File:Wu_Chung_Multimedia_Library.jpg)清楚显示双圆弧竖井、窄竖格、低层连续窗和平台花槽。另参阅[校方西面草坪照片](https://cloud.itsc.cuhk.edu.hk/enewsasp/Photo/16980/United%20College%20Wu%20Chung%20Library.jpg)及[原有斜挑檐](https://www.lib.cuhk.edu.hk/wp-content/uploads/2023/11/Building-Exterior-3.jpg)。平台植物的种类和分布为近似值。

## 新亚书院钱穆图书馆

[校方外观照片](https://cloud.itsc.cuhk.edu.hk/enewsasp/Photo/18108/Home%20image%2011.jpg)、[Isaac Wong 的转角图](https://commons.wikimedia.org/wiki/File:Ch%27ien_Mu_Library.JPG)及[校方图书馆相册](https://www.lib.cuhk.edu.hk/en/libraries/nal/nal50/gallery-2020s/)可辨认外挑窗台、上部柱肋与横向分层。北翼背墙的竖肋、下层条窗、成对小窗和楼顶圆顶位置来自北向测绘纹理，设备叶片的数量为估算。

## 崇基学院礼拜堂

[基督教周报东南角](https://www.christianweekly.net/2022/ta2041455.html)、[南廊和外梯近照](https://bucket-image.inkmaginecms.com/version/hd/1/image/2024/07/ab878635-fa52-48f3-b5d3-53427ba86718.jpg)及[校方山墙图](https://www.ccc.cuhk.edu.hk/attachment/banner/1695018312HPSAA.jpg)作为立面、外楼梯与花砖参考。西门的高窗、雨篷和双门取自西向航测正投影。树冠遮挡了部分山墙，台阶、花槽和护栏按比例补全。

## 逸夫书院大讲堂

[书院实景](https://www.shaw.cuhk.edu.hk/sites/default/files/share/images/facilities_hostels/Lecture_Theatre-2.jpg)、[校方介绍](https://www.shaw.cuhk.edu.hk/zh/content/buildings_facilities)及[校园旧航照](https://www.cuhk.edu.hk/shaw/ShawNet/0504/photolarge/campus_revised.jpg)帮助核对入口与西翼夹角。侧墙主通风百叶、凸出的楼梯间、屋顶护栏和西面悬挑来自地政总署正投影。西翼后方树荫遮挡较多，部分窗格、栏杆、绿化及光伏板布局按可见轮廓估算。


# 和声书院、伍宜孙书院的侧面与背面

香港地政总署三维网格提供了两翼轮廓、层高、墙面分段及起伏。模型中的受遮挡开窗、部分颜色、装饰和支撑构件依据同一座楼及相邻翼照片估算。照片只用于外观参考，未用作贴图。

## 和聲書院 · 臨山背牆

按测绘的外缘重建高低两段背墙。横向遮阳板、铝制通风格栅、分片玻璃及窗台分别建模。背墙的开窗根据可见部分与同座外墙估算。

- [斜看宿舍窗格](https://s3.amazonaws.com/gs-geo-images/aa5b0235-c70e-4e53-a9e3-83a016eec714.jpg)
- [正门上方的遮阳板与窗框](https://www.cuhk.edu.hk/english/images/college/LeeWooSing_scene1.jpg)
- [宿舍庭院实景](https://ccco.cuhk.edu.hk/wp-content/uploads/2024/07/2_Green-Courtyard-1.jpg)

## 和聲書院 · 北座山坡側

补上北座端墙、狭长楼梯窗、下层窗带、露台栏杆及大堂下方的斜撑。支架轮廓结合航测和外观照片推算。

- [南北两座与临坡平台](https://www.cdo.cuhk.edu.hk/wp-content/uploads/2013/07/LWSCollege.jpg)
- [学院设施图](https://www.ws.cuhk.edu.hk/wp-content/uploads/2020/10/Campus-Facilities-.png)
- [校园发展构想图](https://www.oia.cuhk.edu.hk/f/news/738/880p768/3%20Lee%20Woo%20Sing%20College.jpg)

## 伍宜孫書院 · 西翼轉角

沿西翼七组折面窗补足棕色外墙、窗台和角部玻璃幕墙。楼梯间的墙面从两侧向内退进。

- [校园发展处西侧远景](https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/07/WYSCollege2-1.jpg)
- [教学楼和宿舍剖面图](https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/07/WYSCollege2-2.jpg)
- [宿舍双翼全景](https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/07/WYSCollege-1.jpg)

## 伍宜孫書院 · 東翼外牆

沿东翼十一组折面窗增加折角、窗楣、窗台和金属框。根据实景与测绘修正底层窗带、平台、栏杆及深色墙面。

- [校园发展处东翼远景](https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/07/WYSCollege-1.jpg)
- [中庭可见的折面窗](https://wys.cuhk.edu.hk/cms/wp-content/uploads/2016/03/CUHK-WYS-College-F_014_R.jpg)
- [内庭斜视与转角](https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/07/WYSCollege2-3.jpg)

## 补充资料与限制

- [和声书院入口侧面](https://s3.amazonaws.com/gs-geo-images/6af5d7a7-0901-4e47-a786-7f116ae87a1b.jpg)可见竖向楼梯井与灰色窗框。山坡林木遮挡了南侧背墙下部。未找到整面实拍正射图，尤其低层和设备间仍以测绘为主。
- [伍宜孙书院宿舍室内](https://wys.cuhk.edu.hk/cms/wp-content/uploads/2016/07/WYS_7708.jpg)可见通风装置及分片玻璃。
- [伍宜孙书院庭院夜景](https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/07/WYSCollege4.jpg)可见檐下横条及宿舍端墙。
- [校园发展处项目相册](https://www.cdo.cuhk.edu.hk/portfolio/wu-yee-sun-college/)中西侧外墙与庭院视角用于比对折面窗及棕色墙板。东翼外立面以航测为主，窗眉、栏杆和机电构件为近似。

和声书院设施图为带标签的插画，校园发展构想图为设计表现图。以上两项用于交叉核对轮廓，最终以已建成的校方照片和测绘为准。地政总署的航测网格仍是建筑和山坡的底层数据。


# 晨兴书院与善衡书院侧墙资料

立面依香港地政总署[三维地图](https://data.gov.hk/en-data/dataset/hk-landsd-openmap-3d-visualisation-map-tile-based-models)的航测网格量取墙角、楼层和朝向。格林伯格楼北侧按 11 段切线复原，何添堂和利国伟堂的背面分别按五列与两组四列窗复原。各画面使用本地渲染的几何和材质。实拍仅作对照。

## 晨興書院 · 格林伯格樓東端

按实测拆分临山弧面、两端楼梯间与转角玻璃，补回陶色百叶、楼板挑边及方窗凹槽。

- [建筑师侧立面照片](https://fcdn.goodq.top/caches/1d044e8c1e148f1b23d5dd35c1ed4fee/aHR0cHM6Ly93d3cuZ3Jhdml0eXBhcnRuZXJzaGlwLmNvbS9xZnktY29udGVudC91cGxvYWRzLzIwMjIvMDEvODVkMDBlYTE1N2E0OWZiMmEyYTg5NWMzNjE2OWRmYjMtMTIwMHg4MDAuanBn.jpg)
- [楼板与百叶细部](https://fcdn.goodq.top/caches/1d044e8c1e148f1b23d5dd35c1ed4fee/aHR0cHM6Ly93d3cuZ3Jhdml0eXBhcnRuZXJzaGlwLmNvbS9xZnktY29udGVudC91cGxvYWRzLzIwMjIvMDEvMDI4OTNhY2RjOWJiYjI2MGU3YTA4ZDIzNjYyMTkwZTktMTIwMHg4MDAuanBn.jpg)
- [书院庭院全景](https://www.morningside.cuhk.edu.hk/f/page/591/1434/800p0/_DSC8967.jpg)

## 晨興書院 · 高座西立面

依建筑师斜摄照片重排西侧窄窗、赤陶饰板与混凝土腰带，补回北侧楼梯遮阳格栅。

- [高座与低座西侧合照](https://fcdn.goodq.top/caches/1d044e8c1e148f1b23d5dd35c1ed4fee/aHR0cHM6Ly93d3cuZ3Jhdml0eXBhcnRuZXJzaGlwLmNvbS9xZnktY29udGVudC91cGxvYWRzLzIwMjIvMDEvNGU5NDRiNThhYzFmNDBiZmE4ODFlMzM5MjJjMTMzYTYtMTIwMHg4MDAuanBn.jpg)
- [建筑师项目相册](https://www.gravitypartnership.com/?page_id=13835)
- [书院阶梯与高座侧面](https://www.morningside.cuhk.edu.hk/f/page/591/1434/285p0/_DSC8985.jpg)

## 善衡書院 · 何添堂北面

依据测绘侧视图重建五列宿舍窗、通风槽、转角突出玻璃间及侧面楼梯窗。

- [路旁仰视窗间墙](https://commons.wikimedia.org/wiki/File:S.H._Ho_College_bus_stop_flag_05-05-2015.jpg)
- [书院双楼近景](https://www.shho.cuhk.edu.hk/wp-content/uploads/Tim-1692.jpg)
- [测绘数据](https://data.gov.hk/en-data/dataset/hk-landsd-openmap-3d-visualisation-map-tile-based-models)

## 善衡書院 · 利國偉堂西南角

还原背向草坪的两组四列窗、错层陶色侧翼、楼层折边及南端凸出的竖井。

- [山下远摄与端墙](https://commons.wikimedia.org/wiki/File:SH_Ho_College.JPG)
- [书院窗套近照](https://www.shho.cuhk.edu.hk/wp-content/uploads/Tim-1705.jpg)
- [书院校园相册](https://www.shho.cuhk.edu.hk/photos/campus/)

## 资料范围

晨兴高座西面及低座侧面可按 Gravity Partnership 的项目照片交叉核对。格林伯格楼北弧受树木遮挡，各窗的实际开合、百叶片数和通风槽细部按照片与测绘贴图推算。善衡书院现有公开图片以草坪一侧和远景为主，背墙使用航测网格正投影校准，沿用照片显示的窗框、护栏、赤陶饰板及遮阳构件做法。竖井外伸、玻璃间标高和转角按网格截面定位，边框厚度、色差及缝隙按模型比例估计。植被遮挡和楼体之间极窄的间隙仍可能保留旧影像。


### 大学图书馆南立面及扩建翼

- [香港地政总署三维测绘](https://data.gov.hk/en-data/dataset/hk-landsd-openmap-3d-visualisation-map-tile-based-models) 提供楼体和转角定位。在游戏高程 113 米截取南墙，用 26 处外折点和其间内折点重建折板。配合正射投影判断上下窗带、挑梁和下层窄窗位置。
- [Aedas 扩建项目](https://www.aedas.com/en/project/the-chinese-university-of-hong-kong-library-extension-2/) 的[旧馆斜视](https://aedas-wps-hk-prd.oss-cn-hongkong.aliyuncs.com/media/2025/06/CUHK-Library-Ext016-Cary.jpg)和[扩建翼外观](https://aedas-wps-hk-prd.oss-cn-hongkong.aliyuncs.com/media/2025/06/CUHK-Library-Ext020_R-Cary.jpg)，结合[校方馆舍资料](https://www.lib.cuhk.edu.hk/en/about/library-spaces/ul-complex/)和[校园侧光实拍](https://potaihse.blogspot.com/2014/05/cuhk-library.html)判断浅色折面、暗窗、扩建翼幕墙色调和分隔。照片仅用于观察。
- [中大通讯 2012 年转角图](https://www.iso.cuhk.edu.hk/images/publication/archive/newsletter/404/original/U_Library_2012.jpg)可见旧馆南侧窄墙和东南折角。参考旧馆结构，近年环境以测绘为准。
- 北侧背光遮挡，未取得完整正投影近照。北面幕墙格距沿用东侧估算，窗洞进深及下层部分开口为近似。西翼脚手架保留测绘原状。


## V11 低空细节

# 工程樓實景及測繪依據

三張 Wikimedia Commons 原片隨場景載入，保留原始檔案。投影時局部取樣、校正透視、調整曝光，部分窗格重複使用。各相片的衍生貼圖沿用對應的署名及相同方式分享許可。

- eng-pair.jpg · [CUHK engineering buildings.JPG](https://commons.wikimedia.org/wiki/File:CUHK_engineering_buildings.JPG) · Citobun · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) · 2256 × 1496。兩座工程樓南立面，何善衡上部四組淺色板牆、狹窗與兩翼開窗，蒙民偉兩翼窗帶、中央連廊和綠色玻璃。
- eng-shb.jpg · [CUHK SHB.JPG](https://commons.wikimedia.org/wiki/File:CUHK_SHB.JPG) · Tlrmq · [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) · 2736 × 3648。何善衡北面左翼及入口上方，西面幕牆亦取自此樓玻璃窗。
- eng-bridge.jpg · [CUHK SHB Bridge.JPG](https://commons.wikimedia.org/wiki/File:CUHK_SHB_Bridge.JPG) · Tlrmq · [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) · 3648 × 2736。何善衡北面天橋所見上層板牆及低層入口。晚間門廳光照保留於照片內。

[香港中文大學校史館](https://www.cuhk.edu.hk/ugallery/images/milestones/1990s/1991-engineering.jpg)及[中大工程樓群](https://phdforum.se.cuhk.edu.hk/2016/images/cuhk_erb.jpg)照片只作東側出挑框架、橫窗和背向核心筒位置參考，未打包。

測繪底圖沿用校園現有香港地政總署三維網格，以水平剖面及垂直射線量度。何善衡東側三組立柱的橫樑並不等距，三者按各自剖面建模。南立面中段較上部後移約 2.4 米。蒙民偉南翼中部有離開主立面約 6.2 米的內凹窗牆。窗框、簷口、遮陽板與通風百葉以實體構件表達。

東西兩面及部分北面沒有逐窗近攝，使用同樓其他立面的實景局部補足，窗格布置、構件厚度、顏色和遮擋區為近似。原有屋頂設備、內角及天橋仍沿用測繪網格。原片的像素尺寸與畫面輸出尺寸各自獨立，極近距離可見解析度限制。

### 香港中文大學醫院與吐露港公路

依据[地政总署三维测绘](https://data.gov.hk/en-data/dataset/hk-landsd-openmap-3d-visualisation-map-tile-based-models)的多个高度截面定位医院楼体、南北翼的中央内凹、东西窗带和平台。三张原始 JPEG 分别投影到对应朝向，另建竖向遮阳条、百叶、裙楼入口支柱、玻璃雨篷边缘和外墙转角。中庭、机房、车道等沿用原测绘。

- 北面用《南华早报》[2022 年报道](https://www.scmp.com/news/hong-kong/health-environment/article/3169054/coronavirus-hong-kong-500-sample-collection)的[西北侧航拍](https://cdn.i-scmp.com/sites/default/files/d8/images/canvas/2022/03/03/816dfc0a-a577-494e-8d4f-bfa59a07377d_0c42f09f.jpg)，文件 `med-north.jpg`，2000 × 1333。依照片校正伍宜孙伉俪楼、陈廷骅基金会大楼、赛马会医疗大楼及中央标志。
- 南面及西面用《南华早报》[2025 年报道](https://www.scmp.com/news/hong-kong/health-environment/article/3298775/university-hospital-hong-kong-seeks-more-time-repay-hk4-billion-loan)的[西南侧航拍](https://cdn.i-scmp.com/sites/default/files/d8/images/canvas/2025/02/14/d3fa3b71-fdf7-4862-92a6-b065507e6737_dad77e72.jpg)，文件 `med-south.jpg`，4095 × 2730。分段校正朝车站的楼名、外墙百叶、入口和南面玻璃幕墙。
- 东面用《香港商报》[东南角航拍](https://www.hkcd.com/userfiles/1608284670.jpg)，文件 `med-east.jpg`，2048 × 1150。校正朝公路的双翼窗带、侧墙楼名和露台。
- 吐露港公路西侧、单车径旁约 13 × 9.5 米的小楼只有测绘能确认尺度和轮廓。采用简化混凝土外墙和压顶，阴影、分缝和颜色为近似，未辨明门窗或建筑用途。

原图版权归各自权利人，未核实公开分发许可。照片角度、拍摄年份及清晰度不一，转角、侧向可见面、低层和绿化遮挡的局部以同楼邻近窗格或墙段补齐。照片中的反光固定，不能视为每个方向都达到独立原生 4K 的实测纹理。

### 利黃瑤璧樓

[香港中文大學第二十屆國際粵方言研討會交通指引](https://cuhk.edu.hk/chi/yue20/info_directions.html)刊载了从大学站 A、C 出口朝向利黄瑶璧楼的[原始实景照片](https://cuhk.edu.hk/chi/yue20/ELB.jpg)。存档为 `est.jpg`，原图 5312 × 2988 像素，EXIF 显示拍摄日期为 2015 年 11 月 11 日。主体白色窗带、中央红褐色竖带及两端楼梯可辨，底层部分被树遮挡，背面不可见。网页未列出摄影者或开放授权，版权归原权利人，未确认公开再分发许可。

### 信和樓與王福元樓

[香港中文大学视听服务组校园底层课室列表](https://www.avsu.cuhk.edu.hk/zh-hant/classroom_service/lower_level/)载有两栋楼的正面实拍。二者白色墙砖、红色遮阳板及突出窗台相似，楼名可据入口题字区分。[中大校园发展处楼宇名录](https://cuhk.edu.hk/cdo/bldgdir.htm)中，C3d 为信和樓，C3b 为王福元樓，英文名为 Wong Foo Yuan Building。

- [信和樓入口与庭院](https://www.avsu.cuhk.edu.hk/cache/img/8b1dc13b46f33c45283382e1e0752200.jpg)存为 `sino.jpg`，780 × 519。可见两翼、弧形玻璃砖窗、中央凸窗及入口雨篷，低层被树和平台遮挡。
- [王福元樓正面](https://www.avsu.cuhk.edu.hk/cache/img/3679e826133818fd08504b6ef85d0848.jpg)存为 `wong.jpg`，780 × 519。可见入口题字、凸窗、红色水平遮阳板及两翼部分窗列，照片未覆盖顶层和背面。

两张照片为校方网页原始文件，文件说明分别为 IMG_20200619_092149_1 和 IMG_20200619_092454。网页版权标注为 © 1998–2020 Audio Visual Services Unit, Registry, The Chinese University of Hong Kong，未另列摄影者或照片开放授权，未确认公开分发许可。

新增照片以原 JPEG 保存。利黄瑶璧楼的正面按三段白色翼楼和两条红色窗列投影，树后局部借用同立面相邻窗列。信和楼及王福元楼按各自的窗带、凸窗和遮阳板分开投影，部分侧翼和遮挡处使用同楼局部片段。背面未取得独立正射照片。

其他校舍按香港特区政府地政总署三维实景模型中直墙的实测纹理推算窗带、高度和分格。分格、窗台厚度和玻璃反射为近似视觉重建，不是逐窗摄影或竣工测量。地图及照片的年份可能不同，部分窗户、树冠与基座仍缺乏细节。仅供本地体验，未核实开放授权的照片在发布前须另获许可。
