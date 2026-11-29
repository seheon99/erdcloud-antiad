const expandedWidths = new WeakMap();

function expandCanvas() {
  const canvas = document.getElementById("erdCanvas");
  if (!(canvas instanceof HTMLCanvasElement) || canvas.width === expandedWidths.get(canvas)) {
    return;
  }

  canvas.width += 360;
  expandedWidths.set(canvas, canvas.width);
}

new MutationObserver(expandCanvas).observe(document, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["id", "width"],
});
expandCanvas();
