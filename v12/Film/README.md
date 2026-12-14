> 下文记录 V11 的 48 秒摄影脚本，保留以便在更新后的校园上重拍。网页上的 108 秒长片使用另一套脚本。V12 的 20 段近景检查见 [QA](../QA/README.md)。

# 凌空轉向 · Crosswind Eleven

片长 48 秒，30 fps，共 1,440 帧。音乐为本版原创的 24 小节电子器乐，120 BPM，48 kHz 立体声。影片使用和游戏相同的地形、建筑、CU-11 及飞行控制模块。镜头运动、仪表字幕和合成声效用于展示。

| 时间 | 内容 | 驾驶与镜头 |
| --- | --- | --- |
| 0–4 秒 | 机身近拍 | 预设曲线飞越吐露港岸线 |
| 4–16 秒 | 进场、接地、滑跑、抬轮和爬升 | 三个镜头共用同一次飞行。提前 7 帧进入下降。第 201 帧接地，第 356 帧离地，帧号从 0 开始 |
| 16–22 秒 | 百万大道连续反向转弯 | 反复交替左右转向指令 |
| 22–28 秒 | 盘旋爬升 | 转弯、加速和拉升组合 |
| 28–32 秒 | 空中环拍 | 追拍镜头绕过机头、座舱和机尾 |
| 32–40 秒 | 俯冲与低空拉起 | 两个镜头共用同一条模拟轨迹 |
| 40–44 秒 | 越岭 | 新亚一带的俯仰与反向压坡度 |
| 44–48 秒 | 远飞 | 按摄影曲线飞离校区 |

中间 40 秒通过游戏的飞行模型解算，输入来自预先编排的连续控制量。机身角度和速度对应各帧的实际模拟数据。对每个镜头预先计算机体网格的最大投影范围，一次确定该镜头视场角的修正量。录制时对每帧做 WebGL 样本可见性查询，飞机中心出画或机体被完全遮挡均会终止录制。检查不排除局部遮挡。

可在 Apple Silicon Mac 上单独重现。安装 Chrome、Node.js、Python 3、NumPy、SciPy、pyloudnorm 与具备 AAC 支持的 FFmpeg 后，在本目录中执行以下命令。录制依赖 Playwright、本地 Chrome 的 WebCodecs 及 mp4-muxer 5.2.2。每次录制需要足够的内存和约 1 GB 临时存储空间。不同系统字体、GPU 和编解码器会造成细微差异。

```sh
npm install --no-save playwright mp4-muxer@5.2.2
(cd music && python3 compose.py && python3 verify.py)
node capture.mjs demo
ffmpeg -i demo.mp4 -i music/flight.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 288k -ar 48000 -movflags faststart flight.mp4
sh ../QA/compile.sh
python3 ../QA/check.py flight.mp4 1440 --tag recheck
```

打开离线游戏无需安装上述依赖。
