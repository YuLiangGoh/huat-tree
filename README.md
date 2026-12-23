# Huat Tree 發樹

English | [简体中文](README.zh-CN.md)

**Design a 3D Chinese New Year tree, then 3D-print every ornament on it.**

### [Open it in your browser →](https://yulianggoh.github.io/huat-tree/)

![Firecrackers go off, a lion dances round a kumquat tree, then fireworks spell 三羊开泰 across the sky](docs/show.webp)

Free, no account, nothing to install. In Hokkien, *huat* 發 means to prosper. It is what you shout while tossing the yee sang.

## What you can do

**Dress a tree.** Pick a kumquat, peach blossom or pussy willow. Hang lanterns, ang pow, koi, a lion head, pineapple tarts or any of the twelve zodiac animals. Drag them where you like.

![A kumquat tree with ornaments in front of a moon gate, beside an almanac page counting down to New Year](docs/tree.jpg)

**Ask the almanac.** It counts down to New Year and scores your tree out of 88. It minds the number four, checks for all five blessings (福禄寿喜财), and warns you if you hang the animal that clashes with the year. Every complaint has a button that fixes it. It also works out how many lights to buy, rounded up to a lucky number.

**Describe an ornament.** Type `a jade rabbit on a cloud`, `pig riding a koi` or `一只抱着元宝的老虎` and it appears on the tree. There are three ways to make one:

| Made by | Good for | Needs |
| --- | --- | --- |
| Built in | Mixing the 36 ornaments below with colours, finishes, shapes, surnames and lettering | Nothing. It runs in the page |
| Claude | Anything else you can describe | Your own Claude API key |
| Any AI | The same, with a chatbot you already use | Copying a brief out and pasting the answer back |

**Print it.** Watch an ornament build layer by layer, see what might go wrong, then download an STL, or a 3MF that carries the colours. Any ornament can be hollowed out for a fairy light if it is thick enough.

![A lion dance head half printed on a print bed, with a list of print checks beside it](docs/print.jpg)

**Send it.** A link holds the whole tree. It opens as a red packet with your greeting inside. You can also save a postcard, or one zip with every ornament and a print list.

**Press 發.** Turn the sound on first.

**Read it in English or Simplified Chinese.** The page follows your browser's language, and a button in the corner switches. Add `?lang=zh` or `?lang=en` to a link to choose for someone else.

**Use it on a phone.** Pull the calendar up for the controls, or down for more tree. Touch and hold an ornament to move it. You can add the page to your home screen.

![Three phone screens: the tree above its controls, a jade rabbit on the print bed, and fireworks over the tree at night](docs/phone.jpg)

## The ornaments

![All 36 ornaments](docs/ornaments.jpg)

There are 23 festive ones, 12 zodiac animals, and one capybara, which arrived as a [community file](src/recipes/community/capybara.json). [Yours could be next](CONTRIBUTING.md).

There are no model files in this repository. Each ornament is a short JSON recipe, and the page turns it into a solid, printable mesh:

```json
{
  "id": "moon",
  "name": "Full moon",
  "zh": "满月",
  "meaning": "Round, like a family that made it home.",
  "blessing": "joy",
  "colors": { "main": "#f3d27a", "trim": "#c9151e" },
  "parts": [
    { "shape": "sphere", "r": 24, "color": "main" },
    { "shape": "sphere", "r": 5, "at": [9, 10, 23], "op": "cut", "k": 2, "color": "main" },
    { "shape": "text", "text": "圆", "h": 20, "depth": 6, "at": [0, -4, 22], "color": "trim" }
  ]
}
```

To see it, choose **Any AI** under "Describe an ornament" and paste that in as the answer.

## Printing notes

- The default is a 0.2 mm layer in PLA. Weight and time are rough estimates, so trust your slicer.
- STL files have no colour. 3MF files do, but slicers differ in how much of it they read.
- Ornaments come with a hanging loop. Turn on **Flat base** for better grip on the bed.
- "Hollow for a light" leaves a 7 mm hole in the back. Use battery or USB LED string lights, never a candle or a hot bulb.
- Exports of all 36 ornaments, at three sizes and with flat bases and hollowing, were checked with [trimesh](https://trimesh.org): each one is watertight and a single piece. They have not all been through a real printer. If one fails on yours, please [open an issue](https://github.com/YuLiangGoh/huat-tree/issues).

## Your key and your data

This project has no server and no tracking. GitHub hosts the page, your tree is saved in your browser, and a shared link carries the tree inside the link itself.

If you use the Claude option, your key and your prompt go from your browser straight to Anthropic. The key is kept only if you tick "Remember it in this browser". The published page is locked down so that it can contact nothing except its own site and the Claude API. It uses Claude Opus 5.6, which [requires 30-day data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention#model-specific-data-retention-requirements), and each ornament is billed to your account. This option has been tested for errors but not yet with a real key, so please report anything odd.

## Run it yourself

You need Node 22 or newer.

```sh
git clone https://github.com/YuLiangGoh/huat-tree.git
cd huat-tree
npm install
npm run dev
```

`npm test` runs the checks and `npm run build` writes a static site to `dist/` that works from any folder. Add `?today=2027-02-06` to the address to see another day.

<details>
<summary>How it works</summary>

- **Shapes.** [`src/sdf`](src/sdf) compiles a recipe into a signed distance field, a function that says how far any point is from the surface. Marching cubes turns that into a mesh inside web workers. Unions, cuts and soft blends therefore always give a closed solid.
- **Lettering.** Characters are drawn with the brush font, turned into a distance field, and carved like any other shape.
- **Print checks.** Open edges, loose pieces, thinnest wall, bed contact and overhangs are measured on the mesh you download.
- **Dates.** New Year comes from the [Hong Kong Observatory's tables](https://www.hko.gov.hk/en/gts/time/conversion.htm) for 1930 to 2060. Chrome has a Chinese calendar built in, but it puts New Year 2027 on 7 February. It is the 6th: the new moon falls about four minutes before midnight in Beijing.
- **Languages.** Each sentence in the code is written twice, side by side: `tr('Undo', '撤销')`. [`src/i18n.ts`](src/i18n.ts) picks one.
- **Fonts.** Full Chinese fonts are large, so [`scripts/fonts.py`](scripts/fonts.py) cuts out the characters the app itself uses. The full ones load only when somebody types something else.
- **Phones.** Only the visible part of the scene is drawn. The tree uses simpler meshes, and the resolution drops if a phone can't keep up. Files for printing keep full detail.
- **Scene.** [`src/scene`](src/scene) is three.js. The trees, the wall, the porcelain, the lion and every sound are generated in code.

</details>

## Credits

Inspired by a holiday tree designer that [Google shared on Threads](https://www.threads.com/@google/post/DhRChbLEpEf). This is an independent project, written from scratch and not affiliated with Google.

Built with [Claude Code](https://claude.com/claude-code), [three.js](https://threejs.org), [Vite](https://vite.dev) and [fflate](https://github.com/101arrowz/fflate). Lettering is [Ma Shan Zheng](https://github.com/googlefonts/mashanzheng), [Noto Serif SC](https://github.com/notofonts/noto-cjk) and [Archivo](https://github.com/Omnibus-Type/Archivo), all under the SIL Open Font License.

The code and the ornaments are [MIT licensed](LICENSE). Print them, sell them, give them to your neighbours.

恭喜發財，萬事如意。
