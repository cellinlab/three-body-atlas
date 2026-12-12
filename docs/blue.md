# 一千八百九十万年 · 岩层里的信

取材自刘慈欣《三体Ⅲ·死神永生》第六部〈银河纪元 409 年，我们的星星〉及重返蓝星的段落。蓝色是陆地上植物的颜色，海水是淡黄色的。穿梭机回到同一坐标时，地貌、气候和植物都已变了。

## 自由探索

- 在[蓝星轨道](https://cellinlab.github.io/three-body-atlas/?episode=blue&t=5&focus=globe)切换「起始」和「尾声」，比较冰雪退去、植被转紫前后的行星。点[穿梭机](https://cellinlab.github.io/three-body-atlas/?episode=blue&t=13&focus=shuttle)看舷窗与表面接缝，按空格随行。
- [回到地表](https://cellinlab.github.io/three-body-atlas/?episode=blue&t=29)能看到树木退开，留下根须的印痕。点[小气球](https://cellinlab.github.io/three-body-atlas/?episode=blue&t=42&focus=life)追踪它在林中漂浮。
- [石刻](https://cellinlab.github.io/three-body-atlas/?episode=blue&t=54&focus=stone)位于脚下的岩层中。点「起始」后按空格，看扫描线读出字迹。再到[门](https://cellinlab.github.io/three-body-atlas/?episode=blue&t=64&focus=gate)前，绕到另一侧看发光的生物穿过门框。

## 时间与材质

[蓝星球面](../src/episodes/blue/star.ts)在固定种子的噪声场中采样，分别计算陆海、冰雪、植被与云层。银线由沿天球运动的线段组成，长度随电影时间变化。行星自转、穿梭机轨迹与相对尺寸为摄影构图做了压缩，未进行相对论光线追踪或地质演化求解。

轨道、[紫色森林](../src/episodes/blue/forest.ts)和[地下遥感](../src/episodes/blue/archive.ts)分段显示。自由探索跨段时会自动对准新场景的主体。可以继续点选地标，按 C 恢复导演机位。石刻中心在地表下 25.5 米，岩面与水平面呈 40 度。字迹只转写原著完整的第一行，后三行用断裂笔画表示磨损。着色器用字形遮罩的两侧采样形成刻痕的暗边和反光。岩块的断面、扫描色与光线是本集设计。

星空与穿梭机外壳分别复用[第一集的银河和装甲贴图](art-direction.md)，其余图形和材质由代码生成。石刻调用系统中文字体，不同设备会有字形差异。
