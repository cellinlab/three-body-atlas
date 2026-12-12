<!-- bip:project:start -->
# Three-Body Atlas · 三体图集

[**Open the atlas**](https://cellinlab.github.io/three-body-atlas/) · [简体中文](README.zh-CN.md) · [Local export guide 中文](docs/guide.md#导出成片)

Ten interactive worlds inspired by Liu Cixin’s *Remembrance of Earth’s Past*. Each opens on a 72-second film. Pause anywhere, take over the camera and explore the same scene in 3D.

[![Jupiter and a fleet reflected in the Droplet](docs/gallery/droplet.jpg)](https://cellinlab.github.io/three-body-atlas/?episode=droplet&t=8)

**[01 · Droplet](docs/art-direction.md)** — [Jump to the reflection](https://cellinlab.github.io/three-body-atlas/?episode=droplet&t=15.36), drag to enter free flight, then click a reflected ship. Follow it all the way to the bridge, or [start at ship 0026](https://cellinlab.github.io/three-body-atlas/?ship=26).

## Nine more worlds

Click a frame to open that exact moment. The titles lead to scene notes in Chinese. For a first watch, try [the overhead shot at 00:56](https://cellinlab.github.io/three-body-atlas/?episode=human-computer&t=56) and press **Space**. A pattern that looks like a processor resolves into people raising flags.

<table>
  <tr>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=human-computer&amp;t=1.75"><img src="docs/gallery/human-computer.jpg" alt="Ranks of flag bearers at sunrise" width="100%"></a><br><a href="docs/human-computer.md">02 · Human Computer</a></td>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=syzygy&amp;t=70.5"><img src="docs/gallery/syzygy.jpg" alt="Three suns emerging from alignment" width="100%"></a><br><a href="docs/syzygy.md">03 · Syzygy</a></td>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=universe-647&amp;t=1.5"><img src="docs/gallery/universe-647.jpg" alt="A white cottage surrounded by wheat" width="100%"></a><br><a href="docs/universe-647.md">04 · Universe 647</a></td>
  </tr>
  <tr>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=fourth-dimension&amp;t=10.5"><img src="docs/gallery/fourth-dimension.jpg" alt="A rotating 24-cell projected into three dimensions" width="100%"></a><br><a href="docs/fourth-dimension.md">05 · The Ring</a></td>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=flatland&amp;t=65.5"><img src="docs/gallery/flatland.jpg" alt="The Sun and planets spread across a plane" width="100%"></a><br><a href="docs/flatland.md">06 · Flatland</a></td>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=sophon&amp;t=45"><img src="docs/gallery/sophon.jpg" alt="An etching vessel crossing a luminous circuit" width="100%"></a><br><a href="docs/sophon.md">07 · Sophon</a></td>
  </tr>
  <tr>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=bunker&amp;t=37.5"><img src="docs/gallery/bunker.jpg" alt="A cylindrical city behind Jupiter" width="100%"></a><br><a href="docs/bunker.md">08 · Bunker World</a></td>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=canal&amp;t=9.25"><img src="docs/gallery/canal.jpg" alt="A ship between the forested banks of the canal" width="100%"></a><br><a href="docs/canal.md">09 · Guzheng</a></td>
    <td align="center" width="33%"><a href="https://cellinlab.github.io/three-body-atlas/?episode=blue&amp;t=63.25"><img src="docs/gallery/blue.jpg" alt="A bright doorway in a purple forest" width="100%"></a><br><a href="docs/blue.md">10 · Blue Planet</a></td>
  </tr>
</table>

## At the controls

The interface is in Chinese. Use a WebGL 2 browser. Press **Space** to play, **M** for sound and **F** for full screen.

| Action | Controls |
| --- | --- |
| Take the camera | Drag to orbit, scroll or pinch to zoom, right-drag to pan |
| Fly | **WASD** to move, **Q / E** for height, **Shift** for speed |
| Return to the film | **C** switches modes at the same instant. **R** resets the view of the selected object |
| Find a shot | Scrub the timeline, hide the interface with **H** or save a view in this browser |

## Run locally and export

Use Node.js 22.13 or newer. The [online atlas](https://cellinlab.github.io/three-body-atlas/) supports playback, exploration and clip previews. Encoding an MP4 runs locally with Google Chrome and FFmpeg with libx264.

```sh
git clone https://github.com/cellinlab/three-body-atlas.git
cd three-body-atlas
npm ci
npm run dev -- --port 5273
```

Open [localhost](http://127.0.0.1:5273/) and choose **导出** for a full film, chapter or custom shot. Or render the ten-second dive into the human computer from the terminal.

```sh
npm run render -- human-computer --start 56 --end 66 --fps 60
```

Output goes to `exports/`. The [guide](docs/guide.md) covers custom camera moves, resolutions and all ten episode IDs.

## Build and contribute

Run `npm test` and `npm run build`. With Chrome installed, `npm run test:browser` checks camera controls, picking and episode changes. The [Pages workflow](.github/workflows/pages.yml) builds the static player under the repository path on pushes to `main`.

Start with the [episode catalog](src/episodes/catalog.ts) and the [scene interface](src/core/types.ts). A scene evaluates its state at a given time so that scrubbing and offline rendering agree. For camera issues, include the episode, timestamp and browser in your [report](https://github.com/cellinlab/three-body-atlas/issues).

## Credits

An independent, unofficial interpretation of Liu Cixin’s novels. The models compress time and distance for the camera. Scene notes document visual references, generated textures and astronomical imagery. Audio sources and credits cover [Human Computer](docs/human-computer-audio.md), [Syzygy](docs/syzygy-audio.md) and [episodes 04–10](docs/atlas-audio.md).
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

## License

[MIT](LICENSE) for the project code. The novels, quoted text and third-party media remain subject to their respective rights and licenses.
