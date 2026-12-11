// Draw once at texture creation. Subpixel hardware then uses the renderer's mipmaps as the aisle recedes.
export function metal(ctx, x, y, width, height, top, bottom) {
  const finish = ctx.createLinearGradient(0, y, 0, y + height);
  finish.addColorStop(0, top);
  finish.addColorStop(1, bottom);
  ctx.fillStyle = finish;
  ctx.fillRect(x, y, width, height);
}

export function screw(ctx, x, y, radius) {
  ctx.fillStyle = "#142027";
  ctx.beginPath(); ctx.arc(x, y + .5, radius + 1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#97a4a5";
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#323e42"; ctx.lineWidth = Math.max(1, radius * .45);
  ctx.beginPath(); ctx.moveTo(x - radius * .55, y + radius * .5);
  ctx.lineTo(x + radius * .55, y - radius * .5); ctx.stroke();
}

let grille;
export function vent(ctx, x, y, width, height) {
  if (!grille) {
    grille = document.createElement("canvas");
    grille.width = 12; grille.height = 10;
    const tile = grille.getContext("2d");
    tile.fillStyle = "#424e50"; tile.fillRect(0, 0, 12, 10);
    for (const [cx, cy] of [[3, 2.5], [9, 7.5]]) {
      tile.fillStyle = "#9ea8a350"; tile.fillRect(cx - 2, cy - 1, 4, 4);
      tile.fillStyle = "#10191c"; tile.beginPath(); tile.ellipse(cx, cy, 2.6, 2, 0, 0, Math.PI * 2); tile.fill();
    }
  }
  ctx.fillStyle = "#172023"; ctx.fillRect(x - 1, y - 1, width + 2, height + 2);
  ctx.fillStyle = ctx.createPattern(grille, "repeat"); ctx.fillRect(x, y, width, height);
}

function carrier(ctx, x, y, width, height, occupied) {
  metal(ctx, x, y, width - 2, height, "#929d99", "#28363a");
  ctx.fillStyle = "#0c161a"; ctx.fillRect(x + 2, y + 2, width - 6, height - 4);
  if (!occupied) {
    vent(ctx, x + 5, y + 5, width - 12, height - 10);
    return;
  }
  metal(ctx, x + 4, y + 3, width - 11, height - 8, "#67757a", "#354349");
  const handle = width * .21;
  ctx.fillStyle = "#162126"; ctx.fillRect(x + 8, y + 6, width - handle - 18, height - 16);
  ctx.fillStyle = "#72827f"; ctx.fillRect(x + 9, y + 7, width - handle - 20, 2);
  metal(ctx, x + width - handle - 8, y + 4, handle, height - 10, "#b1bbaf", "#657574");
  ctx.fillStyle = "#99d2a1"; ctx.fillRect(x + 7, y + height - 7, Math.min(9, width * .14), 2);
}

function jack(ctx, x, y, width, height, connected, jacket) {
  metal(ctx, x, y, width - 2, height, "#bbc3be", "#657174");
  ctx.fillStyle = "#10191c"; ctx.fillRect(x + 3, y + 3, width - 8, height * .63);
  ctx.fillRect(x + width * .28, y + height * .5, width * .36, height * .38);
  ctx.fillStyle = "#bd9d66";
  for (let pin = 0; pin < 8; pin++) ctx.fillRect(x + 5 + pin * (width - 13) / 8, y + 4, 1.2, height * .21);
  if (connected) {
    metal(ctx, x + 4, y + height * .3, width - 10, height * .47, "#becdc6", "#616e70");
    ctx.fillStyle = jacket; ctx.fillRect(x + width * .26, y + height * .48, width * .43, height * .55);
  }
}

// A nominal 400 x 48 chassis can be scaled into a drawer, a background cabinet or an aisle rack.
export function equipment(ctx, x, y, width, height, kind, variant = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(width / 400, height / 48);
  metal(ctx, 0, 0, 400, 48, "#758285", "#29373e");
  ctx.fillStyle = "#142125"; ctx.fillRect(1, 3, 398, 43);
  if (kind === 0) {
    for (let i = 0; i < 8; i++) carrier(ctx, 10 + i * 46, 7, 45, 32, (i + variant) % 7 !== 5);
    vent(ctx, 379, 8, 12, 30);
  } else if (kind === 1) {
    const jacket = variant % 2 ? "#438b9b" : "#b69054";
    for (let i = 0; i < 12; i++) jack(ctx, 10 + i * 26, 8, 26, 23, i === 2 || i === 5, jacket);
    ctx.lineCap = "round";
    for (const [offset, stroke, weight] of [[2,"#0b1519",5],[0,jacket,4],[-.7,"#c0d1c773",1]]) {
      ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.beginPath(); ctx.moveTo(74, 26 + offset);
      ctx.bezierCurveTo(74, 45 + offset, 152, 45 + offset, 152, 26 + offset); ctx.stroke();
    }
    vent(ctx, 329, 8, 62, 30);
  } else {
    vent(ctx, 9, 7, 257, 33);
    for (let i = 0; i < 2; i++) carrier(ctx, 274 + i * 59, 7, 58, 33, true);
  }
  ctx.restore();
}

export function cabinet(ctx, width, height, variant) {
  ctx.save(); ctx.scale(width / 448, height / 848);
  metal(ctx, 0, 0, 448, 848, "#52636b", "#26333a");
  ctx.fillStyle = "#0b141b"; ctx.fillRect(14, 5, 420, 838);
  for (let row = 0; row < 14; row++) {
    const y = 8 + row * 59;
    equipment(ctx, 23, y, 402, 56, (row + variant) % 5 < 2 ? 0 : (row + variant) % 5 === 2 ? 1 : 2, row + variant);
    for (const x of [8, 440]) {
      ctx.fillStyle = "#132029"; ctx.fillRect(x - 2, y + 8, 4, 5);
      screw(ctx, x, y + 27, 2.8);
    }
  }
  ctx.restore();
}
