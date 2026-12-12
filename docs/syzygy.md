# 三日连珠 · 从旗手到三颗太阳

取材自刘慈欣《三体》第 17 章。第三集从上一集的观象台开始。人列计算机的通道还在，最先变化的是脚下的沙子。

## 可以自己换个位置看

- [跟着旗手离地](https://cellinlab.github.io/three-body-atlas/?episode=syzygy&focus=witness&t=12)。按空格播放，转动镜头看他与地面影子的距离。悬浮时点选旁边的人，镜头会改为跟随那个人。
- [从石台下看天光](https://cellinlab.github.io/three-body-atlas/?episode=syzygy&t=32.5)。按空格，越过悬空的最后一层石块，接着从空中看同一片平原。可以和上一集[第 56 秒的俯视镜头](https://cellinlab.github.io/three-body-atlas/?episode=human-computer&t=56)对照。
- [对着太阳看](https://cellinlab.github.io/three-body-atlas/?episode=syzygy&focus=suns&t=52)。保持时间暂停，点「侧面」绕开前面那颗恒星。点一颗恒星，滚轮推近表面。「错开」和「重合」会同时切换时间与机位。

## 遮挡、升力与尺度

[三颗恒星](../src/episodes/syzygy/physics.ts)各有自己的球心和半径。开场时，从阵列中心到三个球心的方向一致，最近一颗的视半径最大。沿着这条线往上看，只能看见一轮太阳。第 54 秒开始，后两颗沿相反的方向偏移，最后露出一红一蓝两道弧。侧面视角与正面视角共用同一组球体。天体距离与运转时间都做了大幅压缩，画面里的位移不代表真实公转速度。

真实引力同样会加速整颗行星。要判断地面与物体能否分离，还需要考虑它们受到的差异引力、行星自身的引力与结构，参见 [NASA 的潮汐说明](https://science.nasa.gov/moon/tides/)。本集采用小说中的灾变设定，按镜头编排离地、碎裂和大气流失。没有求解多体轨道、岩体应力或流体方程。

- 地面以米为单位。离开支撑后经过 `u` 秒，主体的基准上升高度为 `0.034u² + 0.0108u³` 米。人群和石台各层有不同的起点，叠加独立的平移与翻转。所有位姿都能从时间直接重算。密集区域没有逐对象碰撞检测，局部可能穿插。
- [人群](../src/episodes/syzygy/crowd.ts)沿用[第二集的格点](../src/episodes/human-computer/logic.ts)。三千万个位置分布在一万个方阵内。远景每阵抽取 75 个点，镜头附近补全队列，再按距离切换到立体人形。最近的 42 个位置可以独立驱动身体关节和旗布。
- [七层石台](../src/episodes/syzygy/monument-terrace.ts)有 2980 个石块实例。[浑仪](../src/episodes/syzygy/monument-instrument.ts)可以单独跟踪。第 25 至 48 秒，天空由晨光过渡到银河，地面声随空气和距离衰减。详见[声音设计与素材来源](syzygy-audio.md)。

## 影像来源

三幅图都来自地球附近观测的同一个太阳。取自 [NASA 太阳动力学天文台 SDO 的 AIA 图像目录](https://sdo.gsfc.nasa.gov/assets/img/latest/)，[使用说明](https://sdo.gsfc.nasa.gov/data/rules.php)。[着色器](../src/episodes/syzygy/sky.ts)把图像的亮度结构投射到球面，重新配色并绘制边缘辉光。恒星背面的细节由同一张图像延展，色彩按剧情选择。

Courtesy of NASA/SDO and the AIA, EVE, and HMI science teams.

原站的 `latest` 文件会更新。下列本地文件保留本次使用的 2048 像素图，哈希用于核对版本。

| 球体 | 图像与原始地址 | SHA-256 |
| --- | --- | --- |
| 金日 | [本地快照](../public/textures/sdo/0171.jpg) · [171 Å](https://sdo.gsfc.nasa.gov/assets/img/latest/latest_2048_0171.jpg) | `e0e28882f25d8511fc70b19cf3c11b3618d42c0982ba67d2c7c3a1912069a4ee` |
| 赤日 | [本地快照](../public/textures/sdo/0304.jpg) · [304 Å](https://sdo.gsfc.nasa.gov/assets/img/latest/latest_2048_0304.jpg) | `eeddbfc2b0d5a14251dc53ab4cec05799e7fff4bdafdd3fddbf0846dc687477b` |
| 苍日 | [本地快照](../public/textures/sdo/0193.jpg) · [193 Å](https://sdo.gsfc.nasa.gov/assets/img/latest/latest_2048_0193.jpg) | `27dae9163a9de553faf91c16a206ec1e2498444a46b716fce0b97480322d20eb` |

地表与日出远景复用[第二集的生成贴图](human-computer.md)，银河复用[第一集的星空](art-direction.md)。
