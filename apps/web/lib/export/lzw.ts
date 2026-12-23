const CLEAR_TABLE = 256;
const END_OF_DATA = 257;
const FIRST_FREE_CODE = 258;
/** The table starts again before a code needs more than 12 bits. */
const LAST_CODE = 4094;
const FIRST_WIDTH = 9;

/** Collects codes that are not a whole number of bytes long, the most significant bit first. */
class BitWriter {
  private readonly bytes: Uint8Array<ArrayBuffer>;
  private length = 0;
  private waiting = 0;
  private waitingBits = 0;

  constructor(capacity: number) {
    this.bytes = new Uint8Array(capacity);
  }

  write(code: number, width: number): void {
    this.waiting = (this.waiting << width) | code;
    this.waitingBits += width;
    while (this.waitingBits >= 8) {
      this.waitingBits -= 8;
      this.bytes[this.length++] = this.waiting >>> this.waitingBits;
    }
  }

  finish(): Uint8Array<ArrayBuffer> {
    if (this.waitingBits > 0) this.write(0, 8 - this.waitingBits);
    return this.bytes.slice(0, this.length);
  }
}

/**
 * LZW, the compression without loss that nearly every program can read in a TIFF file.
 * It replaces a sequence of bytes that it has seen before by one code, so white areas become very small.
 */
export function compressLzw(data: Uint8Array): Uint8Array<ArrayBuffer> {
  // In the worst case every byte becomes one code of 12 bits.
  const writer = new BitWriter(data.length * 2 + 16);
  // The code of "a known sequence and one more byte". Zero means: not seen yet.
  const table = new Uint16Array((LAST_CODE + 1) * 256);
  let nextCode = FIRST_FREE_CODE;
  let width = FIRST_WIDTH;

  /** Writes a code. The reader adds one sequence to its table for every code, so the counter must follow. */
  const writeAndCount = (code: number) => {
    writer.write(code, width);
    nextCode++;
    if (nextCode === LAST_CODE) {
      writer.write(CLEAR_TABLE, width);
      table.fill(0);
      nextCode = FIRST_FREE_CODE;
      width = FIRST_WIDTH;
    } else if (nextCode === 1 << width) {
      width++;
    }
  };

  writer.write(CLEAR_TABLE, width);
  if (data.length > 0) {
    let sequence = data[0];
    for (let i = 1; i < data.length; i++) {
      const longer = sequence * 256 + data[i];
      if (table[longer] > 0) {
        sequence = table[longer];
      } else {
        table[longer] = nextCode;
        writeAndCount(sequence);
        sequence = data[i];
      }
    }
    writeAndCount(sequence);
  }
  writer.write(END_OF_DATA, width);
  return writer.finish();
}
