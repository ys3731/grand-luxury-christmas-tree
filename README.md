# 豪华互动圣诞树 · The Gilded Evergreen

Grand Luxury Interactive Christmas Tree 是一个可以用手势拆散、旋转、再聚合的 3D 圣诞场景。祖母绿针叶、金色串灯和拍立得挂饰均在浏览器本地渲染。

## 体验

- 打开页面后直接拖动树，或点击「释放星光」「聚合成树」。空格键切换形态，左右方向键改变视角。
- 点击「开启手势控制」，允许前置摄像头，保持一只手完整入镜。张掌散开，握拳聚合，平移手掌改变观察角度。
- 点击「树上的相册」浏览 12 张节日照片，也可选择自己的图片。本次浏览最多添加 12 张。相片和摄像头视频都在本机处理，关闭页面后清除本次选片。
- 渲染需要 WebGL 2。摄像头需要 HTTPS 或 localhost。关闭手势或把网页切到后台都会释放摄像头。

## 开发与构建

使用 Node.js 24 和 pnpm 11.25.0。在本目录运行：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

`pnpm build` 先检查 TypeScript，再生成 `docs/`。运行 `pnpm preview` 可在本机预览正式构建。

## GitHub Pages

仓库包含已经构建好的 `docs/`。在仓库 **Settings → Pages** 选择 **Deploy from a branch → main → /docs**。更新设计后运行 `pnpm build`，将源码和 `docs/` 一起提交即可更新网页。

## 实现

- React 19、TypeScript、React Three Fiber、Drei、Three.js、Postprocessing 和 Tailwind CSS。
- 针叶使用 `THREE.Points` 与自定义 ShaderMaterial。树形和球形散布坐标在初始化时生成，每帧根据状态插值。礼物、彩球、灯珠和照片使用实例化绘制并分配不同的移动响应。
- 相机初始位置为 `[0, 4, 20]`。本地 Lobby HDRI 提供材质反射。Bloom 亮度阈值设为 0.8，强度为 1.2。
- MediaPipe Hand Landmarker、WASM、字体、照片和环境贴图都随站点发布。首次开启手势时才加载识别模型。

照片、环境贴图、字体与手势模型的来源见 [素材说明](./CREDITS.md)。
