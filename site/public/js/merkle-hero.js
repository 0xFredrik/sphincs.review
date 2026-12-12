for (const fig of document.querySelectorAll("[data-merkle-hero]")) {
  const button = fig.querySelector("[data-next-leaf]");
  const label = fig.querySelector("[data-leaf]");
  button.hidden = false;
  button.addEventListener("click", () => {
    const leaf = (Number(label.textContent) + 1) % 8;
    label.textContent = String(leaf);
    for (const el of fig.querySelectorAll("[data-level]")) {
      const level = Number(el.dataset.level);
      const index = Number(el.dataset.index);
      const branch = leaf >> level;
      if (el.tagName === "line") el.classList.toggle("fg-edge--on", index === branch);
      else if (level < 3) {
        el.classList.toggle("fg-node--auth", index === (branch ^ 1));
        el.classList.toggle(level ? "fg-node--path" : "fg-node--key", index === branch);
      }
    }
  });
}
