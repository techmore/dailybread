const query = new URLSearchParams(location.search);
if (
  (query.get("view") === "scale" && query.has("page")) ||
  (!query.has("view") &&
    [
      "model",
      "automation",
      "cookies",
      "home",
      "phase-one",
      "pan-bread",
    ].includes(query.get("page")))
) {
  import("./main.jsx");
} else import("./bakery.jsx");
