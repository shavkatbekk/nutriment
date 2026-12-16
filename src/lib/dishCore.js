// Pure functions (no DOM, no network) so they can be tested in Node.
// 1) preprocessRGBA: the same preprocessing the model was trained/evaluated with:
//    resize the SHORT side to 256 (bilinear with antialiasing, like PIL), centre-crop 224, normalise.
// 2) logitsToPrediction: temperature softmax, top-3, confidence threshold, palov family mass, calorie range.

export function roundHalfEven(x) {
  const f = Math.floor(x);
  const d = x - f;
  if (d < 0.5) return f;
  if (d > 0.5) return f + 1;
  return f % 2 === 0 ? f : f + 1;
}

// PIL-style triangle (bilinear) filter coefficients with support scaled for down-sampling.
function coeffs(inSize, outSize) {
  const scale = inSize / outSize;
  const filterScale = Math.max(scale, 1.0);
  const support = filterScale;
  const ss = 1.0 / filterScale;
  const bounds = new Int32Array(outSize * 2);
  const weights = [];
  for (let xx = 0; xx < outSize; xx++) {
    const center = (xx + 0.5) * scale;
    let xmin = Math.floor(center - support + 0.5);
    if (xmin < 0) xmin = 0;
    let xmax = Math.floor(center + support + 0.5);
    if (xmax > inSize) xmax = inSize;
    xmax -= xmin;
    const w = new Float64Array(xmax);
    let tot = 0;
    for (let x = 0; x < xmax; x++) {
      const a = Math.abs((x + xmin - center + 0.5) * ss);
      const v = a < 1 ? 1 - a : 0;
      w[x] = v;
      tot += v;
    }
    if (tot !== 0) for (let x = 0; x < xmax; x++) w[x] /= tot;
    bounds[2 * xx] = xmin;
    bounds[2 * xx + 1] = xmax;
    weights.push(w);
  }
  return { bounds, weights };
}

const clamp8 = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));

// rgba: Uint8(Clamped)Array with 4 bytes per pixel. Returns Uint8Array RGB (3 bytes per pixel), size dw x dh.
export function resizeRGB(rgba, sw, sh, dw, dh) {
  const hc = coeffs(sw, dw);
  const tmp = new Uint8Array(dw * sh * 3);                 // horizontal pass first, then vertical (same order as PIL)
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < dw; x++) {
      const xmin = hc.bounds[2 * x], n = hc.bounds[2 * x + 1], w = hc.weights[x];
      let r = 0, g = 0, b = 0;
      for (let k = 0; k < n; k++) {
        const i = (y * sw + xmin + k) * 4;
        r += rgba[i] * w[k]; g += rgba[i + 1] * w[k]; b += rgba[i + 2] * w[k];
      }
      const o = (y * dw + x) * 3;
      tmp[o] = clamp8(r); tmp[o + 1] = clamp8(g); tmp[o + 2] = clamp8(b);
    }
  }
  const vc = coeffs(sh, dh);
  const out = new Uint8Array(dw * dh * 3);
  for (let y = 0; y < dh; y++) {
    const ymin = vc.bounds[2 * y], n = vc.bounds[2 * y + 1], w = vc.weights[y];
    for (let x = 0; x < dw; x++) {
      let r = 0, g = 0, b = 0;
      for (let k = 0; k < n; k++) {
        const i = ((ymin + k) * dw + x) * 3;
        r += tmp[i] * w[k]; g += tmp[i + 1] * w[k]; b += tmp[i + 2] * w[k];
      }
      const o = (y * dw + x) * 3;
      out[o] = clamp8(r); out[o + 1] = clamp8(g); out[o + 2] = clamp8(b);
    }
  }
  return out;
}

export function preprocessRGBA(rgba, w, h, mean, std, size = 224, shortSide = 256) {
  let nw, nh;
  if (w <= h) { nw = shortSide; nh = Math.trunc((shortSide * h) / w); }
  else { nh = shortSide; nw = Math.trunc((shortSide * w) / h); }
  const rgb = resizeRGB(rgba, w, h, nw, nh);
  const left = roundHalfEven((nw - size) / 2), top = roundHalfEven((nh - size) / 2);
  const out = new Float32Array(3 * size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = ((top + y) * nw + (left + x)) * 3;
      for (let c = 0; c < 3; c++) out[c * size * size + y * size + x] = (rgb[i + c] / 255 - mean[c]) / std[c];
    }
  }
  return out;
}

export function logitsToPrediction(logits, cfg, nutrition) {
  const names = cfg.class_names;
  const z = Array.from(logits, (v) => v / cfg.temperature);
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  const p = e.map((v) => v / s);
  const order = p.map((v, i) => i).sort((a, b) => p[b] - p[a]).slice(0, 3);
  const best = names[order[0]];
  const palov = names.reduce((acc, n, i) => acc + (n.includes("Palov") || n.includes("Oshi Sofi") ? p[i] : 0), 0);
  const nut = nutrition?.dishes?.[best];
  return {
    model: cfg.model || "uzbeknet-vit-b16",
    threshold: cfg.threshold,
    confident: p[order[0]] >= cfg.threshold,
    top3: order.map((i) => ({ name: names[i], p: Math.round(p[i] * 1e4) / 1e4 })),
    palov_mass: Math.round(palov * 1e4) / 1e4,
    kcal_low: nut ? nut.kcal_low : null,
    kcal_high: nut ? nut.kcal_high : null,
    serving: nut ? nut.serving : null,
  };
}
