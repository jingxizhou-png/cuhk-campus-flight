# V12 校园画面检查

- [108 组静帧的结果摘要](audit.md)和[逐机位数据及原图哈希](stills.csv)。游戏机位从 1 编号，原始 JPEG 和日志中的编号从 0 开始。拍摄参数在 [full.json](full.json)，每组依次是相机位置、目标位置和垂直视场角。
- 在桌面版 Chrome 实测独立 HTML 的 4K 与流畅模式来回切换，按键降落、滑停、持续加速抬头离地、镜头切换及打开 108 个近景机位的列表。
- 尺寸、边缘、亮度和图块加载检测可以筛出疑点。建筑窗数、题字、遮挡和真实位置仍需对照实景，无法用一个分数代表。

## 重现静帧测试

在 Apple Silicon Mac 安装 Chrome、Node.js、Playwright、Python 3、NumPy 和 OpenCV。进入 Film 目录，运行以下命令。需要配套的 V11 源码包时，先解压，使用环境变量 GAME_ROOT 指向它的绝对路径。两版均按本次的 108 组参数渲染。

```sh
mkdir -p before after
GAME_ROOT="/path/to/CUHK Campus v11" node stills.mjs before/cam 3840 2160
node stills.mjs after/cam 3840 2160
python3 ../QA/audit.py . --out recheck
```

原始 JPEG 共数百 MB，未随源码重复打包。第 89–108 号机位的两版原图在对照页面内。

## 低空动态检查

[摄影参数](../Film/extra.json)对应 20 个新增机位。每段以独立相机沿局部弧线移动 45 帧，合计 900 帧，时长 30 秒。无飞机及界面遮挡，便于检查楼面、场地与树冠。可在 Film 目录安装 Playwright 和 mp4-muxer 5.2.2 后运行以下命令。

```sh
node capture.mjs sides
python3 ../QA/check.py sides.mp4 900 --tag recheck
```

逐帧脚本通过 macOS AVFoundation 读取编码视频，需已安装命令行开发工具。检测范围限定在所列镜头。自由驾驶时的显卡、网络、视角和显示器缩放都会影响画面。

本次 [900 帧检查摘要](arc12.json) 与 [逐帧结果](arc12.csv) 对应发布文件 CUHK-Campus-v12-Low-Pass.mp4，原始编码文件名为 sides.mp4。渲染器在送交编码前逐帧确认画布大小、上下文状态和地图图块队列。解码后逐帧检查尺寸、时间戳、亮度分布、局部边缘和相邻帧变化。摄影镜头之间存在刻意切换。

静帧中有 8 处至少一项统计指标下降了 15% 以上，请结合画面阅读。第 91、93 号的白墙面积及曝光有变化，第 107 号的道路、铺装取代了原树底杂块。第 17、23、33、55 和 108 号仍有部分背景、背墙及树下的测绘模糊。
