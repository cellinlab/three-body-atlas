# 647 号小宇宙 · 五公斤的世界

取材自刘慈欣《三体Ⅲ·死神永生》第六部〈时间之外，我们的宇宙〉。前半段从一株麦子出发，看到同一片田园在远方重复。后半段的世界只剩下几团水、一片草和一颗还亮着的小太阳。

## 镜头与玩法

- [溪边白屋](https://cellinlab.github.io/three-body-atlas/?episode=universe-647&t=12&focus=house)旁有蓝色窗帘、花箱和三台收起四肢的农用机器人。选「尾声」看月光，再按 C 接回导演镜头。
- [归还空气](https://cellinlab.github.io/three-body-atlas/?episode=universe-647&t=41&focus=door)时，转到侧面，观察漩涡和漂浮的液球如何汇入门中。
- [生态球](https://cellinlab.github.io/three-body-atlas/?episode=universe-647&t=55&focus=sphere)可以放大到透明壳内。点[小鱼](https://cellinlab.github.io/three-body-atlas/?episode=universe-647&t=59&focus=fish)并按空格，跟它从一团水游往另一团水。第 65 秒后点[露珠](https://cellinlab.github.io/three-body-atlas/?episode=universe-647&t=65&focus=dew)，看高光沿着曲面移动。

## 空间与尺度

[田园](../src/episodes/universe-647/farm.ts)用一千米的周期排布地面，周围八十处白屋和树丛是同一地标的远景简模。麦秆按位置和高度受风，房屋、窗框和树木有独立几何。镜头通过有限重复表现空间首尾相接，手动飞行不会在边缘传送。

第 34 秒跳到土壤归还之后。门前的气流用带相位差的螺旋粒子表现，省略搬运过程。第 48 秒换到[生态球的微距模型](../src/episodes/universe-647/eden.ts)，使用独立尺度。鱼体方向由游动轨迹的切线决定。露珠高光随微型太阳与观察者的相对方向改变。水滴边缘和反射为着色近似，未求解气液界面或完整折射光路。自由探索跨越场景时会自动对准新场景的主体，仍然可以拖动和缩放，按 C 接回电影。

本集的空间、纹理和光效均由代码生成。鱼和叶片可以从任意角度观察。
