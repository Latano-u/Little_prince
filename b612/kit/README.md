# B612 · 纸艺资产库 v1

2026-12-14 · 以项目资产图 01–10 为造型参考。小王子、玫瑰、猴面包树、火山沿用 B612 的纸艺方向，村庄和地形独立于原场景。

## 使用

1. 解压后用新版 Edge 或 Chrome 打开 [B612-assets.html](B612-assets.html)。可离线使用。支持中文名或英文文件名检索、拖动旋转、滚轮缩放、双击复位和五个固定视角。
2. 左上角的「查看村庄拼接示例」展示 5 × 5 地块及 54 个模型实例。单件视图为方便观察会自动适配大小，真实物件间比例请看示例和 [catalog.json](catalog.json)。
3. 将 [models](models/) 中所需 GLB 复制到游戏资源目录，或用预览器「导出 GLB」。每件独立，不依赖其他 GLB、外部图像和在线资源。可在 Blender 用 glTF 2.0 导入，或在 Three.js 用 GLTFLoader 加载。

[全部资产图](proof/catalog.png) · [重点资产五视图](proof/angles.png) · [组合实拍](proof/assembly.png) · [俯视拼接](proof/seams.png)

| 分类预览 | 件数 | 内容 |
|---|---:|---|
| [建筑](proof/建筑.png) | 4 | 红瓦小屋、花廊山舍、圆石塔、金旗瞭望塔 |
| [星球](proof/星球.png) | 7 | 小王子、小羊、玫瑰与花苞、静止／堆积／喷发火山 |
| [村庄](proof/村庄.png) | 16 | 水轮、空车与干草车、井亭、桥、菜圃、路灯、路标、木门、木栅组件、木箱、桶、柴堆 |
| [植被与岩石](proof/植被.png) | 25 | 猴面包树生长与季节变体、冷杉、灌木、草、香蒲、花、石块及组合 |
| [地形](proof/地形.png) | 12 | 11 个网格模块与 1 个独立睡莲池 |

64 件计入独立尺寸、颜色和状态变体。同一资产的不同视角只计一次。参考图的布景、材质色卡和分解零部件用于建模，未逐个输出成文件。

## 导入约定

- 右手坐标系，Y 向上，人物与门面朝 +Z。普通资产最低点在 Y=0。项目单位下小王子高约 2.20，玫瑰 1.54，灌木 1.09，大岩石 0.88。若改比例，请整体统一缩放。
- 资产索引中 id 对应文件名，size 顺序为 X、Y、Z。pivots 为命名节点，triangles 为三角面数。GLB 保留顶点颜色 COLOR_0、程序生成的纸纤维底纹和双面粗糙材质。请保留顶点色乘贴图，单看纹理会呈灰白。灯罩、熔岩和亮窗有自发光，场景需另配灯光与阴影。
- 小王子采用刚性纸偶分件。Head、Arm_L/R、Leg_L/R、ScarfTail 可分别旋转。水轮 Rotor 与车轮 WheelNear / WheelFar 以局部 Z 为轴。井亭 Winch 绕 X，Bucket 可沿 Y 调整。Door 和 GateHinge 绕 Y。建筑为外观件，门后未建室内。无蒙皮骨架、动作片段、碰撞体、LOD 或玩法脚本。
- 带 tile 标志的地块以地表中心为平面定位基准，间距 3。平地顶面 Y=0，底面 −0.45，河道水面 −0.154，直河沿 Z，宽 1.524。直路宽 0.978。弯道默认连接 +X 和 +Z 两侧，绕 Y 每次旋转 90° 可转向。缓坡、斜坡由 +Z 向 −Z 分别升高 0.3、0.6。悬崖的 +Z 为不规则外缘。睡莲池为独立摆件。
- 桥沿 X 横跨直河。示例将桥下沉 0.146。完整摆放数据在 [sample.js](sample.js)，每项为文件名、X、Z、绕 Y 旋转弧度、Y，后两项缺省为 0。方形地块适合平面布局，贴合原星球需要另做曲面投射。把独立摆件放到球面时，可将其局部 Y 对准落点法线。

## Three.js 示例

将模型放在可通过 HTTP 访问的 /models/。引用同一模型多次时，可先加载一次再克隆节点。

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const loader = new GLTFLoader()
const { scene: wheel } = await loader.loadAsync('/models/waterwheel.glb')
wheel.traverse(node => {
  if (node.isMesh) node.castShadow = node.receiveShadow = true
})
scene.add(wheel)
const rotor = wheel.getObjectByName('Rotor')
```

## 复现和检查

项目源文件位于 b612/kit。源码依赖上级工程中的 Three.js、Vite、Playwright Core、src/geometry.js 和 Papercraft 库。发布包可独立使用。重新生成请在原工程 b612 目录安装锁定依赖，再用 Node 24 进入 kit 目录运行下列命令。构建会覆写同名生成文件。

```powershell
node build.js
node check.js
```

craft.js 提供切片和折面，village.js、props.js、story.js、nature.js、terrain.js 分别定义造型。pack.js 将静态零件按命名节点和材质合并，并内嵌纸纹。studio.js 和 studio.html 控制预览。资产仅使用程序网格与程序纸纹，不含原始参考图。

在 Edge 159.0.4402.55 中通过 GLTFLoader 重新解析并渲染 64 件，核对尺寸、面数、节点、贴图和顶点色。核对了红瓦小屋的导出字节，抽检 8 件五视图。总计 286,060 个三角面，最高为花廊山舍 29,596 面，成熟树单件 13,652 面。未实测其他引擎和移动端帧率。多树场景建议实例化或增加远景简化版。斜视仍能看到少量纸片互穿，烟片和叶片在正侧面较薄。

预览器打包了 Three.js r187（MIT），许可随 HTML 内嵌。生成流程使用项目内 Papercraft 0.7.0（xikhar，MIT）的确定性随机函数。
