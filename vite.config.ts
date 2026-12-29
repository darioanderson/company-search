import { defineConfig } from "vite";

export default defineConfig(({ mode }) => {
  if (mode === "search-library") {
    return {
      build: {
        outDir: "dist-search",
        lib: {
          entry: "src/search/index.ts",
          formats: ["es"],
          fileName: "company-search",
        },
      },
    };
  }

  return { base: "./" };
});
