// Uncropped QA composites (05A): panels laid side by side at a common height on a dark matte,
// with the canvas sized from the decoded PNG sizes so no column or panel is ever sliced off.

/** PNG width / height straight from the IHDR chunk (bytes 16..23). */
export const pngSize = (b) => ({ w: b.readUInt32BE(16), h: b.readUInt32BE(20) });

/** Canvas = sum of scaled panel widths + (n - 1) gaps + outer padding; height = common height. */
export async function stitch(browser, bufs, path, height = 900) {
  const PAD = 16;
  const widths = bufs.map((b) => {
    const { w, h } = pngSize(b);
    return Math.round((w * height) / h);
  });
  const width = widths.reduce((a, w) => a + w, 0) + (bufs.length - 1) * PAD + 2 * PAD;
  const tab = await browser.newPage({ deviceScaleFactor: 1 });
  try {
    await tab.setViewportSize({ width, height: height + 2 * PAD });
    const imgs = bufs.map(
      (b, i) =>
        `<img src="data:image/png;base64,${b.toString('base64')}" style="height:${height}px;width:${widths[i]}px;flex:none">`,
    );
    await tab.setContent(
      `<body style="margin:0;padding:${PAD}px;display:flex;gap:${PAD}px;width:max-content;background:#0b0c10">${imgs.join('')}</body>`,
    );
    await tab.waitForFunction(() => [...document.images].every((i) => i.complete));
    const box = await tab.locator('body').boundingBox();
    if (Math.ceil(box.width) > width + 1) {
      throw new Error(`stitch ${path}: content ${box.width}px wider than canvas ${width}px`);
    }
    await tab.screenshot({ path, clip: { x: 0, y: 0, width, height: height + 2 * PAD } });
    return { width, panels: bufs.length };
  } finally {
    await tab.close();
  }
}

/** Element screenshot with breathing room (page coordinates, so off-screen parts are included). */
export async function shotAround(page, locator, pad = 24) {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  if (!b) return page.screenshot();
  const scroll = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }));
  const dims = await page.evaluate(() => ({
    w: document.documentElement.scrollWidth,
    h: document.documentElement.scrollHeight,
  }));
  const x = Math.max(0, b.x + scroll.x - pad);
  const y = Math.max(0, b.y + scroll.y - pad);
  return page.screenshot({
    fullPage: true,
    clip: {
      x,
      y,
      width: Math.min(dims.w - x, b.width + 2 * pad),
      height: Math.min(dims.h - y, b.height + 2 * pad),
    },
  });
}

/** 05A DNA Studio gate: untruncated LIVE BOOK PREVIEW prose + preset subtitles on all 3 tabs. */
export async function dnaTruncationGate(page, ok, fail) {
  const prose = await page
    .locator('[data-testid^="dna-preview-prose-"]')
    .evaluateAll((ns) =>
      ns.filter((n) => n.scrollHeight > n.clientHeight + 1).map((n) => n.dataset.testid),
    );
  if (!prose.length) ok('LIVE BOOK PREVIEW prose untruncated (Dark + Light)');
  else fail(`LIVE BOOK PREVIEW prose truncated: ${prose.join(', ')}`);
  const cutSubs = [];
  for (const tab of ['core', 'grounded', 'genre']) {
    await page.getByTestId(`dna-cat-${tab}`).click();
    await page.waitForTimeout(300);
    const cut = await page
      .locator('[data-testid^="dna-sub-"]')
      .evaluateAll((ns) =>
        ns
          .filter((n) => n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1)
          .map((n) => n.dataset.testid),
      );
    cutSubs.push(...cut.map((id) => `${tab}/${id}`));
  }
  if (!cutSubs.length) ok('0 truncated preset subtitles across Core / Genre / Grounded at 390 dp');
  else fail(`truncated preset subtitles: ${cutSubs.join(', ')}`);
}
