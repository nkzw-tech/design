// Run on a fresh Playwright page after opening a review. Never pick an option or edit notes.
export async function checkOverview(page) {
  await page.locator('.mock-overview, .mock-canvas').first().waitFor();
  if (!(await page.locator('.mock-overview').count())) {
    await page.keyboard.press('o');
  }
  const grid = page.locator('.mock-scroll:has(.mock-overview)');
  await grid.waitFor();
  await grid.evaluate(async (element) => {
    // Allow visibility observers to mount the new thumbnails before sampling the layout.
    const scroll = async (top) => {
      element.scrollTo({ behavior: 'instant', top });
      for (let frame = 0; frame < 3; frame++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    };
    await document.fonts.ready;
    await scroll(element.scrollTop);
    const initial = element.scrollTop;
    const height = element.scrollHeight;
    const end = height - element.clientHeight;
    if (end <= 0) {
      return;
    }
    const steps = Math.min(12, Math.ceil(end / (element.clientHeight * 0.75)));
    try {
      for (let i = 0; i <= steps * 2; i++) {
        const top = Math.round(end * (1 - Math.abs(i - steps) / steps));
        await scroll(top);
        if (Math.abs(element.scrollHeight - height) > 1 || Math.abs(element.scrollTop - top) > 1) {
          throw new Error(
            `Overview moved at ${innerWidth}px wide. Expected scroll position ${top} and height ${height}, got ${element.scrollTop} and ${element.scrollHeight}. Keep fit previews fixed or use thumbnailMode="natural" for text.`,
          );
        }
      }
    } finally {
      element.scrollTo({ behavior: 'instant', top: initial });
    }
  });
}
