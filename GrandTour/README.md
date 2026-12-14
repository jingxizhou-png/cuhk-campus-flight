# 飞越中大 · Grand Tour

[下载 4K 正片](https://github.com/jingxizhou-png/cuhk-campus-flight/releases/download/v11/CUHK-Campus-v11-Grand-Tour.mp4)　·　[22 段分镜](chapters.json)　·　[检测摘要](verifyvid/extended.json)　·　[原始逐帧记录](verifyvid/extended.csv)

本目录是加长版的拍摄、配乐、合成和检测工程。渲染依赖同仓库的 [V11](../v11/) 。两侧树木、路面和拍摄机位有影片专用调整。48 秒短片的工程在 [Film](../v11/Film/)。原始游戏不依赖影片工具。

01:14 至 01:32 记录了百万大道上的一次连续模拟。第 2340 帧接地，第 2610 帧离地，帧号从零开始。四个机位共用同一条轨迹。相机按镜头编排，驾驶输入预先设定。分镜数据与 4K 原片对应，网页 1080p 预览另行编码。

## 重建影片

以下步骤在 Apple Silicon Mac 上运行。需要 Chrome、Node.js、Python 3、NumPy、SciPy、pyloudnorm、支持 AAC 的 FFmpeg 和 Xcode 命令行工具。请在单独的仓库副本中重建，以保留原始测量记录。使用不同的浏览器、显卡或编码器可能产生不同结果。

```sh
cd GrandTour
npm install --no-save playwright mp4-muxer@5.2.2
(cd score && python3 compose.py && python3 verify.py)
node capture.mjs demo > capture.txt
python3 metadata.py
mkdir -p ../outputs
film="../outputs/CUHK Campus v11 - Grand Tour.mp4"
ffmpeg -i demo.mp4 -i score/flight.wav -f ffmetadata -i chapters.ffmeta -map 0:v:0 -map 1:a:0 -map_metadata 2 -map_chapters 2 -c:v copy -c:a aac -b:a 288k -ar 48000 -movflags +faststart "$film"
sh verifyvid/compile.sh
python3 verifyvid/check.py "$film" 3240 --tag extended
python3 validate.py
python3 review/build.py
node review/test.mjs
```

## 影像

[实景数据与署名](../v11/REFERENCES.md) · [实拍来源及许可说明](../v11/CREDITS.md)。第三方素材的权利归原权利人，部分校方实拍照片尚未确认可公开再分发。项目为非官方校园仿真。
