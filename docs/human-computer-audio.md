# 人列计算机 · 声音设计

打开[第一声鼓前的机位](https://cellinlab.github.io/three-body-atlas/?episode=human-computer&t=6.5)，按 M 打开声音，再按空格播放。切到自由探索，试着在[高台旁](https://cellinlab.github.io/three-body-atlas/?episode=human-computer&focus=tower&t=8)和[信使身边](https://cellinlab.github.io/three-body-atlas/?episode=human-computer&focus=rider&t=34)听同一段声音。暂停会收住音轨，导出时使用片中原速和当前选择的机位，界面静音不影响成片。

## 听点

- 00:00 至 00:09，山风和旗面先出现，古筝、弦乐及圆号进入。鼓槌落下前，音乐停顿，风和旗声减弱。
- 00:09，主鼓用两份太鼓素材和轮换力度的管弦大鼓采样叠成。击打、低频共鸣和反射共用一次起音。四次击打为一轮，和鼓手每两秒一次的动作对齐。
- 00:11 至 00:23，示范者换旗时能听见衣袖动作。输出换旗比输入晚 0.87 秒。方阵里同时发生的动作使用群体衣料声，按 1.19 秒的节拍分层。
- 00:31 至 00:43，领马每 0.504 秒完成一次步态周期。四蹄的起音位置按动画的着地相位排布，加入马鼻息、鞍具及六匹马从远处跑过麦克风的立体声录音。
- 00:49 至 00:56，机位升高，近地声音退去，低弦和圆号接过旋律。
- 00:56 至 01:06，从[正上方](https://cellinlab.github.io/three-body-atlas/?episode=human-computer&t=56)进入旗阵。接近最后一组时，配乐稍微收低，前后排两次换旗的衣袖声相隔 0.65 秒。声音跟随这组旗手的位置，在自由探索中也能听到。
- 01:06 至 01:12，回到观象台，降低最后几下鼓声，保留远山的空气感。

九条本地音轨分开混合。鼓声方向随镜头朝向改变，距离影响音量、高频和到达时间。传播以 340 米每秒估计，延迟最多按 330 米处理，细小延迟变化合并，未模拟地形遮挡和逐人的声波传播。马群掠过、衣袖和旗布用录音剪辑对齐动作。倍速预览会连同音高一起改变，成片保持原速。本集没有人物对白或旁白。

## 录音与许可

下面的来源页标注 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。Freesound 素材取自各页的公开高质量 MP3 预览，管弦素材取自 VSCO 2 CE 的 WAV。链接指向素材及作者，采样经过剪裁、变速、滤波、声像或空间处理。乐曲按本集时间线重新编写。

| 用途 | 作者与素材 |
| --- | --- |
| 鼓槌起音与鼓皮 | [Xinematix · Taiko Drumloop 002](https://freesound.org/people/Xinematix/sounds/491278/) 的末击、[dirtydowntowner · Taiko](https://freesound.org/people/dirtydowntowner/sounds/261468/) 的开头三击 |
| 管弦大鼓、低音提琴、大提琴、中提琴、圆号 | [Versilian Studios · VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e)，Sam Gossner 与 Simon Dalzell 录制，Elan Hickler / Soundemote 切分 |
| 古筝 | [nanliu_music · GUZHENG](https://freesound.org/people/nanliu_music/sounds/847157/) |
| 山风 | [Partiels · Wind Mountain Drome](https://freesound.org/people/Partiels/sounds/688899/) |
| 旗布和衣袖 | [IENBA · Fabric Flapping](https://freesound.org/people/IENBA/sounds/701647/)、[Nox_Sound · Jacket Whoosh Sequence](https://freesound.org/people/Nox_Sound/sounds/495390/) |
| 近处马蹄 | [BotanicalVan · Horses Mountain Soundscape](https://freesound.org/people/BotanicalVan/sounds/577267/)、[Max_Headroom · Horse Galloping](https://freesound.org/people/Max_Headroom/sounds/175356/) |
| 骑队与鼻息 | bruno.auzet 的 [6 horses gallop](https://freesound.org/people/bruno.auzet/sounds/527430/) 和 [horse snort](https://freesound.org/people/bruno.auzet/sounds/538697/) |

## 编辑与重建

浏览和视频导出直接用 [public/audio/qin](../public/audio/qin) 下的音轨。调整场景里的响度、传播与方向，编辑[混音代码](../src/episodes/human-computer/music.ts)。改写旋律或重新剪辑原始录音时，编辑[编曲](../scripts/audio/arrange.py)和[拟音](../scripts/audio/foley.py)。

重新制作音轨需要 Python 3.13、FFmpeg 和 curl。在仓库根目录运行下列命令，缓存放在项目外。最后一条命令按[清单](../scripts/audio/sources.tsv)下载缺失素材，验证全部 27 个 SHA-256 值后覆盖九条运行时音轨。已有完整缓存时省略 `--fetch` 可离线重建。

```sh
python3.13 -m venv /tmp/atlas-sound-env
/tmp/atlas-sound-env/bin/pip install -r scripts/audio/requirements.txt
/tmp/atlas-sound-env/bin/python scripts/audio/prepare.py /tmp/atlas-samples --fetch
```

若上游换了预览文件，校验会中止。重新检查授权、音头位置和剪辑区间后再更新清单。运行 `npm run test:browser` 可检查浏览器解码、近远声像、播放暂停、跳转和慢速播放。
