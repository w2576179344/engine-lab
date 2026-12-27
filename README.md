<div align="center">

# Engine Lab

**Explore an interactive 3D turbocharged engine. Rotate it, take it apart, and watch the mechanics in motion.**

**English** · [简体中文](README.zh-CN.md)

![MIT License](https://img.shields.io/badge/License-MIT-2ea44f)
![WebGL](https://img.shields.io/badge/WebGL-2.0-orange)
![Platform](https://img.shields.io/badge/Platform-PC%20%7C%20Mobile-blue)

No installation · No build step · Touch and mouse controls · Offline-capable

</div>

Engine Lab is a browser-based interactive model of a 1.5-liter turbocharged inline-four engine. Explore how the pistons, connecting rods, crankshaft, valves and turbocharger work together. The geometry, materials, charts and synthesized sound are generated locally in your browser.

## Play online

- [**Launch Engine Lab (GitHub Pages)**](https://w2576179344.github.io/engine-lab/)
- [**Mainland China mirror**](https://gicp.fun/s/p9sl8n/) — free, no account or password required.

The simulator also runs locally by opening `index.html` alongside the other source files. The current simulator interface is in Simplified Chinese; this documentation is available in English.

## Screenshots

<p align="center"><img src="docs/cutaway.jpg" alt="Cutaway view showing pistons, crankshaft and turbocharger" width="100%"></p>

<p align="center">Interactive cutaway of the inline-four engine</p>

<table>
<tr>
<td width="50%"><img src="docs/exploded.jpg" alt="Exploded engine assembly"><br><strong>Exploded view</strong></td>
<td width="50%"><img src="docs/instruments.jpg" alt="Real-time simulation instruments"><br><strong>Live instruments</strong></td>
</tr>
</table>

Screenshots captured from the actual running application on GitHub Pages.

## Features

- **Detailed mechanical model:** A 1.5T DOHC, 16-valve inline-four with 18 component groups. Switch between assembled, cutaway, exploded and isolated-component views.
- **Interactive simulation:** Adjust RPM and throttle independently, slow down the animation or step through the four-stroke cycle. Follow simulated torque, power, boost and cylinder pressure.
- **3D navigation:** Rotate, pan and zoom freely. Mobile supports multitouch gestures; desktop offers a dedicated instrument panel.
- **Self-contained:** Geometry, materials, charts and simulated audio are generated in the browser. No external CDN is needed for the application.

## Getting started

Extract the entire project and open `index.html` in a modern browser. Keep the adjacent CSS and JavaScript files together.

1. Start in **Cutaway** (剖视) mode. Switch from **Idle** (怠速) to **Acceleration** (加速) and watch the pistons and instruments respond.
2. Pause the animation, select a cylinder and drag the colored 720° cycle bar to examine the power, exhaust, intake and compression strokes.
3. Open the **Parts Library** (零件库), select the piston assembly or crankshaft, and choose **Isolate** (单独查看). Use **Restore assembly** (恢复总成) to return.
4. Open **Live Data** (运行数据) to see gauges, characteristic curves, cylinder pressure and specifications. On wide screens, the data panel remains visible while adjusting RPM and throttle.

> Engine Lab is intended for education and exploration. RPM, cylinder pressure, torque, power and temperature are simulated values, not manufacturer measurements. Boost is measured relative to atmospheric pressure; cylinder pressure is absolute. Do not use these values for real-world vehicle tuning or fault diagnosis.

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Rotate / zoom | Left-drag / mouse wheel | One-finger drag / pinch |
| Pan | Right- or middle-drag, or Shift + left-drag | Two-finger drag |
| Reset view | Double-click model or press R | Double-tap model |
| Adjust RPM | Bottom slider or ↑ / ↓ in 50 rpm increments | Open 调速 (Speed) and drag slider |
| Inspect strokes | Select cylinder and drag colored cycle bar | Open 循环 (Cycle) and select cylinder |
| Clear interface | Press F, then click the view for compact controls | Tap the clear-view icon, then tap the model |

**Keyboard shortcuts:** In the model area, Space plays/pauses; ← / → steps the crankshaft by 15°; 1 / 2 / 3 switches assembled, cutaway and exploded views; + / − zooms. Esc closes menus, exits clear view or deselects. When a slider has focus, arrow keys adjust it. Use Tab to focus controls and Space to activate a focused button.

**Graphics and sound:** Open Settings to select Auto, Low, Medium, High or Ultra. Auto is recommended initially. Ultra increases resolution and detail. WebGL 2 hardware rendering is preferred, with a software rendering fallback where possible. Sound is off by default; enable it with the speaker button. Slow motion changes only the animation; audio follows simulated RPM. Audio is muted when paused or the tab is in the background.

## Local development

If your browser restricts sound or scripts opened from local files, start a local HTTP server in the project directory:

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Open [http://127.0.0.1:8080/](http://127.0.0.1:8080/). Depending on your system, use `python3` or `py` instead of `python`. Press Ctrl+C in the terminal to stop the server.

| File | Purpose |
| --- | --- |
| `index.html` | Entry point, page structure and inline icons |
| `studio.css` | Desktop, wide-screen, mobile and clear-view layouts |
| `studio.js` | Input, animation loop, combustion effects, gauges and views |
| `model.js` | Geometry, assembly positions and motion of 18 component groups |
| `render.js` | Camera, materials, lighting, component picking and software rendering |
| `kit.js` | Bundled scripts including three.js, simulation, charts and synthesized audio |
| `THIRD_PARTY_NOTICES.txt` | Third-party attribution and license texts |

To change component names or descriptions, start with `info` in `model.js`. Responsive layout rules are near the end of `studio.css`; interaction logic lives in `syncPanelLayout`, `tune` and the keyboard handlers in `studio.js`.

## Deployment

1. Commit the source files to a repository root containing `index.html`.
2. In GitHub, open **Settings → Pages → Build and deployment**, and select **Deploy from a branch**.
3. Select `main` and **/(root)**, then save. Once deployed, open the URL shown under Pages.
4. To publish updates, commit the revised files. If a browser shows the older version, refresh and check the asset version parameters in the HTML.

See the official [GitHub Pages deployment guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## License

The original project is released under the [MIT License](LICENSE). You are free to use, modify, redistribute and commercially use it, provided the required copyright and license notice is retained. Bundled third-party components remain subject to their respective licenses; see [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt).

## Contributing

Issues and pull requests are welcome, especially for browser compatibility, interaction improvements and mechanical accuracy.
