# 太阳系二维化

这一集取材自刘慈欣《三体Ⅲ·死神永生》第五部的二维太阳系段落。电影沿着海王星、土星、地月、太阳和木星依次移动。最后从上方回看，原本高低错落的球体已经摊在同一张画面上。

## 三个机位

- [地球 · 第 26 秒](https://cellinlab.github.io/three-body-atlas/?episode=flatland&t=26&focus=earth)。按「接触前」「跌落」「展开」切换时间，拖到侧面看球体在平面上方还剩多少。往后播放几秒，可以看到海洋外侧出现六角形冰晶。
- [太阳 · 第 44 秒](https://cellinlab.github.io/three-body-atlas/?episode=flatland&t=44&focus=sun)。选「展开」再把镜头拉近，观察日珥如何越过金色的边缘，向外翻卷。
- [整幅画 · 第 66 秒](https://cellinlab.github.io/three-body-atlas/?episode=flatland&t=66&focus=all)。点右上方的土星或画面中其他行星可逐个观看。按空格看余光消退。

## 运动与取景

[场景布局和镜头](../src/episodes/flatland/layout.ts)将太阳、八颗行星和月球放在同一组坐标中。所有天体都落向同一个平面。接触前，镜头追随球心。接触后，[着色器](../src/episodes/flatland/shells.ts)逐帧裁掉进入平面的部分，平面上的半径按接触进度的平方根增长，令展开面积随时间均匀增加。坠落进度可以通过时间轴反向查看。

海王星的深色内核、浅色冰幔和蓝色大气，地球的剖层与水汽，太阳的辐射区和对流区分别采用不同纹理。[平面上的笔触、冰晶和弧线](../src/episodes/flatland/paint.ts)按固定种子生成。为了在一个镜头中辨认各颗行星，尺寸、位置与时间经过编排，未按真实轨道、天体内部尺度或热力学方程求解。展开采用小说的物理设想，平面仍保留微小渲染间距。

## 素材

- 地球表面使用 NASA Earth Observatory 的 [The Blue Marble (2002)](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/) 拼接影像。[原图](https://assets.science.nasa.gov/content/dam/science/esd/eo/content-feature/bluemarble/images/land_ocean_ice_cloud_2048.jpg)和[本地文件](../public/textures/flatland/land_ocean_ice_cloud_2048.jpg)分辨率均为 2048 × 1024。图像制作来自 NASA Goddard Space Flight Center 的 Reto Stöckli 与 Robert Simmon。详见 [NASA 署名信息](https://science.nasa.gov/resource/blue-marble/)。
- 太阳表面复用[第三集的 171 Å 观测图](syzygy.md)，另行配色。Courtesy of NASA/SDO and the AIA, EVE, and HMI science teams.
- 银河与木星云带复用[第一集的贴图](art-direction.md)。其余表面在着色器内生成。
