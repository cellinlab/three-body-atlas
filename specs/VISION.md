# Three-Body Atlas · 三体图集

读者看完一段镜头，就能亲自回到那一刻，改变距离与观察方向。创作者可以把自己选的机位和时间段导出为带声音的 MP4。

## 场景和时间

十集各 72 秒，共用 Three.js、Web Audio 和一条时间轴。电影与自由探索共享场景，切换时保留时间。模型采用不同层次的细节，远景允许采样，天体尺度和运动服从叙事。各集说明列出物理近似与素材来源。

[剧集目录](../src/episodes/catalog.ts)负责按需加载。[场景接口](../src/core/types.ts)按绝对时间绘制，支持点选、地标和声音。新增一集时应在同一时间点对照电影、自由探索和导出画面，确认物体位置一致。

## 验证

- 在水滴的镜面上选船，靠近舷窗，切回电影后时间不变。
- 从人列计算机第 56 秒播放，检查正俯视、落到单个旗手和最后一次进位。
- 在三日连珠切换正面与侧面，确认恒星遮挡随观察方向改变。
- 逐集检查地标、时间轴、音频和片段预览。用横竖两种画幅检查控制栏。

## 运行和发布

用 Node.js 22.13 或更新版本运行 `npm ci`、`npm run dev -- --port 5273`。本机导出另需 Chrome 和带 libx264 的 FFmpeg，步骤见[运行指南](../docs/guide.md)。视频写入被忽略的 `exports/`。

提交前运行 `python3 scripts/check_template.py --project`、`npm test`、`npm run build`，有 Chrome 时再运行 `npm run test:browser`。GitHub Pages 的来源选 GitHub Actions。[部署工作流](../.github/workflows/pages.yml)在 `main` 上测试，按仓库名设置 Vite 基础路径，发布 `dist/`。线上提供浏览和预览，本地服务负责离线编码。上线后逐集核查深链和静态资源。若出现回归，回退引入问题的提交并重新部署。
