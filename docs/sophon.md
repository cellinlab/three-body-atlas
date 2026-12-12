# 智子展开

这一集取材自刘慈欣《三体》第 33 章，沿三次展开的不同结果推进。先看细丝穿过轨道，再看许多小眼睛聚成一只巨眼。最后一次展开形成包围行星的曲面，镜头从蚀刻船旁边退回轨道，才看得清电路的规模。

## 自由探索

- [巨眼 · 第 22 秒](https://cellinlab.github.io/three-body-atlas/?episode=sophon&t=22&focus=eye)。转到侧面再按空格，观察虹膜褪去时球体表面的倒影。
- [薄膜 · 第 35 秒](https://cellinlab.github.io/three-body-atlas/?episode=sophon&t=35&focus=shell)。从侧面看薄膜的边界怎样沿球面推进。
- [蚀刻船 · 第 45 秒](https://cellinlab.github.io/three-body-atlas/?episode=sophon&t=45&focus=worker)。滚轮拉近舱窗、桁架和蚀刻点，点「全景」看整片电路。
- [四颗镜球 · 第 69 秒](https://cellinlab.github.io/three-body-atlas/?episode=sophon&t=69&focus=orbs)。点一颗镜球后转动视角，可以在它的曲面上找到下方的行星。

## 模型与视觉设定

- [轨道、细线与蚀刻船](../src/episodes/sophon/machinery.ts)采用 480 个重复轨道单元、2200 条分段曲线、一艘带独立蚀刻点的近景工作船，以及 1200 个远景工作船实例。点远处的船会转到近景代表船。
- [行星和镜面](../src/episodes/sophon/optics.ts)按照视点和表面法向计算反射方向。若射线与行星相交，使用同一套地表着色计算反射。银河来自天空贴图，太阳由光源方向近似。反射没有递归计算其他镜球、轨道和船只。
- [二维薄膜](../src/episodes/sophon/membrane.ts)由球冠逐渐展开。电路板纹理贴在曲面自身的坐标上，近处能看到金属走线、触点和焊盘。亮度脉冲用于表现写入顺序，未执行实际芯片逻辑。
- [镜头与时间轴](../src/episodes/sophon/layout.ts)压缩了小说中的多轮实验和制作周期。镜球的形成与收缩通过三维投影表现，未模拟高维粒子的物理过程。

银河、金属贴图来自[第一集](art-direction.md)，行星地表混合了[第二集的黄土纹理](human-computer.md)和程序噪声。虹膜、城市灯光及电路由本集着色器绘制。
