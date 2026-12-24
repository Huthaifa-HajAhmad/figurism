/** Old programs on Windows in Western Europe save text like this. In UTF-8, their letters such as "ü" are not valid. */
const OLD_WINDOWS = 'windows-1252';

/** Reads the bytes of a file, up to a limit. */
export function readBytes(file: File, limit: number): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file.slice(0, limit));
  });
}

function isUtf8(bytes: Uint8Array, isCut: boolean): boolean {
  try {
    // "stream" accepts that the last letter is not complete.
    new TextDecoder('utf-8', { fatal: true }).decode(bytes, { stream: isCut });
    return true;
  } catch {
    return false;
  }
}

/**
 * Finds how a text file stores its letters. UTF-16 files start with a mark, and everything that is not valid UTF-8 is older.
 * `isCut` says that these bytes are only the first part of the file.
 */
export function findEncoding(buffer: ArrayBuffer, isCut: boolean): string {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return 'utf-16le';
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return 'utf-16be';
  return isUtf8(bytes, isCut) ? 'utf-8' : OLD_WINDOWS;
}
