function savePng(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

export async function downloadReceipt(element: HTMLDivElement) {
  await document.fonts.ready;
  const { toPng } = await import('html-to-image');
  const dataUrl = await toPng(element, {
    pixelRatio: 3,
    cacheBust: true,
    skipFonts: true,
    style: { animation: 'none', transform: 'none' },
  });
  savePng(dataUrl, 'scrollmortem-receipt.png');
}

export async function downloadStoryCard(card: HTMLDivElement, paper: HTMLDivElement) {
  await document.fonts.ready;
  const scale = Math.min(1, 520 / paper.offsetHeight);
  paper.style.transform = `scale(${scale})`;
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

  const { toPng } = await import('html-to-image');
  const dataUrl = await toPng(card, {
    width: 360,
    height: 640,
    pixelRatio: 3,
    cacheBust: true,
    skipFonts: true,
    style: { animation: 'none', position: 'static', left: '0', top: '0', zIndex: '0' },
  });
  savePng(dataUrl, 'scrollmortem-story-9x16.png');
}

export async function copyReceiptImage(element: HTMLDivElement): Promise<boolean> {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) return false;
  await document.fonts.ready;
  const { toBlob } = await import('html-to-image');
  const blobPromise = toBlob(element, {
    pixelRatio: 3,
    cacheBust: true,
    skipFonts: true,
    style: { animation: 'none', transform: 'none' },
  }).then((blob) => {
    if (!blob) throw new Error('Render failed');
    return blob;
  });
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })]);
    return true;
  } catch {
    return false;
  }
}
