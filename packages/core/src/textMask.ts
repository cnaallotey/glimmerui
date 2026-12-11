interface Size {
  w: number;
  h: number;
  scale: number;
}

/**
 * Draws text as a white-on-black mask that lines up with the real text in
 * `textElement`: in its font, at its position. Without one, it draws at the top
 * left in the container's font.
 */
export function createTextMask(container: HTMLElement, textElement?: HTMLElement) {
  const canvas = document.createElement("canvas");
  return {
    draw(text: string, { w, h, scale }: Size): HTMLCanvasElement {
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext("2d")!;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);

      const style = getComputedStyle(textElement ?? container);
      const fontSize = parseFloat(style.fontSize) || 16;
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      // Place the baseline the way CSS does: the font's ascent plus descent is
      // centered in each line, with the leftover line height split above and below.
      const metrics = ctx.measureText("Mg");
      const ascent = metrics.fontBoundingBoxAscent ?? fontSize * 0.8;
      const descent = metrics.fontBoundingBoxDescent ?? fontSize * 0.2;
      const lineHeight =
        style.lineHeight === "normal" ? ascent + descent : parseFloat(style.lineHeight) || fontSize * 1.2;
      const baseline = (lineHeight - (ascent + descent)) / 2 + ascent;
      if ("letterSpacing" in ctx) {
        (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
          style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
      }
      ctx.fillStyle = "#fff";
      ctx.textBaseline = "alphabetic";

      let originX = 0;
      let firstBaseline = baseline;
      if (textElement) {
        const box = container.getBoundingClientRect();
        originX = textElement.getBoundingClientRect().left - box.left;
        // Measure the real first baseline: a zero-height inline block sits on it.
        const marker = document.createElement("span");
        marker.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
        textElement.insertBefore(marker, textElement.firstChild);
        firstBaseline = marker.getBoundingClientRect().top - box.top;
        marker.remove();
      }
      text.split("\n").forEach((line, i) => {
        ctx.fillText(line, originX, firstBaseline + i * lineHeight);
      });
      return canvas;
    },
  };
}
