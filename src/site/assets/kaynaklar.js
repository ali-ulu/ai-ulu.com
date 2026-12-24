// /kaynaklar/: one-tap copy for each prompt block.
for (const button of document.querySelectorAll("[data-copy]")) {
  button.hidden = false;
  button.addEventListener("click", async () => {
    const text = document.getElementById(button.dataset.copy).textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Kopyalandı";
    } catch {
      button.textContent = "Metni seçip kopyalayın";
    }
  });
}
