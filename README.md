# 飞越中大 · CUHK Campus Flight

[**在线体验与观看**](https://jingxizhou-png.github.io/cuhk-campus-flight/)　·　[**4K 驾驶**](https://jingxizhou-png.github.io/cuhk-campus-flight/v11/hd.html)　·　[**4K 加长版**](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v11/CUHK-Campus-v11-Grand-Tour.mp4)　·　[全部 55 个文件](ARCHIVE.md)

[![CU-11 飞越香港中文大学和吐露港](poster.jpg)](https://jingxizhou-png.github.io/cuhk-campus-flight/)

驾驶 CU-11 飞越香港中文大学，低空经过未圆湖、九所书院和大学图书馆，在百万大道练习起降。非官方校园模拟项目。

## 第一次飞行

**原版 4K**　用支持 WebGL 2 的 iPad Safari 或桌面浏览器打开[4K 驾驶](https://jingxizhou-png.github.io/cuhk-campus-flight/v11/hd.html)，保持「4K 画质」勾选，点「开始飞行」或「校园近景」。进入后会继续补充镜头附近的原始模型和贴图。若 Safari 自动重载，可先用[原版流畅画质](https://jingxizhou-png.github.io/cuhk-campus-flight/v11/hd.html#smooth)进入同一三维场景，再点画质按钮切换。

**轻量版**　用 Safari 或其他现代浏览器打开[轻量驾驶](https://jingxizhou-png.github.io/cuhk-campus-flight/v11/fly.html)，选择出发地点，点「开始飞行」。拖动画面转向和升降，按住右侧 **＋ / −** 调速。轻量版首次下载约 2.8 MB，无需 WebGL。校园由测绘数据简化而来，保留九所书院和三处起降练习。

**全量桌面版**　用支持 WebGL 2 的桌面浏览器打开[完整三维场景](https://jingxizhou-png.github.io/cuhk-campus-flight/v11/index.html?hd=1&full=1)，选择「环校飞行」并点击「开始飞行」。地图约 470 MB，包含建筑近景和更多机位。按 **U** 切换画质，加载期间可点「返回轻量驾驶」。

### 离线驾驶

1. 下载[当前版 ZIP](https://github.com/jingxizhou-png/cuhk-campus-flight/archive/refs/heads/main.zip)，将整个压缩包解压到本机。
2. 用桌面版 Chrome 打开 `v11/index.html`，点击「选择并运行 v11 文件夹」，选中刚解压的 `v11` 目录。仅选择可信的项目目录。游戏会在本机读取代码和地图，无需上传。
3. 如果拿到的是已打包的 `CUHK-Campus-Offline` 文件夹，保留 `data` 目录，直接打开同级 `index.html` 即可。

[V11 原版单文件](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v11/CUHK-Campus-v11.html)保留在历史发布中。它需要先解析约 606 MB 的内容才能运行游戏代码。已下载原版时，可以用[离线启动器](v11/README.md#模块化工程)直接读取其中的地图和照片。

### 键盘驾驶

| 操作 | 按键 |
| --- | --- |
| 升降、转向 | **↑ ↓**、**← →** |
| 加速、减速 | **W**、**S** |
| 切换视角、查看帮助 | **C**、**/**（高清版） |
| 公路进场 | **L**，也可以从「地点」选择百万大道步行区 |

按住 **↓** 持续下降，触地后按 **S** 制动。起飞时持续按住 **W + ↑** 加速并抬轮。详见[驾驶指南](v11/README.md)。场景和飞行参数仅用于游戏。

## Grand Tour · 1 分 48 秒

[在线预览](https://jingxizhou-png.github.io/cuhk-campus-flight/)提供 1080p 视频。选「百万大道起降」可跳至 01:14，飞机于 01:18 接地，刹停后重新加速，在 01:27 离地。

| 下载 | 内容 |
| --- | --- |
| [4K 加长版 MP4](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v11/CUHK-Campus-v11-Grand-Tour.mp4) | 3840 × 2160，30 帧/秒，22 段分镜 |
| [分镜播放器与逐帧报告](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v11/CUHK-Campus-v11-Grand-Tour.html) | 打开后选取上面的 MP4，即可逐帧查看飞行数据 |
| [48 秒演示](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v11/CUHK-Campus-v11-Demo.mp4) · [画面报告](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v11/CUHK-Campus-v11-Frame-Audit.html) | 短片和原版质量检查结果 |
| [建筑对照](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v11/CUHK-Campus-v11-Compare.html) | 近景渲染对比 |
| [V11 完整源码与地图](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v11/CUHK-Campus-v11-Source.zip) | 原始模块化工程，含独立地图文件、参考资料与测试记录 |
| [全部历史版本](ARCHIVE.md) | V1 至 V11 的游戏、视频、截图、报告和源码 |

## 开发与复核

本仓库包含[网页版工程](v11/)、[加长版影片工程](GrandTour/)、[短片工程](v11/Film/)与[检测数据](v11/QA/)。4K 驾驶按视野读取地图，全量桌面版在浏览器中复原全部数据。克隆后可从仓库根目录启动静态服务器。

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

访问 [本地首页](http://127.0.0.1:8080/) 或 [本地游戏](http://127.0.0.1:8080/v11/hd.html)。本机服务器也可以断网使用。详见[打包方法](v11/README.md#模块化工程)和[离线测试](v11/QA/README.md#离线启动测试)。

## 批量下载

日常体验只需上方的在线链接或离线游戏。希望保存多个文件时，用 Python 3 在仓库目录中执行下列命令之一。工具将按[清单](manifest.json)下载、核对 SHA-256 并恢复原始名称。已有且校验相同的文件会跳过。

```sh
python3 download.py --version 11
python3 download.py --all
```

全部 55 个原始成品合计 9.47 GiB，保存在 `downloads/`。也可以单独下载 [download.py](download.py) 与 [manifest.json](manifest.json)，保存在同一目录使用。

## 数据、影像与署名

[地理数据及版权声明](v11/REFERENCES.md) · [建筑实景照片与许可说明](v11/CREDITS.md) · [Three.js 许可](v11/THREE-LICENSE)

校园实景基于香港特别行政区政府地政总署的三维测绘数据，校舍立面部分依据照片及同楼窗格推算。4K 指目标渲染分辨率或影片输出尺寸，遮挡区域与部分立面存在近似重建。第三方图片、地图与代码的权利归各自权利人。部分校方实拍照片的公开转载许可尚未确认。若需复用，请先查阅各项来源与授权。

© The Government of the Hong Kong Special Administrative Region. All rights reserved. Source: Lands Department.
