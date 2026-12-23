# 發樹 Huat Tree

[English](README.md) | 简体中文

**设计一棵 3D 年树，再把树上的每个挂饰都用 3D 打印机打出来。**

### [在浏览器里打开 →](https://yulianggoh.github.io/huat-tree/?lang=zh)

![放鞭炮，醒狮绕着金桔树起舞，烟花在夜空中打出“三羊开泰”](docs/show.webp)

免费，不用注册，也不用安装。“發”在福建话里念 *huat*，捞鱼生的时候，大家喊的就是这一声。

## 能做什么

**装扮年树。** 选金桔、桃花或银柳，挂上灯笼、红包、锦鲤、醒狮头、黄梨挞，或者十二生肖。想挂哪里，直接拖过去。

![月洞门前的金桔树，旁边是倒数春节的日历](docs/tree.zh.jpg)

**问问老黄历。** 它会倒数春节，也给你的树打分，满分 88。它忌讳“四”，会看福禄寿喜财齐不齐，生肖相冲也会提醒你。每一条“忌”旁边都有一个按钮，点一下就能化解。它还会算好要买几颗灯，再凑成吉利数。

**说一句话，做一个挂饰。** 输入 `云上的玉兔`、`骑着锦鲤的小猪` 或 `写着“旺”的高灯笼`，它就会出现在树上。做法有三种：

| 谁来做 | 适合做什么 | 需要什么 |
| --- | --- | --- |
| 内置工坊 | 把下面 36 种挂饰，和颜色、材质、形状、姓氏、文字随意搭配 | 什么都不用，直接在网页里做 |
| Claude | 其他任何你说得出来的东西 | 你自己的 Claude API 密钥 |
| 其他 AI | 同上，用你手边的聊天 AI | 复制一份说明给它，再把答案贴回来 |

**打印出来。** 看着挂饰一层一层长出来，先查好哪里可能出问题，再下载 STL，或带颜色的 3MF。只要够厚，都可以挖空，放一颗小灯进去。

![打印平台上的醒狮头，旁边是打印检查清单](docs/print.zh.jpg)

**送出去。** 一个链接就装得下整棵树，对方打开是一个红包，里面有你的贺词。也可以存成明信片，或者把全部挂饰和打印清单打包下载。

**按下“發”。** 记得先打开声音。

**手机上也好用。** 把日历往上拉，可以调整设置；往下拉，树就更大。长按挂饰可以挪位置，也可以把网页添加到主屏幕。

![三个手机画面：年树和设置、打印平台上的玉兔、夜空中的烟花](docs/phone.zh.jpg)

## 语言

网页会跟着浏览器的语言走，左上角的按钮（手机上在右上角）可以随时切换中文和英文。想直接发中文版给朋友，在网址后面加上 `?lang=zh`。目前只有简体中文；繁体浏览器也会看到简体。

看到哪里翻得不自然，欢迎[告诉我们](https://github.com/YuLiangGoh/huat-tree/issues)。

## 挂饰

![全部 36 种挂饰](docs/ornaments.jpg)

23 种年味挂饰，12 生肖，还有一只泡汤水豚，它是以[社区文件](src/recipes/community/capybara.json)的形式加入的。[下一个可以是你的](CONTRIBUTING.md)（英文）。

仓库里没有模型文件。每个挂饰都是一小段 JSON 配方，网页会把它变成可以打印的实心模型：

```json
{
  "id": "moon",
  "name": "Full moon",
  "zhName": "满月",
  "zh": "满月",
  "meaning": "Round, like a family that made it home.",
  "zhMeaning": "圆圆的，像一家人都到齐了。",
  "blessing": "joy",
  "colors": { "main": "#f3d27a", "trim": "#c9151e" },
  "parts": [
    { "shape": "sphere", "r": 24, "color": "main" },
    { "shape": "sphere", "r": 5, "at": [9, 10, 23], "op": "cut", "k": 2, "color": "main" },
    { "shape": "text", "text": "圆", "h": 20, "depth": 6, "at": [0, -4, 22], "color": "trim" }
  ]
}
```

想看效果，在“想要什么挂饰？”下面选**其他 AI**，把它当作答案贴进去就行。

## 打印小贴士

- 默认按 PLA、0.2 毫米层高估算。重量和时间只是大概，以切片软件为准。
- STL 不带颜色。3MF 带颜色，但每个切片软件能读到多少不一样。
- 挂饰自带挂环。打开**平底**，可以粘得更稳。
- “挖空放灯”会在背后留一个 7 毫米的孔。请用电池或 USB 的 LED 灯串，千万不要用蜡烛或会发烫的灯泡。
- 36 种挂饰都导出过三种尺寸，也试过平底和挖空，用 [trimesh](https://trimesh.org) 检查，每一个都密封，也都是完整的一块。不过还没有全部真机打印过。如果你打印失败了，请[提一个 issue](https://github.com/YuLiangGoh/huat-tree/issues)。

## 你的密钥和数据

这个项目没有服务器，也不做任何追踪。网页放在 GitHub 上，你的树存在自己的浏览器里，分享链接则把整棵树装在链接本身。

如果选择 Claude，你的密钥和描述会从浏览器直接发给 Anthropic。只有勾选“在这个浏览器里记住”，密钥才会保存下来。发布的网页做了限制，除了自己的网站和 Claude API，什么都连不上。它使用 Claude Opus 5.6，这个模型[要求保留数据 30 天](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention#model-specific-data-retention-requirements)（英文），每做一个挂饰，费用都算在你的账号上。这个选项测试过出错的情况，但还没有用真正的密钥试过，遇到问题请告诉我们。

## 在自己电脑上运行

需要 Node 22 或以上。

```sh
git clone https://github.com/YuLiangGoh/huat-tree.git
cd huat-tree
npm install
npm run dev
```

`npm test` 跑测试，`npm run build` 会在 `dist/` 生成静态网站，放在哪个文件夹都能用。在网址后面加上 `?today=2027-02-06`，可以看别的日子是什么样子。

实现原理请看[英文说明](README.md#run-it-yourself)。

## 鸣谢

灵感来自 [Google 在 Threads 上分享](https://www.threads.com/@google/post/DhRChbLEpEf)的节日树设计工具。这是一个独立项目，从零写起，与 Google 无关。

用 [Claude Code](https://claude.com/claude-code)、[three.js](https://threejs.org)、[Vite](https://vite.dev) 和 [fflate](https://github.com/101arrowz/fflate) 制作。字体是[马善政毛笔楷书](https://github.com/googlefonts/mashanzheng)、[思源宋体](https://github.com/notofonts/noto-cjk)和 [Archivo](https://github.com/Omnibus-Type/Archivo)，都采用 SIL 开源字体许可证。

代码和挂饰都采用 [MIT 许可证](LICENSE)。拿去打印、拿去卖、拿去送邻居，都可以。

恭喜发财，万事如意。
