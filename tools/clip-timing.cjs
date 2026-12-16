'use strict';
// node tools/clip-timing.cjs path/to/file.frm
// FRM v4 on disk, big endian. Positional reads skip all pixel data.
// https://github.com/rotators/fallout2-docs/blob/master/content/pages/frm.md
const fs = require('node:fs');
const headings = ['NE', 'E', 'SE', 'SW', 'W', 'NW'];
const headerBytes = 62, recordBytes = 12;

function inspect(path) {
  const fd = fs.openSync(path, fs.constants.O_RDONLY | fs.constants.O_NONBLOCK);
  try {
    const file = fs.fstatSync(fd);
    if (!file.isFile()) throw Error('Expected a regular file');
    function read(buffer, position, end) {
      if (position + buffer.length > end ||
          fs.readSync(fd, buffer, 0, buffer.length, position) !== buffer.length) {
        throw Error('Truncated FRM header or frame record');
      }
    }
    const header = Buffer.alloc(headerBytes);
    read(header, 0, file.size);
    const version = header.readUInt32BE(0);
    if (version !== 4) throw Error('Expected FRM version 4');
    const fpsRaw = header.readUInt16BE(4), fpsEffective = fpsRaw || 10;
    const actionFrameRaw = header.readUInt16BE(6);
    const framesPerDirection = header.readUInt16BE(8);
    if (!framesPerDirection) throw Error('Empty frame sequence');
    const payloadBytes = file.size - headerBytes;
    // Some writers record only one direction or the aggregate for a split set.
    // Keep this advisory value, but bound every read by the actual file.
    const declaredBytes = header.readInt32BE(58);
    if (declaredBytes < 0) throw Error('Negative frame area length');

    const offsets = headings.map((_, i) => header.readUInt32BE(34 + 4*i));
    if (offsets.some((offset,i) => i && offset < offsets[i-1])) throw Error('Unordered direction offsets');
    const starts = [...new Set(offsets)];
    if (starts[0] !== 0 || starts.at(-1) >= payloadBytes) throw Error('Invalid direction offset');
    const sequences = new Map(), record = Buffer.alloc(recordBytes);
    for (const [i, start] of starts.entries()) {
      let position = headerBytes + start;
      const end = headerBytes + (starts[i+1] ?? payloadBytes);
      const dx = [], dy = [];
      for (let j = 0; j < framesPerDirection; j++) {
        read(record, position, end);
        const size = record.readUInt32BE(4);
        if (!size || size !== record.readUInt16BE(0) * record.readUInt16BE(2)) {
          throw Error('Invalid frame dimensions or pixel count');
        }
        position += recordBytes + size;
        if (position > end) throw Error('Frame extends past direction boundary');
        dx.push(record.readInt16BE(8));
        dy.push(record.readInt16BE(10));
      }
      if (position !== end) throw Error('Unaccounted bytes in frame area');
      sequences.set(start, {dx, dy});
    }
    const directions = headings.map((heading, i) => {
      const offset = offsets[i], first = offsets.indexOf(offset);
      return {heading, baseX: header.readInt16BE(10+2*i), baseY: header.readInt16BE(22+2*i),
        offset, sharedWith: first === i ? null : headings[first], ...sequences.get(offset)};
    });
    return {version, fpsRaw, fpsEffective, ticksPerFrameMs: Math.floor(1000/fpsEffective),
      actionFrameRaw, framesPerDirection, declaredBytes, payloadBytes, directions};
  } finally {
    fs.closeSync(fd);
  }
}

module.exports = {inspect};
if (require.main === module) {
  try {
    if (process.argv.length !== 3) throw Error('Usage: node tools/clip-timing.cjs path/to/file.frm');
    console.log(JSON.stringify(inspect(process.argv[2]), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
