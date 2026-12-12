# 古筝行动 · 审判日号

取材自刘慈欣《三体》的运河段落。摄影从河道上空移到贴近水面的船艏。能读出船名之后，镜头越过天线，转到岸上看驾驶台和烟囱。船身继续向前时，船上的水平线逐渐失去对齐，最后回到开场的俯视角度。

- 在[甲板](https://cellinlab.github.io/three-body-atlas/?episode=canal&t=18)上按空格前进，点选天线可绕到碟面背后看支架。
- 从[烟囱](https://cellinlab.github.io/three-body-atlas/?episode=canal&t=36&focus=stack)观察色带，选择「航行」「错位」「靠岸」对照同一位置。手动拖动时间轴也可以回看。
- [驾驶台](https://cellinlab.github.io/three-body-atlas/?episode=canal&t=27&focus=bridge)两侧能看到舷窗、舷梯平台与橙色救生艇。点「全船」后可以从上方看船艏的转向与船尾的漂移。

[船体](../src/episodes/canal/ship.ts)按截面生成，分别处理侧板与水平面的法线。船名、舷侧锈蚀、吃水标尺、舱窗、天线和栏杆由代码生成。[航迹](../src/episodes/canal/course.ts)与甲板各部分共用绝对时间，探索时的对焦点和电影使用相同变换。[河面](../src/episodes/canal/river.ts)用平面反射相机绘制真实场景，再按波纹偏移采样。树林由多层树冠、棕榈和河岸地形组成，远景天空复用[第二集](human-computer.md)的日出贴图。

这是一段虚构的外景重现。镜头关注无人甲板、船体变形和河面反应。尺度、时间与分层运动为取景简化，未实现材料断裂、船舶稳性、逐块碰撞或完整水动力计算。靠岸时局部几何可能穿插。古筝与河岸录音见[声音设计](atlas-audio.md)。
