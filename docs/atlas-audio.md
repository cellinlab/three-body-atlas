# 第四至十集 · 音乐与环境声

七集各有一份 72 秒的立体声配乐。打开电影后按 M 听声音，按空格播放。逐帧导出会在独立的音频时间轴上重放同一套混音。

| 集数 | 听哪个细节 |
| --- | --- |
| 04 | 麦田里的竖琴音型重复一次，对应重复出现的白屋。第 39 至 48 秒，风和水逐渐消失。 |
| 05 | 环出现时低铜管和锣同时进入。第 33 秒起竖琴向下走八个半音，接住点阵倒数。 |
| 06 | 海王星的弓擦吊镲逐渐让位给弦乐，地球摊开时换成管钟和竖琴。太阳的两句铜管之后，旋律沿原路走回开头。 |
| 07 | 两段短弓脉动分属加速器和蚀刻船。镜球升维时，高音管钟从高向低收束。 |
| 08 | 公路节奏和轴心灯海都用短弓与大鼓，靠近木卫二时转入低音长号。最后回到开头的 D 音。 |
| 09 | 河岸水声和古筝先出现。烟囱色带开始错位时留出一段空隙，接上变调后的金属摩擦和碎裂录音。 |
| 10 | 银线段的脉冲逐渐加密。飞到地面才能听到风与水。最后几声竖琴接回第四集麦田的音型。 |

[编曲脚本](../scripts/audio/atlas.py)定义每段旋律、配器、音区、起音和空间混响。弦乐、铜管、弓擦吊镲、竖琴、管钟及大鼓取自 [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e)。第九集还用到 [nanliu_music 的古筝](https://freesound.org/people/nanliu_music/sounds/847157/)和 [discofield 的碎石](https://freesound.org/people/discofield/sounds/711657/)。这些录音的项目资料见[第二集](human-computer-audio.md)和[第三集](syzygy-audio.md)。

[实时混音](../src/episodes/soundtracks.ts)在第四、九、十集另行加载第二集的风声和 [salilnair 的湖岸水声](https://freesound.org/people/salilnair/sounds/524688/)。水声采用该录音的 CC0 高质量预览，剪去首尾、做交叉渐变后形成 48 秒循环。水声响度与高频按观察高度近似衰减，空间场景中保留的是配乐。没有模拟声速或逐次反射。

## 重建

需要 Python 3.13、FFmpeg 和 curl。以下命令会用[第三集清单](../scripts/audio/syzygy.tsv)与[补充清单](../scripts/audio/atlas.tsv)核对采样的 SHA-256，重新生成 [audio/atlas](../public/audio/atlas) 下的八份 MP3。已有原始采样时可去掉 `--fetch`。

```sh
python3.13 -m venv /tmp/atlas-sound-env
/tmp/atlas-sound-env/bin/pip install -r scripts/audio/requirements.txt
/tmp/atlas-sound-env/bin/python scripts/audio/atlas.py /tmp/atlas-samples --fetch
```
