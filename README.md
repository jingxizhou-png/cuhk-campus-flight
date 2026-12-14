# 飞越中大 · CUHK Campus Flight

[**在线驾驶 V12**](https://jingxizhou-png.github.io/cuhk-campus-flight/v12/hd.html)　·　[**20 组 4K 近景对比**](https://jingxizhou-png.github.io/cuhk-campus-flight/compare/)　·　[分享主页](https://jingxizhou-png.github.io/cuhk-campus-flight/)　·　[下载 V12](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/tag/v12)

驾驶 CU-11 飞过香港中文大学的九所书院，在百万大道练习起降。也可以从「校园近景」直接进入梅云堂，沿外墙查看窗洞、遮阳片与连廊。

## 近看 V12 的变化

打开[近景对比](https://jingxizhou-png.github.io/cuhk-campus-flight/compare/)，拖动分隔线，在相同角度比较 V11 和 V12。选择 100% 可查看原始像素。每张对比图均为 3840 × 2160。

| 游戏机位 | 观察重点 |
| --- | --- |
| 89–94 | 新亚书院梅云堂两翼、北面窄窗和屋顶天窗 |
| 95–96 | 逸夫科学大楼南侧彩色曲面与玻璃分格 |
| 97–101 | 北侧住宅的阳台、山脊树冠与林下阴影 |
| 102–105 | 山坡球场的围网、大学图书馆和田家炳楼 |
| 106–108 | 百万大道两端、邵逸夫堂前的树列与铺地 |

V12 增补了 [34 张实景照片的参考索引](v12/REFERENCE-V12.md)，用于核对建筑、植被和球场。新加入游戏的[梅云堂照片](https://commons.wikimedia.org/wiki/File:2023年7月-新亞梅雲堂.jpg)由建園春秋拍摄，原图为 9248 × 6936 像素。游戏从不同窗户取样，将局部影像投射到重建的窗面上。照片和衍生的窗面影像按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 许可提供。

4K 表示渲染输出尺寸。测绘影像的分辨率因地点而异，树木遮挡的外墙、部分建筑背面和屋顶设施仍采用近似重建。

## 第一次飞行

**按视野加载**　[4K 驾驶](https://jingxizhou-png.github.io/cuhk-campus-flight/v12/hd.html)适用于支持 WebGL 2 的桌面或 iPad 浏览器。首批四个数据包约 19.8 MB，还会加载程序、树木、底图和视野内的实景细节。等待底部进度条消失后再近看窗户。轻拖操控方向与升降，按住右侧 **＋ / −** 调速。显存有限时可选[流畅模式](https://jingxizhou-png.github.io/cuhk-campus-flight/v12/hd.html#smooth)。另外保留了[轻量驾驶](https://jingxizhou-png.github.io/cuhk-campus-flight/v11/fly.html)，它沿用原有简化地图。

**全量桌面版**　推荐用支持 WebGL 2 的桌面版 Chrome 打开[游戏](https://jingxizhou-png.github.io/cuhk-campus-flight/v12/)，选择「环校飞行」，点击「开始飞行」。首次进入三维地图需要加载约 490 MB 数据。也可下载[离线游戏](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v12/CUHK-Campus-v12.html)或[离线对比图](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v12/CUHK-Campus-v12-Compare.html)，用浏览器直接打开 HTML 文件。

| 操作 | 按键 |
| --- | --- |
| 升降、转向 | **↑ ↓**、**← →** |
| 加速、减速 | **W**、**S** |
| 切换视角、查看帮助 | **C**、**/** |
| 进入或退出校园近景、切换画质 | **V**、**U** |
| 公路进场 | **L**，也可以从「地点」选择百万大道步行区 |

按住 **↓** 持续下降，触地后按 **S** 制动。起飞时持续按住 **W + ↑** 加速并抬轮。详见[驾驶指南](v12/README.md)。本项目为非官方校园模拟，场景和飞行参数仅用于游戏。

[V12 低空近景短片](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v12/CUHK-Campus-v12-Low-Pass.mp4) 按次序展示 20 个新机位，时长 30 秒。无配乐和机身遮挡，可配合[逐帧检查](v12/QA/arc12.json)查看。

## V11 飞行演示

[分享主页](https://jingxizhou-png.github.io/cuhk-campus-flight/)保留了上一版的 1080p 预览和封面。全片 1 分 48 秒，点击「百万大道起降」可跳至 01:14 查看接地、刹停和重新起飞。

[下载 V11 的 4K 原片](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v11/CUHK-Campus-v11-Grand-Tour.mp4) · [分镜播放器与逐帧报告](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v11/CUHK-Campus-v11-Grand-Tour.html) · [版本存档](ARCHIVE.md)

## 离线运行

V12 请用上述离线单文件或[源码包](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v12/CUHK-Campus-v12-Source.zip)。源码包解压后可在包含 index.html 的目录中运行下方服务器命令，再打开 http://127.0.0.1:8080/ 。此前的 [V11 文件夹启动器及兼容说明](v11/README.md)仍可使用。只选择自己信任的目录。

## 开发与复核

[网页版工程](v12/)会分块加载地图，在浏览器内复原测绘数据。[源码包](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v12/CUHK-Campus-v12-Source.zip)包含完整地图、照片和[测试记录](v12/QA/)。克隆仓库后可从根目录启动静态服务器。

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

打开[本地游戏](http://127.0.0.1:8080/v12/)或[本地对比图](http://127.0.0.1:8080/compare/)。批量下载 V12 时，可运行 `python3 download.py --version 12`，工具会依照[清单](manifest.json)核对 SHA-256。

## 数据、影像与署名

[地理数据及版权声明](v12/REFERENCES.md) · [建筑实景照片与许可说明](v12/CREDITS.md) · [Three.js 许可](v12/THREE-LICENSE)

校园实景基于香港特别行政区政府地政总署的三维测绘数据。第三方图片、地图与代码的权利归各自权利人。部分校方实拍照片的公开转载许可尚未确认。若需复用，请先查阅各项来源与授权。

© The Government of the Hong Kong Special Administrative Region. All rights reserved. Source: Lands Department.
