/**
 * The basic reader, used when Gemini is not available. It only runs in a web
 * browser, so the web build uses `read-document.web.ts` in place of this file.
 */
export const READS_DOCUMENTS: boolean = false;

const message =
  'Copy the words from the flyer and paste them instead.';

export async function readPhoto(_data: ArrayBuffer): Promise<string> {
  throw new Error(message);
}

export async function readPdf(_data: ArrayBuffer): Promise<string> {
  throw new Error(message);
}
