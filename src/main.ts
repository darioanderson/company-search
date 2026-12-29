import { loadCompanies, type Company } from "./data/loadCompanies";
import { attachCompanySuggestions } from "./companySuggestions";
import { formatIncorporationDate, formatPaidUpCapital } from "./formatCompanyDetails";
import { getResultPage } from "./resultPage";
import { nameHighlights } from "./nameHighlights";
import { runCompanySearch, type MatchReason, type SearchOutcome, type SearchResult } from "./search";
import { describeFilteredEmpty, filterResults, getFilterValues, type FilterOption, type FilterSelection } from "./search/filters";
import { maxQueryLength } from "./search/query";
import { groupBestMatchResults, sortResults, type SortOrder } from "./search/rank";
import "./styles.css";

const form = document.querySelector<HTMLFormElement>("#company-search")!;
const input = document.querySelector<HTMLInputElement>("#company-query")!;
const clearButton = document.querySelector<HTMLButtonElement>("#clear-query")!;
const count = document.querySelector("#result-count")!;
const examples = document.querySelector<HTMLElement>("#search-examples")!;
const browseDirectory = document.querySelector<HTMLElement>("#browse-directory")!;
const backToBrowse = document.querySelector<HTMLAnchorElement>("#back-to-browse")!;
const resultsHeader = document.querySelector<HTMLElement>("#results-header")!;
const resultsHeading = document.querySelector<HTMLElement>("#results-heading")!;
const moreResults = document.querySelector<HTMLElement>("#more-results")!;
const shownResults = document.querySelector("#shown-results")!;
const showMore = document.querySelector<HTMLButtonElement>("#show-more")!;
const noResults = document.querySelector<HTMLElement>("#no-results")!;
const noticeTitle = document.querySelector("#query-notice-title")!;
const noticeHint = document.querySelector("#query-notice-hint")!;
const filteredEmpty = document.querySelector<HTMLElement>("#filtered-empty")!;
const filteredMessage = document.querySelector("#filtered-message")!;
const filters = document.querySelector<HTMLElement>("#result-filters")!;
const filterToggle = document.querySelector<HTMLButtonElement>("#toggle-filters")!;
const filterTally = document.querySelector<HTMLElement>("#filter-tally")!;
const stateFilter = document.querySelector<HTMLSelectElement>("#state-filter")!;
const statusFilter = document.querySelector<HTMLSelectElement>("#status-filter")!;
const sortControl = document.querySelector<HTMLSelectElement>("#sort-results")!;
const clearFiltersButton = document.querySelector<HTMLButtonElement>("#clear-filters")!;
const activeFilters = document.querySelector<HTMLElement>("#active-filters")!;
const removeState = document.querySelector<HTMLButtonElement>("#remove-state-filter")!;
const removeStatus = document.querySelector<HTMLButtonElement>("#remove-status-filter")!;
const list = document.querySelector<HTMLOListElement>("#result-list")!;
const template = document.querySelector<HTMLTemplateElement>("#result-template")!;
const groupTemplate = document.querySelector<HTMLTemplateElement>("#duplicate-group-template")!;
const copyAnnouncement = document.querySelector("#copy-announcement")!;

const companies = loadCompanies();
const filterValues = getFilterValues(companies);
type DirectoryResult = SearchResult | { company: Company; reason: null; matchedField?: never; matchedValue?: never };
const browseResults: DirectoryResult[] = companies.map((company) => ({ company, reason: null }));
browseResults.sort((left, right) => left.company.name.localeCompare(right.company.name) ||
  left.company.company_number.localeCompare(right.company.company_number));
const browseOptions = filterResults(browseResults, { state: "", status: "" }, filterValues);
const nameCounts = new Map<string, number>();
for (const { name } of companies) {
  nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
}
let search: SearchOutcome = { status: "empty", results: [] };
let browsing = false;
let pageCount = 1;
let shownCount = 0;

const queryNotices = {
  "too-long": {
    title: "Search text is too long",
    hint: `Use ${maxQueryLength} characters or fewer. Try a shorter name or paste the company number.`,
  },
  "needs-name": {
    title: "Enter more of the company name",
    hint: "Add a distinctive word from the registered or former name.",
  },
  "no-results": {
    title: "No companies found",
    hint: "Try one distinctive word, a former name, or the full company number.",
  },
};

const reasonLabels: Record<MatchReason, string> = {
  "company number": "Exact company number",
  "close company number": "Close company number",
  "partial company number": "Partial company number",
  "exact current name": "Exact current name",
  "old name": "Former name",
  "partial name": "Partial name",
  "matching name words": "Matching name words",
  "suffix difference": "Different legal suffix",
  "suffix spelling": "Misspelled legal suffix",
  "spacing difference": "Spacing difference",
  "close spelling": "Close spelling",
};

function attachCopyButton(row: DocumentFragment, companyNumber: string) {
  const number = row.querySelector(".company-number")!;
  const button = row.querySelector<HTMLButtonElement>(".copy-number")!;
  const help = row.querySelector<HTMLElement>(".copy-help")!;
  let resetFeedback: number | undefined;

  number.textContent = companyNumber;
  button.setAttribute("aria-label", `Copy company number ${companyNumber}`);
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(companyNumber);
      help.hidden = true;
      button.textContent = "Copied";
      button.setAttribute("aria-label", `Copied company number ${companyNumber}`);
      copyAnnouncement.textContent = `Company number ${companyNumber} copied.`;
      window.clearTimeout(resetFeedback);
      resetFeedback = window.setTimeout(() => {
        button.textContent = "Copy";
        button.setAttribute("aria-label", `Copy company number ${companyNumber}`);
      }, 2000);
    } catch {
      window.getSelection()?.selectAllChildren(number);
      help.hidden = false;
      copyAnnouncement.textContent = help.textContent;
    }
  });
}

function duplicateMessage(count: number): string {
  return `${count} companies have this exact name. Check the state and date.`;
}

function renderName(element: Element, name: string, highlight: boolean, fuzzy = false) {
  if (!highlight) {
    element.textContent = name;
    return;
  }
  let offset = 0;
  for (const [start, end] of nameHighlights(name, input.value, fuzzy)) {
    element.append(name.slice(offset, start));
    const mark = document.createElement("mark");
    mark.textContent = name.slice(start, end);
    element.append(mark);
    offset = end;
  }
  element.append(name.slice(offset));
}

function renderResult(
  { company, reason, matchedField, matchedValue }: DirectoryResult,
  duplicateCount = 0,
): DocumentFragment {
  const row = template.content.cloneNode(true) as DocumentFragment;
  renderName(row.querySelector(".company-name")!, company.name, matchedField === "name", reason === "close spelling");
  attachCopyButton(row, company.company_number);
  row.querySelector(".company-state")!.textContent = company.state;
  row.querySelector(".company-capital")!.textContent = formatPaidUpCapital(company.paid_up_capital_inr);

  if (duplicateCount > 1) {
    const note = row.querySelector<HTMLElement>(".duplicate-note")!;
    note.textContent = duplicateMessage(duplicateCount);
    note.hidden = false;
  }

  const incorporated = row.querySelector<HTMLTimeElement>(".company-incorporated")!;
  incorporated.dateTime = company.incorporated;
  incorporated.textContent = formatIncorporationDate(company.incorporated);

  const status = row.querySelector<HTMLElement>(".company-status")!;
  status.textContent = company.status;
  status.dataset.status = company.status;

  if (reason === null) row.querySelector<HTMLElement>(".match")!.hidden = true;
  else row.querySelector(".match-reason")!.textContent = reasonLabels[reason];
  if (matchedField === "old_name") {
    const formerName = row.querySelector<HTMLElement>(".former-name")!;
    if (reason !== "old name") formerName.append("Former name: ");
    renderName(formerName, matchedValue, true, reason === "close spelling");
    formerName.hidden = false;
  }

  return row;
}

function renderResultList(matches: readonly DirectoryResult[]) {
  const rows = document.createDocumentFragment();

  // Consecutive records can share a heading without changing the sorted order.
  for (let start = 0; start < matches.length;) {
    const first = matches[start];
    const { name } = first.company;
    let end = start + 1;
    while (end < matches.length && matches[end].company.name === name) end++;

    const count = nameCounts.get(name) ?? 1;
    if (end === start + 1) {
      rows.append(renderResult(first, count));
    } else {
      const group = groupTemplate.content.cloneNode(true) as DocumentFragment;
      const currentMatch = matches.slice(start, end).find(({ matchedField }) => matchedField === "name");
      renderName(group.querySelector(".duplicate-name")!, name, Boolean(currentMatch), currentMatch?.reason === "close spelling");
      group.querySelector(".duplicate-note")!.textContent = duplicateMessage(count);
      const groupResults = group.querySelector(".duplicate-results")!;
      for (const match of matches.slice(start, end)) groupResults.append(renderResult(match));
      rows.append(group);
    }
    start = end;
  }

  list.replaceChildren(rows);
}

function renderOptions(select: HTMLSelectElement, options: FilterOption[], allLabel: string) {
  const selected = select.value;
  select.replaceChildren(...options.map(({ value, count }) =>
    new Option(`${value || allLabel} (${count})`, value),
  ));
  select.value = selected;
}

function updateFilterChip(button: HTMLButtonElement, value: string) {
  button.hidden = !value;
  button.firstElementChild!.textContent = value;
  button.setAttribute("aria-label", `Remove ${value} filter`);
}

function updateResults() {
  const { status } = search;
  const showingBrowse = status === "empty" && browsing;
  const browseHome = status === "empty" && !browsing;
  const searchResults: readonly DirectoryResult[] = showingBrowse ? browseResults : search.results;
  const notice = status === "empty" || status === "matches" ? null : queryNotices[status];
  const needsInput = status === "too-long" || status === "needs-name";
  const selection = { state: stateFilter.value, status: statusFilter.value };
  const activeFilterCount = Number(Boolean(selection.state)) + Number(Boolean(selection.status));
  const hasFilters = activeFilterCount > 0;
  const { matches, stateOptions, statusOptions } = filterResults(searchResults, selection, filterValues);
  const hiddenByFilters = searchResults.length > 0 && matches.length === 0;

  renderOptions(stateFilter, stateOptions, "All states");
  renderOptions(statusFilter, statusOptions, "All statuses");
  filters.hidden = searchResults.length === 0 && !hasFilters;
  filterToggle.hidden = filters.hidden;
  filterTally.hidden = !hasFilters;
  filterTally.textContent = hasFilters ? String(activeFilterCount) : "";
  if (hasFilters) {
    filterToggle.setAttribute("aria-label", `Filters & sort, ${activeFilterCount} active`);
  } else {
    filterToggle.removeAttribute("aria-label");
  }
  clearFiltersButton.disabled = !hasFilters;
  activeFilters.hidden = !hasFilters || browseHome;
  updateFilterChip(removeState, selection.state);
  updateFilterChip(removeStatus, selection.status);

  clearButton.hidden = input.value.length === 0;
  browseDirectory.hidden = !browseHome;
  resultsHeader.hidden = browseHome;
  backToBrowse.hidden = !showingBrowse;
  resultsHeading.textContent = showingBrowse ? "Companies" : "Search results";
  sortControl.options[0].textContent = showingBrowse ? "Name A to Z" : "Best match";
  noResults.hidden = notice === null;
  noticeTitle.textContent = notice?.title ?? "";
  noticeHint.textContent = notice?.hint ?? "";
  filteredEmpty.hidden = !hiddenByFilters;
  if (hiddenByFilters) {
    filteredMessage.textContent = describeFilteredEmpty(selection, searchResults.length);
  }

  list.hidden = matches.length === 0;
  const order = sortControl.value as SortOrder;
  const sorted = sortResults(matches, order);
  const page = getResultPage(order === "best-match" ? groupBestMatchResults(sorted) : sorted, pageCount);
  renderResultList(page.visible);
  shownCount = page.visible.length;
  moreResults.hidden = !page.hasMore && pageCount === 1;
  showMore.hidden = !page.hasMore;
  shownResults.textContent = `Showing ${shownCount} of ${page.total} ${showingBrowse ? "companies" : "results"}`;
  const total = !showingBrowse && hasFilters && matches.length !== searchResults.length
    ? `${matches.length} of ${searchResults.length}`
    : String(matches.length);
  count.classList.toggle("visually-hidden", needsInput);
  count.textContent = browseHome
    ? ""
    : needsInput
      ? `${notice?.title}. ${notice?.hint}`
      : `${total} ${showingBrowse ? (matches.length === 1 ? "company" : "companies")
        : searchResults.length === 1 && matches.length === 1 ? "result" : "results"}`;
}

function resetResults() {
  pageCount = 1;
  updateResults();
}

function updateSearch() {
  search = runCompanySearch(input.value);
  resetResults();
}

function clearFilters() {
  stateFilter.value = "";
  statusFilter.value = "";
  resetResults();
  const nextFocus = filters.hidden ? input
    : filters.getClientRects().length ? stateFilter
      : filterToggle;
  nextFocus.focus();
}

filterToggle.addEventListener("click", () => {
  const expanded = filterToggle.getAttribute("aria-expanded") === "true";
  filterToggle.setAttribute("aria-expanded", String(!expanded));
});
stateFilter.addEventListener("change", resetResults);
statusFilter.addEventListener("change", resetResults);
sortControl.addEventListener("change", resetResults);
clearFiltersButton.addEventListener("click", clearFilters);
document.querySelector("#clear-empty-filters")!.addEventListener("click", clearFilters);

function removeFilter(select: HTMLSelectElement, otherChip: HTMLButtonElement) {
  select.value = "";
  resetResults();
  (otherChip.hidden ? resultsHeading : otherChip).focus();
}

removeState.addEventListener("click", () => removeFilter(stateFilter, removeStatus));
removeStatus.addEventListener("click", () => removeFilter(statusFilter, removeState));

function addBrowseButtons(container: Element, facet: keyof FilterSelection, options: FilterOption[]) {
  for (const { value, count } of options) {
    if (!value) continue;
    const button = document.createElement("button");
    button.type = "button";
    const label = document.createElement("span");
    label.textContent = value;
    const tally = document.createElement("span");
    tally.className = "browse-count";
    tally.textContent = String(count);
    button.append(label, tally);
    button.setAttribute("aria-label", `${value}, ${count} companies`);
    button.addEventListener("click", () => {
      stateFilter.value = facet === "state" ? value : "";
      statusFilter.value = facet === "status" ? value : "";
      browsing = true;
      resetResults();
      resultsHeading.focus();
    });
    container.append(button);
  }
}

backToBrowse.addEventListener("click", (event) => {
  event.preventDefault();
  browsing = false;
  stateFilter.value = "";
  statusFilter.value = "";
  resetResults();
  browseDirectory.querySelector("button")?.focus();
});

showMore.addEventListener("click", () => {
  const previousCount = shownCount;
  pageCount++;
  updateResults();
  list.querySelectorAll<HTMLButtonElement>(".copy-number")[previousCount]?.focus();
});

addBrowseButtons(document.querySelector("#browse-states")!, "state", browseOptions.stateOptions);
addBrowseButtons(document.querySelector("#browse-statuses")!, "status", browseOptions.statusOptions);

const suggestions = attachCompanySuggestions(input, companies.map(({ name }) => name), updateSearch);

function updateWhileTyping() {
  updateSearch();
  suggestions.show();
}

input.addEventListener("input", (event) => {
  if (!(event instanceof InputEvent && event.isComposing)) updateWhileTyping();
});
input.addEventListener("compositionend", updateWhileTyping);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  suggestions.hide();
  updateSearch();
});

clearButton.addEventListener("click", () => {
  input.value = "";
  suggestions.hide();
  input.focus();
  updateSearch();
});

for (const button of examples.querySelectorAll<HTMLButtonElement>("button[data-query]")) {
  button.addEventListener("click", () => {
    input.value = button.dataset.query ?? "";
    suggestions.hide();
    input.focus();
    updateSearch();
  });
}

updateSearch();
