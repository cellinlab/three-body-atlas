# 四维碎块 · 从翘曲点到墓地

取材自刘慈欣《三体Ⅲ·死神永生》第二部〈奥尔特星云外的两艘飞船〉。这一集跟随一艘考察艇，把两个难题放到同一段航程里。向第四个方向转身，会看见什么？只知道一个物体的方向，却量不出距离，接近它时又会发生什么？

## 自由探索

- [翘曲点](https://cellinlab.github.io/three-body-atlas/?episode=fourth-dimension&t=8&focus=facet)可以暂停后转动观察，也可以按空格看顶点向内与向外运动。前者改变三维视角，后者改变四维投影。
- [穿环](https://cellinlab.github.io/three-body-atlas/?episode=fourth-dimension&t=24)时镜头跟在艇后。选「环壁」能近看铜色管线、分区和横向结构。
- [点阵](https://cellinlab.github.io/three-body-atlas/?episode=fourth-dimension&t=33&focus=receiver)从八行八列开始。第 38 秒，最后一幅 57 点的图案消失，接收器亮出数字 56。
- 在[魔戒](https://cellinlab.github.io/three-body-atlas/?episode=fourth-dimension&t=53&focus=ring)与尘埃之间回拖时间轴，或者点「完整」「坠落」「尘埃」比较三个时刻。

## 四维与三维之间

[投影模型](../src/episodes/fourth-dimension/polytope.ts)选用正二十四胞体。取 (±1, ±1, 0, 0) 的所有不同排列作为顶点，连接距离为 √2 的顶点，得到 24 个顶点、96 条棱和 96 个三角面。在四维坐标平面内旋转，再按第四坐标做透视投影。可见棱与半透明面帮助分辨层次。这一几何体是表现高维视野的原创设计。

魔戒的中心线半径取 35、环身半径约 10，尺度参考原作的千米级估算。表面的电路由程序绘制，环身另有 22528 个立体模块。艇身、接收器和转折时的视觉构图为本集设计。小艇相对体积被放大，跃迁用表观尺寸突变表达。末段的坠落和尘带以预定曲线和粒子表现，没有建立真实的额外空间维度或能量释放模型。银河与金属板复用[第一集贴图](art-direction.md)。
