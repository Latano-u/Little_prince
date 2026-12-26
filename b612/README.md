# B612 · 纸艺星球视觉原型

**第一章「在乎」**　在本目录运行 `npm run atlas` 后打开 [B612 离线游戏](dist/B612-Atlas.html)。新进度从南岸木桥出发。WASD 移动或左键点地，右键环绕，R 回正。游玩镜头固定为方案 B 的 83% 距离，身体水平居中。走近幼苗或火山后按住 E 照料。详见 [本章操作、存档与测试](ATLAS.md) 和 [参数配置](atlas/config.js)。下文仍为原版 C01。

直接用支持 WebGL 2 的 Edge 或 Chrome 打开 [dist/B612.html](dist/B612.html)。这个单文件内含 Three.js 和场景代码，可以离线运行。拖动环绕，滚轮或双指捏合缩放。双击或按 Home 恢复 C01 机位。地址加上 `?test` 可单看纸材试片。

[全景实拍](review/C01.png) · [对照图](review/compare.png) · [视觉评估](VISUAL_REVIEW.md) · [初始试值](PAPER_SPEC.md)

## 开发与复现

在本目录使用 Node.js 24 与 npm。已有 node_modules 时可以直接启动。新环境先执行 `npm ci`。

```powershell
npm run dev
```

访问 http://127.0.0.1:5612/ 。另开终端，在同一目录执行以下命令。

```powershell
npm run build
npm run capture
node scripts/capture.mjs C01 --offline
```

构建会重新生成 dist 下的站点和独立 HTML。截图需要本机 Edge，也可把 BROWSER_CHANNEL 设为 chrome。默认截图测试访问开发服务，最后一条仅访问本地文件。两次均写入 review/C01*.png。测试检查页面错误、拖动与缩放后画面是否变化、双击复位后截图能否恢复，并记录仰视和窄屏画面。静态场景使用固定随机种子，镜头不动时停止重绘。

以下测量需要安装 Python、Pillow、NumPy，并保留上级目录中的 Papercraft Skill 和概念图。

```powershell
$env:PYTHONUTF8='1'
$ref=(Get-ChildItem ../概念图/*-1.png).FullName
python ../.agents/skills/papercraft/scripts/measure.py review/C01.png --target $ref --json review/metrics.json --compact
python ../.agents/skills/papercraft/scripts/ab_sheet.py --ref $ref review/C01.png --out review/compare.png --seed 0 --height 600 --crop 0.35,0.35,0.29,0.26 --crop 0.42,0.65,0.32,0.21 --crop-height 380
```

## 模块

| 文件 | 作用 |
|---|---|
| src/scene.js | 初始化、装配、按需重绘、错误提示 |
| src/geometry.js | 挤出卡纸、折棱柱和相邻环带网格 |
| src/planet.js | 球冠高度、四层纸面、开孔拼片及球底 |
| src/materials.js | 共享程序纸纹、法线和漫反射材质 |
| src/lighting.js | 主光、补光、半球反射光和接触软阴影 |
| src/camera.js | 透视取景、OrbitControls、微距后处理、分辨率适配 |
| src/landmarks.js、src/prince.js、src/foliage.js | 火山与玫瑰、纸偶、静态植被和石块 |
| src/sky.js、src/sample.js | 程序绘制的星空幕布与独立纸材小样 |

本次仅制作静态视觉验证。原始图像只参与观察和对照，运行时不加载概念图。vendor 内为项目安装的 Papercraft 0.7.0（xikhar，MIT）所带库的本地副本。针对 Edge 调整了纸纹 Canvas 的读取模式、接触遮蔽采样和 Three.js r187 的阴影着色器分支。保留原 Skill。Three.js 采用 MIT 许可，离线文件包含相关说明。
