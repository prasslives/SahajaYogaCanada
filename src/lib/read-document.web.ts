/// <reference lib="dom" />
/**
 * The basic reader, used when Gemini is not available. It picks the words out of
 * a photo or PDF inside the browser, without understanding the layout. The photo reader downloads its language
 * data (a few MB) from jsDelivr the first time.
 */
export const READS_DOCUMENTS: boolean = true;

/** Dark words on a light page, large enough to read. Flyers are often the reverse. */
async function prepare(source: Blob): Promise<HTMLCanvasElement> {
  const picture = await createImageBitmap(source);
  const scale = Math.min(3, Math.max(0.5, 2200 / picture.width));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser could not open the picture.');
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);

  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    const grey = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    data[i] = grey;
    total += grey;
  }
  const dark = total / (data.length / 4) < 128;
  for (let i = 0; i < data.length; i += 4) {
    const grey = dark ? 255 - data[i] : data[i];
    data[i] = grey;
    data[i + 1] = grey;
    data[i + 2] = grey;
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

export async function readPhoto(file: ArrayBuffer): Promise<string> {
  const canvas = await prepare(new Blob([file]));
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    const { data } = await worker.recognize(canvas);
    return data.text;
  } finally {
    await worker.terminate();
  }
}

export async function readPdf(file: ArrayBuffer): Promise<string> {
  const { extractTextItems } = await import('unpdf');
  const { items } = await extractTextItems(new Uint8Array(file));
  const text = items
    .map((page) => {
      // Put the pieces back into lines: same height on the page, left to right.
      const lines: { y: number; size: number; parts: { x: number; str: string }[] }[] = [];
      for (const { str, x, y, height } of page) {
        if (!str.trim()) continue;
        const line = lines.find((l) => Math.abs(l.y - y) < Math.max(l.size, height, 6) * 0.5);
        if (line) line.parts.push({ x, str });
        else lines.push({ y, size: height, parts: [{ x, str }] });
      }
      return lines
        .sort((a, b) => b.y - a.y)
        .map(({ parts }) =>
          parts
            .sort((a, b) => a.x - b.x)
            .map((part) => part.str.trim())
            .join(' '),
        )
        .join('\n');
    })
    .join('\n');
  if (!text.trim()) {
    throw new Error('This PDF is a picture with no words in it. Take a screenshot and choose that.');
  }
  return text;
}
