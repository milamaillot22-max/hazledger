/**
 * Minimal ZIP writer (stored, no compression), streamed one file at a time so
 * a large export never sits in memory. PDFs and images are already
 * compressed, so storing them costs little. Names are UTF-8 (flag bit 11).
 * Limits: under 65,535 files and 4 GB in total (no ZIP64), far above a
 * clinic's records. Unit-tested in tests/export.test.ts.
 */

export type ZipEntry = { name: string; data: Uint8Array; modified?: Date };

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function dosDateTime(d: Date) {
  const year = Math.max(1980, d.getUTCFullYear());
  const time = (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | Math.floor(d.getUTCSeconds() / 2);
  const date = ((year - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate();
  return { time, date };
}

const MAX_SIZE = 0xffffffff;

/** Streams a ZIP archive of the entries, in order. */
export function zipStream(entries: AsyncIterable<ZipEntry> | Iterable<ZipEntry>): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const central: Uint8Array[] = [];
  let offset = 0;
  let count = 0;
  const iterator = (Symbol.asyncIterator in entries ? entries[Symbol.asyncIterator]() : (entries as Iterable<ZipEntry>)[Symbol.iterator]()) as
    | AsyncIterator<ZipEntry>
    | Iterator<ZipEntry>;
  let finished = false;

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (finished) return;
      const next = await iterator.next();
      if (next.done) {
        const dirSize = central.reduce((n, c) => n + c.length, 0);
        for (const c of central) controller.enqueue(c);
        const end = new Uint8Array(22);
        const v = new DataView(end.buffer);
        v.setUint32(0, 0x06054b50, true);
        v.setUint16(8, count, true);
        v.setUint16(10, count, true);
        v.setUint32(12, dirSize, true);
        v.setUint32(16, offset, true);
        controller.enqueue(end);
        finished = true;
        controller.close();
        return;
      }
      const { name, data, modified = new Date() } = next.value;
      if (count >= 0xffff || data.length >= MAX_SIZE || offset + data.length >= MAX_SIZE) {
        controller.error(new Error("Archive too large"));
        return;
      }
      const nameBytes = encoder.encode(name);
      const crc = crc32(data);
      const { time, date } = dosDateTime(modified);

      const local = new Uint8Array(30 + nameBytes.length);
      const l = new DataView(local.buffer);
      l.setUint32(0, 0x04034b50, true);
      l.setUint16(4, 20, true); // version needed
      l.setUint16(6, 0x0800, true); // UTF-8 names
      l.setUint16(8, 0, true); // stored
      l.setUint16(10, time, true);
      l.setUint16(12, date, true);
      l.setUint32(14, crc, true);
      l.setUint32(18, data.length, true);
      l.setUint32(22, data.length, true);
      l.setUint16(26, nameBytes.length, true);
      local.set(nameBytes, 30);

      const dir = new Uint8Array(46 + nameBytes.length);
      const c = new DataView(dir.buffer);
      c.setUint32(0, 0x02014b50, true);
      c.setUint16(4, 20, true); // version made by
      c.setUint16(6, 20, true);
      c.setUint16(8, 0x0800, true);
      c.setUint16(10, 0, true);
      c.setUint16(12, time, true);
      c.setUint16(14, date, true);
      c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true);
      c.setUint32(24, data.length, true);
      c.setUint16(28, nameBytes.length, true);
      c.setUint32(42, offset, true);
      dir.set(nameBytes, 46);
      central.push(dir);

      controller.enqueue(local);
      controller.enqueue(data);
      offset += local.length + data.length;
      count++;
    },
  });
}
