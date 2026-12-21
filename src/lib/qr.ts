/**
 * Pure TypeScript ISO/IEC 18004 QR Code Generator (Byte mode, ECC Level M, Versions 1..10).
 * Zero external runtime dependencies — safe for SSR, Edge, and React Client Islands.
 * Supports up to 213 UTF-8 bytes (ideal for verification URLs & registration passes).
 */

interface VersionSpec {
  version: number;
  size: number;
  totalDataCodewords: number;
  ecPerBlock: number;
  blocks: Array<[count: number, dataWords: number]>;
  align: number[];
}

// ISO/IEC 18004 Table 9 — Error Correction Level M (Versions 1..10)
const VERSION_SPECS: VersionSpec[] = [
  { version: 1, size: 21, totalDataCodewords: 16, ecPerBlock: 10, blocks: [[1, 16]], align: [] },
  { version: 2, size: 25, totalDataCodewords: 28, ecPerBlock: 16, blocks: [[1, 28]], align: [6, 18] },
  { version: 3, size: 29, totalDataCodewords: 44, ecPerBlock: 26, blocks: [[1, 44]], align: [6, 22] },
  { version: 4, size: 33, totalDataCodewords: 64, ecPerBlock: 18, blocks: [[2, 32]], align: [6, 26] },
  { version: 5, size: 37, totalDataCodewords: 86, ecPerBlock: 24, blocks: [[2, 43]], align: [6, 30] },
  { version: 6, size: 41, totalDataCodewords: 108, ecPerBlock: 16, blocks: [[4, 27]], align: [6, 34] },
  { version: 7, size: 45, totalDataCodewords: 124, ecPerBlock: 18, blocks: [[4, 31]], align: [6, 22, 38] },
  { version: 8, size: 49, totalDataCodewords: 154, ecPerBlock: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
  { version: 9, size: 53, totalDataCodewords: 182, ecPerBlock: 22, blocks: [[3, 36], [2, 37]], align: [6, 26, 46] },
  { version: 10, size: 57, totalDataCodewords: 216, ecPerBlock: 26, blocks: [[4, 43], [1, 44]], align: [6, 28, 50] },
];

// Exact 15-bit BCH format info strings for ECC Level M (00) + Masks 0..7 (XOR 0x5412)
const FORMAT_BITS_M = [
  0x5412, // mask 0
  0x5125, // mask 1
  0x5e7c, // mask 2
  0x5b4b, // mask 3
  0x45f9, // mask 4
  0x40ce, // mask 5
  0x4f97, // mask 6
  0x4aa0, // mask 7
];

// Exact 18-bit BCH version info strings for Versions 7..10
const VERSION_BITS: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

// GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return res;
}

function selectVersion(byteLen: number): VersionSpec {
  for (const spec of VERSION_SPECS) {
    const countBits = spec.version >= 10 ? 16 : 8;
    const totalBitsNeeded = 4 + countBits + byteLen * 8;
    if (totalBitsNeeded <= spec.totalDataCodewords * 8) {
      return spec;
    }
  }
  throw new Error('QR payload too long (max 213 bytes)');
}

function encodeDataCodewords(bytes: Uint8Array, spec: VersionSpec): Uint8Array {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // Mode indicator: 0100 (Byte mode)
  pushBits(0b0100, 4);
  // Character count indicator
  pushBits(bytes.length, spec.version >= 10 ? 16 : 8);
  // Payload bytes
  for (const b of bytes) {
    pushBits(b, 8);
  }

  const maxBits = spec.totalDataCodewords * 8;
  // Terminator (up to 4 zero bits)
  const term = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < term; i++) bits.push(0);
  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  const out = new Uint8Array(spec.totalDataCodewords);
  let idx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    out[idx++] = byte;
  }

  const padBytes = [0xec, 0x11];
  let p = 0;
  while (idx < out.length) {
    out[idx++] = padBytes[p++ & 1];
  }
  return out;
}

function interleaveCodewords(data: Uint8Array, spec: VersionSpec): Uint8Array {
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;

  for (const [count, len] of spec.blocks) {
    for (let i = 0; i < count; i++) {
      const slice = data.subarray(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeRemainder(slice, spec.ecPerBlock));
    }
  }

  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  const totalLen = data.length + ecBlocks.length * spec.ecPerBlock;
  const result = new Uint8Array(totalLen);
  let k = 0;

  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) result[k++] = blk[i];
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      result[k++] = ec[i];
    }
  }
  return result;
}

function maskBit(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function evaluatePenalty(mat: Uint8Array[], size: number): number {
  let penalty = 0;

  // Rule 1: 5+ same-color modules in a row or column
  for (let r = 0; r < size; r++) {
    let runColor = mat[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (mat[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = mat[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = mat[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (mat[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = mat[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 same-color blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = mat[r][c];
      if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 3: Finder-like 1:1:3:1:1 with 4 light modules on either side
  const isPatA = (arr: number[], i: number) =>
    arr[i] === 1 &&
    arr[i + 1] === 0 &&
    arr[i + 2] === 1 &&
    arr[i + 3] === 1 &&
    arr[i + 4] === 1 &&
    arr[i + 5] === 0 &&
    arr[i + 6] === 1 &&
    arr[i + 7] === 0 &&
    arr[i + 8] === 0 &&
    arr[i + 9] === 0 &&
    arr[i + 10] === 0;
  const isPatB = (arr: number[], i: number) =>
    arr[i] === 0 &&
    arr[i + 1] === 0 &&
    arr[i + 2] === 0 &&
    arr[i + 3] === 0 &&
    arr[i + 4] === 1 &&
    arr[i + 5] === 0 &&
    arr[i + 6] === 1 &&
    arr[i + 7] === 1 &&
    arr[i + 8] === 1 &&
    arr[i + 9] === 0 &&
    arr[i + 10] === 1;

  const line = new Array<number>(size);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) line[c] = mat[r][c];
    for (let c = 0; c <= size - 11; c++) {
      if (isPatA(line, c) || isPatB(line, c)) penalty += 40;
    }
  }
  for (let c = 0; c < size; c++) {
    for (let r = 0; r < size; r++) line[r] = mat[r][c];
    for (let r = 0; r <= size - 11; r++) {
      if (isPatA(line, r) || isPatB(line, r)) penalty += 40;
    }
  }

  // Rule 4: Balance of dark modules
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) dark += mat[r][c];
  }
  const pct = (dark * 100) / (size * size);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  penalty += k * 10;

  return penalty;
}

function buildMatrix(spec: VersionSpec, codewords: Uint8Array): boolean[][] {
  const size = spec.size;
  const base: Uint8Array[] = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunc: Uint8Array[] = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    base[r][c] = dark ? 1 : 0;
    isFunc[r][c] = 1;
  };

  // Finder patterns + separators
  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inBorder = dr === -1 || dr === 7 || dc === -1 || dc === 7;
        const dark =
          !inBorder &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(r, c, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns (skip only the 3 finder-pattern corners)
  for (const ar of spec.align) {
    for (const ac of spec.align) {
      if ((ar <= 8 && ac <= 8) || (ar <= 8 && ac >= size - 8) || (ar >= size - 8 && ac <= 8)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(ar + dr, ac + dc, dark);
        }
      }
    }
  }

  // Reserve format info areas & dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      isFunc[8][i] = 1;
      isFunc[i][8] = 1;
    }
  }
  for (let i = size - 8; i < size; i++) {
    isFunc[8][i] = 1;
    isFunc[i][8] = 1;
  }
  setFunc(size - 8, 8, true);

  // Version info areas (Version 7..10)
  const vBits = VERSION_BITS[spec.version];
  if (vBits !== undefined) {
    for (let i = 0; i < 18; i++) {
      const dark = ((vBits >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(a, b, dark);
      setFunc(b, a, dark);
    }
  }

  // Place data bits in upward/downward 2-column zigzag
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = right - dc;
        if (isFunc[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        base[r][c] = bit;
      }
    }
  }

  // Try all 8 masks and pick the lowest penalty
  let bestMask = 0;
  let bestPenalty = Number.POSITIVE_INFINITY;
  let bestMat: Uint8Array[] = base;

  const applyFormat = (mat: Uint8Array[], mask: number) => {
    const f = FORMAT_BITS_M[mask];
    const bitAt = (i: number) => (f >>> i) & 1;
    // Top-left horizontal & vertical
    for (let i = 0; i <= 5; i++) mat[8][i] = bitAt(14 - i);
    mat[8][7] = bitAt(8);
    mat[8][8] = bitAt(7);
    mat[7][8] = bitAt(6);
    for (let i = 9; i < 15; i++) mat[14 - i][8] = bitAt(14 - i);
    // Top-right & bottom-left (ISO/IEC 18004 Fig. 25)
    for (let i = 0; i < 8; i++) mat[8][size - 1 - i] = bitAt(i);
    for (let i = 0; i < 7; i++) mat[size - 1 - i][8] = bitAt(14 - i);
  };

  for (let mask = 0; mask < 8; mask++) {
    const cand = base.map((row) => new Uint8Array(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && maskBit(mask, r, c)) {
          cand[r][c] ^= 1;
        }
      }
    }
    applyFormat(cand, mask);
    const p = evaluatePenalty(cand, size);
    if (p < bestPenalty) {
      bestPenalty = p;
      bestMask = mask;
      bestMat = cand;
    }
  }

  void bestMask;
  return bestMat.map((row) => Array.from(row, (v) => v === 1));
}

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const spec = selectVersion(bytes.length);
  const data = encodeDataCodewords(bytes, spec);
  const interleaved = interleaveCodewords(data, spec);
  return buildMatrix(spec, interleaved);
}

export function qrMatrixToSvgPath(matrix: boolean[][], quietZone = 2): { viewBox: string; path: string } {
  const n = matrix.length;
  const total = n + quietZone * 2;
  const parts: string[] = [];
  for (let r = 0; r < n; r++) {
    const row = matrix[r];
    for (let c = 0; c < n; c++) {
      if (row[c]) {
        parts.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`);
      }
    }
  }
  return {
    viewBox: `0 0 ${total} ${total}`,
    path: parts.join(''),
  };
}
