<!-- bip:project:start -->
# 三体图集 · Three-Body Atlas

[**在线打开图集**](https://cellinlab.github.io/three-body-atlas/) · [English](README.md) · [本地运行与导出](docs/guide.md)

《三体》里的十个场景，每集 72 秒。你可以跟着摄影机看完整段，也可以在任何一帧停下，接过镜头，飞到刚才一闪而过的地方。

[![木星上空，舰队映在水滴的镜面上](docs/gallery/droplet.jpg)](https://cellinlab.github.io/three-body-atlas/?episode=droplet&t=8)

**[01 · 水滴](docs/art-direction.md)**　从[第 15.36 秒的倒影](https://cellinlab.github.io/three-body-atlas/?episode=droplet&t=15.36)开始，拖动一下进入自由探索，点镜面里的一艘船。镜头会带你飞到它旁边。也可以直接去 [0026 号舰](https://cellinlab.github.io/three-body-atlas/?ship=26)，拉近看舰桥和舷窗。

## 另外九个世界

点剧照就能进入画面里的那一刻，点片名可看场景说明。推荐先打开[《人列计算机》第 56 秒](https://cellinlab.github.io/three-body-atlas/?episode=human-computer&t=56)，按空格播放。俯视时像一整块芯片，再过几秒，就能看见其中一个人换了手里的旗。

<table>
  <tr>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=human-computer&amp;t=1.75"><img src="docs/gallery/human-computer.jpg" alt="晨光中，红旗后方是整片旗阵" width="100%"></a><br><a href="docs/human-computer.md">02 · 人列计算机</a></td>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=syzygy&amp;t=70.5"><img src="docs/gallery/syzygy.jpg" alt="三颗不同颜色的太阳刚刚错开" width="100%"></a><br><a href="docs/syzygy.md">03 · 三日连珠</a></td>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=universe-647&amp;t=1.5"><img src="docs/gallery/universe-647.jpg" alt="一座白屋藏在麦田里" width="100%"></a><br><a href="docs/universe-647.md">04 · 647 号小宇宙</a></td>
  </tr>
  <tr>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=fourth-dimension&amp;t=10.5"><img src="docs/gallery/fourth-dimension.jpg" alt="旋转中的正二十四胞体投影" width="100%"></a><br><a href="docs/fourth-dimension.md">05 · 四维碎块</a></td>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=flatland&amp;t=65.5"><img src="docs/gallery/flatland.jpg" alt="摊成平面的太阳和行星" width="100%"></a><br><a href="docs/flatland.md">06 · 太阳系二维化</a></td>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=sophon&amp;t=45"><img src="docs/gallery/sophon.jpg" alt="蚀刻船在发光的电路上方航行" width="100%"></a><br><a href="docs/sophon.md">07 · 智子展开</a></td>
  </tr>
  <tr>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=bunker&amp;t=37.5"><img src="docs/gallery/bunker.jpg" alt="木星背面的太空城" width="100%"></a><br><a href="docs/bunker.md">08 · 掩体世界</a></td>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=canal&amp;t=9.25"><img src="docs/gallery/canal.jpg" alt="巨轮驶过两岸丛林" width="100%"></a><br><a href="docs/canal.md">09 · 古筝行动</a></td>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=blue&amp;t=63.25"><img src="docs/gallery/blue.jpg" alt="紫色森林里的光门" width="100%"></a><br><a href="docs/blue.md">10 · 一千八百九十万年</a></td>
  </tr>
</table>

## 自由探索和电影模式

用支持 WebGL 2 的浏览器打开。按 **空格** 播放，**M** 开声音，**F** 切换全屏。

| 想做什么 | 怎么操作 |
| --- | --- |
| 看清局部 | 拖动旋转，滚轮或双指捏合缩放，右键拖动平移 |
| 自由飞行 | **WASD** 移动，**Q / E** 升降，按住 **Shift** 加速 |
| 回到电影 | **C** 在同一时刻切换两种模式，**R** 恢复当前目标的机位 |
| 留住镜头 | 拖时间轴选时刻，按 **H** 隐藏界面，右下角书签可把机位保存在当前浏览器 |

## 在本机导出视频

[网页版](https://cellinlab.github.io/three-body-atlas/)可以看片、自由探索和预览片段。导出 MP4 需要在电脑上安装 Node.js 22.13 或更高版本、Google Chrome 和带 libx264 的 FFmpeg。

```sh
git clone https://github.com/cellinlab/three-body-atlas.git
cd three-body-atlas
npm ci
npm run dev -- --port 5273
```

打开[本机页面](http://127.0.0.1:5273/)，点右上角「导出」，选整集、章节或自定片段。也可以在终端用下面这条命令，单独导出从正俯视一路推到旗手面前的十秒。

```sh
npm run render -- human-computer --start 56 --end 66 --fps 60
```

成片保存在 `exports/`。十集的导出命令、分辨率和自选运镜见[本地指南](docs/guide.md#导出成片)。

## 开发与贡献

运行 `npm test` 和 `npm run build`。装好 Chrome 后可用 `npm run test:browser` 检查机位切换、点选和跨集浏览。推送到 `main` 后，[GitHub Pages 工作流](.github/workflows/pages.yml)会在仓库子路径下构建并部署静态播放器。

扩展新场景可以从[剧集目录](src/episodes/catalog.ts)和[场景接口](src/core/types.ts)开始。每一帧都按时间求值，让拖动进度条和离线导出能回到同一个画面。[反馈问题](https://github.com/cellinlab/three-body-atlas/issues)时请附上剧集、时间点和浏览器。

## 原作与素材

本项目是受刘慈欣《三体》三部曲启发的非官方独立演绎。距离、尺度和时间为镜头表现做了压缩。各集说明记录了取材、建模和贴图来源。声音素材和署名见[人列计算机](docs/human-computer-audio.md)、[三日连珠](docs/syzygy-audio.md)和[第四至十集](docs/atlas-audio.md)。
<!-- bip:project:end -->

## 给 GitHub 读者的礼物

欢迎来[造物矩阵](https://zaowujuzhen.com/about)看看大家正在做的作品，分享你自己的创作过程。用兑换码 **GITHUB** 可以[领取一个月的造物矩阵会员](https://zaowujuzhen.com/prime?plan=monthly&discount=GITHUB)，每个账号一次。

<!-- bip:creator:start -->
## 关于作者

你好，我是 **Cell 细胞**。我写代码，也写文章，把好奇心做成作品，探索更自主的工作与生活。

- [个人站 · cellinlab.com](https://cellinlab.com/)：作品、文章与联系入口。
- [造物矩阵](https://zaowujuzhen.com/about)：连接正在创造的人、作品与实践；公开创作记录、会员内容与交流是其中的一部分。
- [X · @cellinlab](https://x.com/cellinlab)：公开探索和开发进展。

扫码加我微信，备注 **GitHub** 就行。点击图片可查看原图。

<table>
  <tr>
    <td align="center" width="33%"><a href="public/wetouch/wechat.webp"><img src="public/wetouch/wechat.webp" alt="Cell 细胞个人微信二维码" width="180"></a><br>个人微信</td>
    <td align="center" width="33%"><a href="public/wetouch/wechat-channels.webp"><img src="public/wetouch/wechat-channels.webp" alt="Cell 细胞视频号二维码" width="180"></a><br>视频号</td>
    <td align="center" width="33%"><a href="public/wetouch/wechat-official.webp"><img src="public/wetouch/wechat-official.webp" alt="Cell 细胞呀微信公众号二维码" width="180"></a><br>公众号 · Cell 细胞呀</td>
  </tr>
</table>

## 赞助

如果这些项目对你有帮助，也欢迎支持我的持续探索。

<table>
  <tr>
    <td align="center" width="50%"><img src="public/sponsor/zfb.webp" alt="支付宝赞助二维码" width="180"><br>支付宝</td>
    <td align="center" width="50%"><img src="public/sponsor/wx.webp" alt="微信赞赏二维码" width="180"><br>微信赞赏</td>
  </tr>
</table>
<!-- bip:creator:end -->

## 许可

项目代码采用 [MIT 许可](LICENSE)。原著、引文和第三方素材仍适用各自的权利和许可。
