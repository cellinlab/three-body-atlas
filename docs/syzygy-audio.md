# 三日连珠 · 声音设计

在[日出时的石台](https://cellinlab.github.io/three-body-atlas/?episode=syzygy)按 M 打开声音，按空格开始播放。也可以从[浑仪开始升空](https://cellinlab.github.io/three-body-atlas/?episode=syzygy&t=29)进入自由探索，围着铜环移动，听它与石台的相对位置发生变化。

## 从地面到太空

- 前 7 秒，低音提琴和大提琴接回上集的 D 与 A 两个音，远处有风和旗声。竖琴再弹出高八度的同一对音。
- 第 7 秒靠近浑仪，第一次听见轴承摩擦。细碎的石粒先动，随后是人群离地时的衣料声。
- 第 19 秒，弦乐给石裂让出空间。大块坍塌的低频和四散小石子的高频分开混音。第 29 秒，已离开底座的浑仪在空中发出第二次金属共鸣。
- 第 36 秒后镜头拉高，地表声音变远。第 48 秒大气消散，环境声已全部退去。此后所听到的是配乐。可以从[第 44 秒](https://cellinlab.github.io/three-body-atlas/?episode=syzygy&t=44)开始听弦乐衰减和重新进入的竖琴。
- 第 61 秒，圆号、长号、大号和弦乐进入合奏。开头的 D 与 A 回来，最后加上 F♯ 和 E，让终止和弦留有一点悬念。

[混音器](../src/episodes/syzygy/music.ts)用播放时间定位每条录音，拖动时间轴和逐帧导出都可从中间起听。浑仪声跟随模型，石裂声以正在解体的整座台基为近似声源。地表层的音量受[大气系数](../src/episodes/syzygy/physics.ts)和机位高度影响。不同材质的传播、遮挡和声速延迟没有单独模拟。

## 录音和采样

配乐由本集的[编曲脚本](../scripts/audio/syzygy.py)逐个音符排布。管弦、竖琴、锣、吊镲和管钟取自 [Versilian Studios · VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e)。以锣面摩擦、弓拉吊镲和管钟的录音组合出浑仪的拟音。

石裂和碎屑用四份 Freesound 公开高质量 MP3 预览剪辑。下列录音的源页面标注 [CC0](https://creativecommons.org/publicdomain/zero/1.0/)。

| 录音 | 使用方式 |
| --- | --- |
| [AlanCat · rockfall2a.wav](https://freesound.org/people/AlanCat/sounds/389303/) | 立体声落石，截取不同段落并降速，形成连续的低频震动和石块碰撞 |
| [blaukreuz · avl03.wav](https://freesound.org/people/blaukreuz/sounds/162669/) | 小型山石滑落，部分倒放，表现失重时的细碎砂砾 |
| [loganzsound · Concrete Breaks Several Denoised](https://freesound.org/people/loganzsound/sounds/843339/) | 混凝土碎块的分次撞击，分别控制起音、音高与声像 |
| [discofield · Stone crash](https://freesound.org/people/discofield/sounds/711657/) | 碎石复合声，降低音高并收窄高频，强调几次主要断裂 |

风、旗和人群衣料复用[上一集](human-computer-audio.md)的录音，来源为 [Partiels](https://freesound.org/people/Partiels/sounds/688899/)、[IENBA](https://freesound.org/people/IENBA/sounds/701647/) 和 [Nox_Sound](https://freesound.org/people/Nox_Sound/sounds/495390/)。

## 重建

浏览器直接读取 [alignment、fault、scree 和 bronze](../public/audio/syzygy) 及 [wind、banner 和 relay](../public/audio/qin)。一次性重建前四条音轨需要 Python 3.13、FFmpeg 和 curl。运行下面的命令将按[清单](../scripts/audio/syzygy.tsv)取回 37 份原始采样，核对 SHA-256 后覆盖本集的四条音轨。有完整缓存时，省略 `--fetch` 即可离线重建。

```sh
python3.13 -m venv /tmp/atlas-sound-env
/tmp/atlas-sound-env/bin/pip install -r scripts/audio/requirements.txt
/tmp/atlas-sound-env/bin/python scripts/audio/syzygy.py /tmp/atlas-samples --fetch
```
