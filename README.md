<div align="center">

# Engine Lab · 发动机实验室

**一台可以旋转、拆解、调速的交互式 3D 发动机。**

**简体中文** · [English](README.en.md)

![MIT License](https://img.shields.io/badge/License-MIT-2ea44f)
![WebGL](https://img.shields.io/badge/WebGL-2.0-orange)
![Platform](https://img.shields.io/badge/Platform-PC%20%7C%20Mobile-blue)

免安装 · 无需构建 · 支持触摸与键鼠 · 离线运行

</div>

在浏览器里拆开一台 1.5T 直列四缸发动机，观察活塞、连杆、曲轴和气门如何配合。支持电脑和手机，无需安装依赖或构建项目。模型、材质、图表与声音均在本地生成。

## 在线体验 / Live Demo

### [▶ 国内直连版 / Mainland China mirror](https://gicp.fun/s/p9sl8n/)

[GitHub Pages 国际访问版 / Global demo](https://w2576179344.github.io/engine-lab/)

打开网址即可使用，也可下载源码后直接打开 `index.html`，无需安装。

## 实际运行截图 / Screenshots

<p align="center"><img src="docs/cutaway.jpg" alt="剖视模式：观察活塞、曲轴和涡轮" width="100%"></p>

<p align="center">四缸发动机剖视 · Cutaway</p>

<table>
<tr>
<td width="50%"><img src="docs/exploded.jpg" alt="拆解模式"><br><strong>拆解结构 · Exploded view</strong></td>
<td width="50%"><img src="docs/instruments.jpg" alt="运行仪表"><br><strong>运行仪表 · Live instruments</strong></td>
</tr>
</table>

以上为 GitHub Pages 实际运行画面。

## 亮点

- **真实机械结构**：1.5T DOHC 16 气门直列四缸，18 组零件，支持整机、剖视、拆解及单独观察。
- **可控的机械动画**：调节转速与节气门、慢放及逐帧观察四冲程；查看模拟扭矩、功率、增压与缸压。
- **交互式三维视角**：自由旋转、平移、缩放；手机双指操作，电脑独立数据面板。
- **本地运行**：几何、材质、图表与模拟音效由浏览器生成，不依赖外部 CDN。

## 快速体验

完整解压后，用现代浏览器打开 `index.html`。请保留同目录的样式和脚本文件。

1. 保持「剖视」，从「怠速」切到「加速」，观察活塞运动和仪表读数的变化。
2. 暂停后点选一个气缸，再拖动彩色的 720° 循环条，逐段查看做功、排气、进气和压缩。
3. 打开「零件库」，选择「活塞组」或「曲轴」。点击「单独查看」可以隔离该组零件，点「恢复总成」回到装配状态。
4. 打开「运行数据」查看仪表、特性曲线、缸压和规格。宽屏下可以边看数据边调转速、节气门。

> 转速与节气门可独立调节，便于比较不同工况。转速、缸压、扭矩、功率和温度均为教学模拟值。增压表显示相对大气压的压力，缸压采用绝对压力。请勿将数据用于实车调校或故障诊断。

## 操作

| 操作 | 电脑 | 手机 |
| --- | --- | --- |
| 旋转与缩放 | 左键拖动、滚轮缩放 | 单指拖动、双指捏合 |
| 平移 | 右键或中键拖动，或按住 Shift 再左键拖动 | 双指同向拖动 |
| 复位 | 双击模型或按 R | 双击模型 |
| 调速 | 底部滑块，或按 ↑ / ↓ 每次调整 50 rpm | 在「调速」页拖动滑块 |
| 查看冲程 | 点选气缸，拖动彩色循环条 | 切到「循环」后点气缸 |
| 清屏 | 按 F，再单击画面调出精简控制条 | 点右上角清屏图标，再轻点画面调速 |

**键盘快捷键**　在模型区域使用空格播放或暂停，← / → 每次移动曲轴 15°，1 / 2 / 3 切换整机、剖视和拆解，+ / − 缩放。Esc 关闭菜单、退出清屏或取消选择。滑块获得焦点时，方向键直接调节滑块。键盘通过 Tab 选中按钮时，可用空格激活按钮。

**显示与声音**　点齿轮可在自动、低、中、高、极高之间切换。极高画质会提高分辨率与细节，建议先用自动。支持 WebGL 2 时优先使用硬件渲染，无法启用时会尝试软件绘制。音效默认关闭，点击扬声器开启。慢放倍率只影响动画，音效跟随模拟转速。暂停或切到后台时会静音。

## 本地开发

如浏览器限制本地文件的音频或脚本访问，可在包含 `index.html` 的目录中使用 Python 3 启动本地服务。

```bash
python -m http.server 8080 --bind 127.0.0.1
```

打开 [本地预览](http://127.0.0.1:8080/)。部分系统需将命令中的 `python` 换成 `python3` 或 `py`。在终端按 Ctrl+C 停止服务。

| 文件 | 内容 |
| --- | --- |
| `index.html` | 页面入口、结构、内嵌图标 |
| `studio.css` | 桌面分栏、宽屏、移动端、清屏模式 |
| `studio.js` | 输入控制、动画循环、燃烧效果、仪表与视角 |
| `model.js` | 18 组零件的几何结构、装配位置与运动关系 |
| `render.js` | 相机、材质、光影、零件拾取及软件渲染 |
| `kit.js` | 随项目提供的压缩脚本，含 three.js 相关代码、工况模拟、图表与合成音效 |
| `THIRD_PARTY_NOTICES.txt` | 随附第三方组件的来源和许可全文 |
| `README.md` | 操作、开发与部署说明 |

想修改零件的名称或说明，可从 `model.js` 中的 `info` 开始。调整桌面布局可查看 `studio.css` 末尾的媒体查询，修改交互可查看 `studio.js` 中的 `syncPanelLayout`、`tune` 和键盘事件处理。无需从外部 CDN 加载资源。

## 发布到 GitHub Pages

1. 将源码文件提交到仓库根目录。打开仓库首页应能直接看到 `index.html`。
2. 在仓库的 **Settings → Pages** 中，找到 **Build and deployment**，将 **Source** 设为 **Deploy from a branch**。
3. 选择源码分支（例如 `main`），目录选 **/(root)**，点击 **Save**。发布完成后，在 Pages 设置页打开 GitHub 提供的网址。
4. 更新时提交修改后的文件。若浏览器还显示旧版，可尝试强制刷新，并检查入口文件中的资源版本号。

参阅 GitHub 官方文档中的[上传文件](https://docs.github.com/zh/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)与[设置 Pages 发布源](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 第三方组件

组件许可见 [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt)。分发时请保留相应的版权与许可声明。项目原创部分使用 [MIT 许可](LICENSE)，允许任何人使用、修改、转载与商业使用，保留版权和许可声明即可。第三方组件仍适用其各自的许可。

## 贡献

欢迎提交 Issue、Pull Request，反馈浏览器兼容性、交互体验及机械结构的改进建议。
