# svg3dx 官方名词表（草案 0.2）

> Official vocabulary · draft 0.2  
> 中文规范：[svg3dx-spec-draft-0.2.md](./svg3dx-spec-draft-0.2.md) · English：[svg3dx-spec-draft-0.2.en.md](./svg3dx-spec-draft-0.2.en.md)

本表给出**文件中保存的标识符**与**官方显示名**。编辑器、文档、教材在中文环境下应使用「中文名」列；英文环境使用「English」列。XML / 属性值 / 材质关键词**始终写英文标识符**。

## 1. 图元与类型 · Elements / types

| 标识符 | 中文名 | English |
|---|---|---|
| `line` | 直线 | Line |
| `arc` | 圆弧 | Arc |
| `path` | 路径 | Path |
| `box` | 长方体 | Box |
| `cylinder` | 圆柱 | Cylinder |
| `sphere` | 球体 | Sphere |
| `cone` | 圆锥 | Cone |
| `torus` | 圆环 | Torus |
| `wedge` | 楔体 | Wedge |
| `prism` | 棱柱 | Prism |
| `sector-cylinder` | 扇形柱 | Sector Cylinder |
| `pyramid` | 棱锥 | Pyramid |
| `extrude` | 拉伸体 | Extrude |
| `revolve` | 旋转体 | Revolve |
| `loft` | 放样体 | Loft |
| `sweep` | 扫掠体 | Sweep |
| `pipe` | 圆管 | Pipe |
| `gltf` | glTF 引用 | glTF |
| `svg3dx` | 嵌套配方 | Nested svg3dx |
| `section` | 截面 | Section |
| `bool-union` | 并集 | Union |
| `bool-subtract` | 差集 | Subtract |
| `bool-intersect` | 交集 | Intersect |
| `if` | 如果 | If |
| `if-not` | 如果非 | If not |
| `loop-points` | 点列循环 | Loop points |
| `loop-range` | 范围循环 | Loop range |
| `use` | 引用 | Use |
| `model` | 模型 | Model |
| `material` | 材质 | Material |
| `materials` | 材质集 | Materials |
| `texture` | 贴图 | Texture |
| `textures` | 贴图集 | Textures |
| `animate` | 动画 | Animate |
| `animateTransform` | 变换动画 | Animate transform |
| `group` | 组 | Group |
| `metadata` | 元数据 | Metadata |

> `metadata` 为 **SVG 标准元素**（非 `s3dx:`）。作者用它承载外挂命名空间中的厂商/领域属性表；关联与实现义务见规范第 9 节。各厂商属性表内的字段名由对应命名空间 URI 的规范给出。

## 2. 属性 · Attributes

| 标识符 | 中文名 | English |
|---|---|---|
| `id` | 标识 | id |
| `class` | 分类 | class |
| `type` | 类型 | type |
| `form` | 形式 | form |
| `href` | 引用 | href |
| `params` | 参数表 | params |
| `mode` | 模式 | mode |
| `test` | 条件 | test |
| `active` | 激活 | active |
| `fill` | 填充 | fill |
| `attributeName` | 参数 | attributeName |
| `dur` | 时长 | dur |
| `repeat` | 重复 | repeat |
| `begin` | 开始时间 | begin |
| `calcMode` | 计算模式 | calcMode |
| `material` | 材质 | material |
| `opacity` | 不透明度 | opacity |
| `color` | 颜色 | color |
| `metalness` | 金属度 | metalness |
| `roughness` | 粗糙度 | roughness |
| `emissive` | 自发光 | emissive |
| `emissiveIntensity` | 自发光强度 | emissiveIntensity |
| `ior` | 折射率 | ior |
| `transmission` | 透射 | transmission |
| `thickness` | 厚度 | thickness |
| `clearcoat` | 清漆 | clearcoat |
| `clearcoatRoughness` | 清漆粗糙度 | clearcoatRoughness |
| `occlusion` | 遮蔽 | occlusion |
| `normalScale` | 法线强度 | normalScale |
| `colorMap` | 颜色贴图 | colorMap |
| `metalnessMap` | 金属度贴图 | metalnessMap |
| `roughnessMap` | 粗糙度贴图 | roughnessMap |
| `emissiveMap` | 自发光贴图 | emissiveMap |
| `normalMap` | 法线贴图 | normalMap |
| `occlusionMap` | 遮蔽贴图 | occlusionMap |
| `ormMap` | ORM贴图 | ormMap |
| `fn` | 函数 | fn |
| `resolution` | 分辨率 | resolution |
| `wrap` | 环绕 | wrap |
| `offset` | 偏移 | offset |
| `rotation` | 旋转 | rotation |
| `colorSpace` | 颜色空间 | colorSpace |
| `scale` | 缩放 | scale |
| `octaves` | 倍频 | octaves |
| `persistence` | 持续度 | persistence |
| `lacunarity` | 间隙度 | lacunarity |
| `seed` | 种子 | seed |
| `contrast` | 对比度 | contrast |
| `colorA` | 颜色A | colorA |
| `colorB` | 颜色B | colorB |
| `axis` | 轴向 | axis |
| `duty` | 占空比 | duty |
| `ease` | 缓动 | ease |
| `source` | 高度源 | source |
| `strength` | 强度 | strength |
| `s3dx:transform` | 变换 | transform |
| `xdir` | X 轴方向 | xdir |
| `ydir` | Y 轴方向 | ydir |
| `zdir` | Z 轴方向 | zdir |
| `translation` | 平移 | translation |
| `length` | 长度 | length |
| `width` | 宽度 | width |
| `height` | 高度 | height |
| `diameter` | 直径 | diameter |
| `radius` | 半径 | radius |
| `sides` | 棱数 | sides |
| `bottomDiameter` | 底面直径 | bottomDiameter |
| `topDiameter` | 顶面直径 | topDiameter |
| `diameter1` | 主直径 | diameter1 |
| `diameter2` | 圆管直径 | diameter2 |
| `angle` | 角度 | angle |
| `topLength` | 顶边长度 | topLength |
| `topWidth` | 顶边宽度 | topWidth |
| `points` | 点列 | points |
| `center` | 圆心 | center |
| `from` | 起点 | from |
| `to` | 终点 | to |
| `major` | 优弧 | major |
| `mid` | 弧上点 | mid |
| `startAngle` | 起始角 | startAngle |
| `role` | 角色 | role |
| `dir` | 方向 | dir |
| `solid` | 实体 | solid |
| `blend` | 混合 | blend |
| `refDir` | 参考方向 | refDir |
| `outerCorner` | 外角 | outerCorner |
| `innerCorner` | 内角 | innerCorner |
| `outerCornerRadius` | 外角半径 | outerCornerRadius |
| `innerCornerRadius` | 内角半径 | innerCornerRadius |
| `miterLimit` | 斜接极限 | miterLimit |
| `path` | 路径 | path |
| `innerRadius` | 内半径 | innerRadius |
| `start` | 起点值 | start |
| `end` | 终点值 | end |
| `step` | 步长 | step |

> **`fill` 同名异义**：在图元 / 着色上下文为填充色；在 `<s3dx:animate>` / `<s3dx:animateTransform>` 上取值 `freeze` / `remove`（动画结束后是否保持末值），见规范第 10 节。  
> **`from` / `to`**：在曲线图元上为几何起终点（显示名：起点 / 终点）；在动画元素上为插值起止值（显示名：起始值 / 终止值）。  
> **时间轴**：动画用 `begin`（开始时间）+ `dur`（单次时长），不是 `start` / `end`；`loop-range` 的 `start` / `end` 是数值区间，与动画时钟无关。  
> **`type`**：在动画变换上取 `translate` / `rotate` / `scale`。

## 2.1 `role` 枚举值 · Role enum values（§4.1）

| 标识符 | 中文名 | English |
|---|---|---|
| `locator` | 位姿插座 | Locator |

> 核心仅保留 `locator`；其它 `role` 由厂商 `nsdef` 定义。

## 2.2 `form` 枚举值 · Form enum values（§3.2）

不同图元可用子集不同；相同语义共用同一标识符。

| 标识符 | 中文名 | English | 用于 |
|---|---|---|---|
| `angles` | 角参数 | Angles | `arc` |
| `length` | 定长 | Fixed length | `line`（`form`；与属性 `length` 同名异位） |
| `ends` | 起终点 | Endpoints | `arc` / `line` |
| `three` | 三点 | Three-point | `arc` |
| `polyline` | 折线 | Polyline | `path` |
| `segments` | 曲线段 | Segments | `path` |
| `inline` | 内联 | Inline | `pipe` 的 `form`（父上 `path=` 点列） |
| `child` | 子路径 | Child path | `pipe` 的 `form`（子 `<s3dx:path>`） |

## 2.3 转角枚举值 · Corner enum values（§3.2 `outerCorner` / `innerCorner`）

对齐 SVG/CSS `stroke-linejoin` 的三种主流转角。

| 标识符 | 中文名 | English |
|---|---|---|
| `round` | 圆角 | Round |
| `bevel` | 斜切 | Bevel |
| `miter` | 斜接 | Miter |

## 2.4 贴图函数 · Texture `fn` values（§8.6）

| 标识符 | 中文名 | English |
|---|---|---|
| `noise` | 噪声 | Noise |
| `checker` | 棋盘 | Checker |
| `stripes` | 条纹 | Stripes |
| `gradient` | 渐变 | Gradient |
| `dots` | 圆点 | Dots |
| `normal-from-height` | 高度转法线 | Normal from height |
| `constant` | 常量 | Constant |
| `image` | 外部图像 | Image |

## 2.5 贴图环绕 / 颜色空间 · Texture wrap / colorSpace

| 标识符 | 中文名 | English |
|---|---|---|
| `repeat` | 重复 | Repeat |
| `clamp` | 钳制 | Clamp |
| `mirror` | 镜像 | Mirror |
| `srgb` | sRGB | sRGB |
| `linear` | 线性 | Linear |

## 3. 预制材质 · Built-in materials（§8.5）

| 关键词（保存值） | 中文名 | English |
|---|---|---|
| `default` | 默认 | Default |
| `steel` | 钢 | Steel |
| `stainless` | 不锈钢 | Stainless |
| `aluminum` | 铝 | Aluminum |
| `copper` | 铜 | Copper |
| `brass` | 黄铜 | Brass |
| `plastic` | 塑料 | Plastic |
| `rubber` | 橡胶 | Rubber |
| `concrete` | 混凝土 | Concrete |
| `glass` | 玻璃 | Glass |
| `wood` | 木材 | Wood |
