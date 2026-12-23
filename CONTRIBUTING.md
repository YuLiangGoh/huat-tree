# Add an ornament

An ornament is one JSON file. You don't need to write any code.

1. **Make it.** In the [app](https://yulianggoh.github.io/huat-tree/), open **Ornaments**, choose **Any AI**, and press **Copy the brief**. The brief explains the whole recipe format. Give it to any AI, or read it and write the recipe yourself. Paste the result back in to see it on the tree.
2. **Check it.** Select the ornament and look at "Ready to print?". It should be watertight and one piece.
3. **Save it** as `src/recipes/community/your-ornament.json`. The `id` inside must be lowercase, such as `"your-ornament"`, and not already in use. It joins the library by itself.
4. **Test it** with `npm test`, then open a pull request with a picture.

Good ones have:

- a `meaning` that says in one line why it belongs on a New Year tree
- a short `zh` label, and `tags` in both English and Chinese so people can find it
- a `zhName` and `zhMeaning`, the name and the line in Simplified Chinese. If you don't write Chinese, leave them out and say so in the pull request
- a `blessing`: `fortune`, `prosperity`, `longevity`, `joy` or `wealth`
- no part thinner than about 1.2 mm, so that it survives printing

Please only send designs that are yours to share. No logos or characters that belong to someone else.

[`capybara.json`](src/recipes/community/capybara.json) is a full example, and [`src/sdf/types.ts`](src/sdf/types.ts) lists every shape and option.

## Changing the code

```sh
npm install
npm run dev     # the app
npm run check   # types
npm test        # calendar, prompts, and every ornament's mesh
```

`http://localhost:5173/dev/gallery.html` draws every ornament on one sheet. Add `?ids=lion,goat` to look at just a few.

Every sentence people see is written in both languages, side by side: `tr('Undo', '撤销')`. Add `?lang=zh` to the address to check yours. Better wording in either language is welcome.

New Chinese wording may use characters that the small font files don't have. `npm test` tells you if an ornament or couplet does. To add them, run `pip install fonttools brotli`, then `python3 scripts/fonts.py`. Community ornaments don't need this.

If a date looks wrong to you, please include a source. The table follows the Hong Kong Observatory.
