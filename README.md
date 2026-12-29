# Company search

**Live demo:** [Company search](https://company-search-pied-xi.vercel.app)

This page helps chartered accountants, lawyers, and business owners find a company even when they know only part of its name or type it differently. It searches 600 fictional companies from `data/companies.csv` in the browser. There is no backend, and the data is not a live registry.

You can search by company number, current name, or former name. You can also browse by state or status, combine filters, and sort by best match, date, or paid-up capital. Results explain why they matched and show the details needed to tell companies with the same name apart. They appear 20 at a time.

## Screenshots

**Desktop search results** for `Manthan Logistics`, with duplicate names grouped for comparison.

![Desktop Manthan Logistics results with filters and a shared heading for duplicate company names](docs/screenshots/company-search-results.png)

**Mobile suggestions** for `genar stel`, showing Girnar Steels as the first suggestion.

![Mobile company search showing Girnar Steels suggestions for genar stel](docs/screenshots/company-search-suggestions-mobile.png)

## Run and test

Install Node.js 24 and npm. Run these commands from the project folder.

```sh
npm ci
npm run dev
```

Open the local address Vite prints. Run `npm test` to run all Vitest tests. Run `npm run build` to type-check and build the static site into `dist/`, then use `npm run preview` to view that build locally.

## Deploy on Vercel

Import the GitHub repository in Vercel and select the Vite preset. Use the
repository root, `npm run build` as the build command, and `dist` as the
output directory. The app needs no environment variables or backend. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)

## Follow a search

1. `src/data/loadCompanies.ts` reads the CSV and turns each row into a company record.
2. `src/main.ts` sends the text you type to `src/search/index.ts`. The search uses `query.ts` to check the input and `normalize.ts` to clean names for comparison. For example, it treats `Pvt Ltd` and `Private Limited` as equivalent.
3. `src/search/filter.ts` finds candidates. For `Kaveria Trading`, adding the missing `y` gives `Kaveriya Trading`. The search finds six records, including the one with `India` in its name.
4. `src/search/matchInfo.ts` labels these results `Close spelling`. `src/search/rank.ts` orders them, and `index.ts` keeps the strongest match for each company number.
5. `src/main.ts` applies the chosen display options. `src/search/filters.ts` handles state and status filtering, and `src/resultPage.ts` limits how many records are shown at once.

## Decisions and fixes

- Company numbers identify individual records, so an exact number returns only that company. A partial number or a number one edit away gets its own match label.
- Search starts with the first letter. One or two letters only match the start of current company names. From three letters on, search also looks inside names and puts names that start with the query first. Exact current name matches still come first. Ties favor Active companies, then the newest incorporation date. Best match keeps identical registered names together so users can compare their records.
- Different spacing, reordered words, and misspelled legal endings originally hid valid matches. Search now handles those cases with limited spelling tolerance. A one-letter typo in either part of a legal ending can match when the main name also matches. Unrelated queries such as `tata steels` and `qwerty foods` still return nothing.
- A state picked while browsing can still narrow a later name search. The page shows the active filter above the results so it can be removed without clearing the search.
- The matcher uses simple spelling edits and word comparisons. It can miss names with several errors or an abbreviation it does not recognize.

## Suggestions while typing

`src/search/suggest.ts` suggests up to six names as you type, and `src/companySuggestions.ts` shows them under the search box. Each typed word is compared with each word of a company name, so one misspelt or half-typed word does not spoil the whole search. For example, `genar stel` suggests Girnar Steels. If the start of a word was right, names that matched those letters stay in the list. Suggestions are kept separate from the search results.

## Use of AI

The AI chats for this project are in the [`ai-chats`](ai-chats/) folder.

### Who did what

- **Claude** helped me understand the task, study the data, plan the project, write most of the prompts, and review each version. It also wrote this section and made the last small fixes to the suggestion code.
- **Codex** wrote most of the code, the tests, and most of the rest of this README.
- **I** ran the process, passed results between the two, asked for changes, and questioned some of the choices.

### Planning

Before any code was written, we looked at the data. 132 names are shared by more than one company, so finding a name is not enough. The page also has to help people choose the right company, so each result shows the state, status, date, capital, and company number.

Claude compared several search libraries on this data. We borrowed uFuzzy's three-step idea (filter, match details, sort) but wrote our own code, because we also needed old names, company numbers, and different legal endings.

### What the AI got wrong

- All the tests passed, but "Kaveriya Trading Ltd" found nothing because the registered name ends in "Private Limited". Claude caught this in a review.
- Six of the eight unusual searches we tried, such as a missing space and very long text, needed fixes.
- Codex first fixed only the misspelt endings we gave as examples. "Privte Limited" still failed until we asked for a general fix.
- On smaller laptop screens, card labels ran into each other. Claude spotted this on the live site.
- One version of the suggestions passed every test but failed to build. Claude caught it before it was published.

For most search bugs, Codex wrote a failing test first and then fixed the code.

### What I found and changed

- **Sorting.** I asked for **Newest first** and **Highest paid-up capital** so I could compare the same set of matches by incorporation date or capital.
- **Search from the first letter.** I questioned the rule that blocked one-letter searches because people start typing before they know the whole name. One or two letters now match only the start of a current company name. From three letters on, search also looks inside names and ranks names that start with the query first.
- **Suggestions for misspellings.** I found that `genar` did not lead to Girnar and asked for suggestions that compare each typed word separately. The dropdown now suggests Girnar for `genar` and Girnar Steels for `genar stel`.
- **Keep suggestions after a typo.** I noticed that typing `man` showed Manthan, but adding an `x` made every suggestion disappear. When the regular rules give a word no score, the dropdown now checks the start of the company’s first word. That keeps Manthan visible for `manx` while giving stronger matches priority. I later found the same problem with two letters, so `bx` now still shows Bluepeak.
- **Make the results easier to compare.** I asked Codex to shorten the desktop header, make duplicate records easier to compare on phones, and keep the duplicate-name note visible. The revised layout fits more results on screen and pins the note while you scroll through a group.

### How it was checked

The project has 116 automated tests. Claude also ran misspelt versions of all 600 company names, tested old names, and checked the layout from phone to laptop sizes.

### What it still can't do

Search results can miss a name with several spelling mistakes or an unfamiliar short form. Suggestions help with many of these, but they can also offer a wrong name. For example, "birla" suggests Girnar.

## Credits

[uFuzzy](https://github.com/leeoniya/uFuzzy) inspired the filter, match information, and sort stages. [ItemsJS](https://github.com/itemsapi/itemsjs) inspired the separate filters and the browse counts. The project uses its own search and filter code.

### Research on suggestions

- Ji, Li, Li, and Feng (2009) describe fuzzy keyword search that returns matches as the user types. [Efficient Interactive Fuzzy Keyword Search (PDF)](https://dmice.ohsu.edu/bedricks/courses/cs655/pdf/readings/2009_Ji.pdf)
- Chaudhuri and Kaushik (2009) use edit distance to study autocomplete that tolerates typing mistakes. [Extending Autocompletion to Tolerate Errors](https://www.microsoft.com/en-us/research/publication/extending-autocompletion-to-tolerate-errors/)
