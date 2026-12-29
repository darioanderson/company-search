import { createCompanySuggester } from "./search/suggest";

export function attachCompanySuggestions(
  input: HTMLInputElement,
  names: readonly string[],
  applySearch: () => void,
) {
  const suggest = createCompanySuggester(names);
  const entry = input.closest(".search-entry")!;
  const popup = entry.querySelector<HTMLElement>("#company-suggestions")!;
  const options = popup.querySelector(".suggestion-options")!;
  const announcement = entry.querySelector("#suggestions-announcement")!;

  function hide() {
    popup.hidden = true;
    announcement.textContent = "";
  }

  function show() {
    const matches = suggest(input.value);
    if (!matches.length) {
      hide();
      return;
    }

    const buttons = matches.map((name) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = name;
      button.addEventListener("click", () => {
        input.value = name;
        hide();
        input.focus();
        applySearch();
      });
      return button;
    });
    options.replaceChildren(...buttons);
    popup.hidden = false;
    announcement.textContent = `${buttons.length} suggested ${buttons.length === 1 ? "company" : "companies"}.`;
  }

  entry.addEventListener("keydown", (event) => {
    if (!(event instanceof KeyboardEvent) || popup.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      hide();
      input.focus();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

    const buttons = [...options.querySelectorAll("button")];
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0 && document.activeElement !== input) return;
    event.preventDefault();
    if (event.key === "ArrowUp" && index === 0) input.focus();
    else {
      const next = event.key === "ArrowDown" ? index + 1 : index < 0 ? buttons.length - 1 : index - 1;
      buttons[(next + buttons.length) % buttons.length].focus();
    }
  });

  entry.addEventListener("focusout", (event) => {
    if (event instanceof FocusEvent && event.relatedTarget instanceof Node && !entry.contains(event.relatedTarget)) hide();
  });
  document.addEventListener("pointerdown", ({ target }) => {
    if (target instanceof Node && !entry.contains(target)) hide();
  });

  return { show, hide };
}
