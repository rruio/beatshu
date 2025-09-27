# 打地鼠 - 网页小游戏

一个零依赖、可本地直接打开运行的打地鼠小游戏。包含 UI、难度选择、计时、分数与本地最高分（localStorage）。

## 运行方式
- 方式一：直接双击打开 `index.html`（推荐，零配置）。
- 方式二：使用本地静态服务器（可选）：
  - PowerShell: `pwsh -c "cd d:/abc; python -m http.server 8080"` 然后访问 `http://localhost:8080`。
  - 或使用 VSCode/Cursor 的 Live Server 插件。

## 玩法说明
- 点击出现的“地鼠”即可+1 分。
- 游戏时长默认 30 秒，顶部显示剩余时间与当前分数。
- 支持 3 档难度：简单、普通、困难（出现速度与停留时长不同）。
- 空格键：开始/暂停。
- 最高分会自动保存到浏览器本地（localStorage）。

## 文件结构
- `index.html`：页面结构与入口。
- `style.css`：样式与动画。
- `script.js`：游戏逻辑。

## Git 使用
初始化 Git 仓库并完成首次提交：

```bash
git init
git add .
git commit -m "feat: 打地鼠小游戏初始版本"
```

常用命令：

```bash
# 查看状态
git status

# 提交修改
git add .
git commit -m "feat: 更新游戏逻辑或样式"

# 查看提交历史
git log --oneline
```

## 自定义与拓展建议
- 调整 `script.js` 中难度参数，获得不同节奏。
- 增加音效、连击奖励、排行榜或移动端长按误触防护等功能。
