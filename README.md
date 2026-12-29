# Company search

**Live demo:** [Company search](https://company-search-pied-xi.vercel.app)

This page helps chartered accountants, lawyers, and business owners find a company even when they know only part of its name or type it differently. It searches 600 fictional companies from `data/companies.csv` in the browser. There is no backend, and the data is not a live registry.

You can search by company number, current name, or former name. You can also browse by state or status, combine filters, and sort by best match, date, or paid-up capital. Results explain why they matched and show the details needed to tell companies with the same name apart. They appear 20 at a time.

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
output directory. The app needs no environment variables or backend. Add the
deployment URL to the live demo line above. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)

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

## Credits

[uFuzzy](https://github.com/leeoniya/uFuzzy) inspired the filter, match information, and sort stages. [ItemsJS](https://github.com/itemsapi/itemsjs) inspired the separate filters and the browse counts. The project uses its own search and filter code.
