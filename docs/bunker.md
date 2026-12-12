# 掩体世界 · 从道路到木星阴影

取材自刘慈欣《三体Ⅲ·死神永生》第四部〈掩体纪元 11 年，掩体世界〉。镜头从亚洲一号的傍晚开始，先顺着车流抬头看见倒悬的城市，再向中轴飞行，最后飞出城外，观察木星背面的整个群落。

## 自由探索

- [街道](https://cellinlab.github.io/three-body-atlas/?episode=bunker&t=4&focus=street)旁可以点选楼宇，按空格跟随楼顶绕轴旋转。点「夜晚」观察亮灯后的楼群。
- [轴心](https://cellinlab.github.io/three-body-atlas/?episode=bunker&t=30&focus=axis)的三个人造太阳相隔十千米。用滚轮改变距离，向外拉可以穿过城壳。按 R 返回。
- 从[木卫二接近时](https://cellinlab.github.io/three-body-atlas/?episode=bunker&t=46)按空格观看冰面掠过。换到[城群](https://cellinlab.github.io/three-body-atlas/?episode=bunker&t=66&focus=cluster)可单独点选任意一座城市，或直达球形的[北美一号](https://cellinlab.github.io/three-body-atlas/?episode=bunker&t=57&focus=station:1)。

## 几何与时间

亚洲一号的居住面沿直径 8 千米、长 45 千米的圆筒内壁排布。三个人造太阳、道路、车辆与楼宇位于同一个三维场景。地面随城壳一起自转，按半径 4000 米、向心加速度 9.81 米每二次方秒，角速度取 √(9.81 / 4000) 弧度每秒，每圈约 127 秒。街道镜头随地面同步转动。轴线附近相同角速度对应的向心加速度更小。

木星背面二十六座城市按四列布置。亚洲一号建有内部街区，其他城市仅建外壳。昼夜转换、天体半径、相对间距和掠过时长为取景做了调整。木卫二按短时直线轨迹掠过，没有模拟轨道维持、潮汐应力或空气扰动。转到城外时隐藏内部街区以减少绘制负担，穿过城壳时有切换。

## 影像来源

[木卫二表面图](../public/textures/bunker/europa.jpg)取自 [NASA Science · Jupiter – Europa](https://science.nasa.gov/3d-resources/jupiter-europa/)，署名 USGS, JPL, & Caltech。[原始 JPEG](https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/image/jupiter---europa/Jupiter%20-%20Europa.jpg)为 1440 × 720，SHA-256 为 `50d01ca5c01352d1c507bb17fefd1c46ba11260305656250062c6cdac89c8ebf`。着色器多次采样同一张底图并添加冷色光照，近景的细节经过艺术加工。木星、银河与金属板复用[第一集贴图](art-direction.md)。
