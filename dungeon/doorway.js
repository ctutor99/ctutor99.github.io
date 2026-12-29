const spriteSize = 32;

export function readDoorway(image) {
  const canvas = document.createElement('canvas');
  canvas.width = spriteSize;
  canvas.height = spriteSize;
  const context = canvas.getContext('2d');
  context.imageSmoothingEnabled = false;
  context.drawImage(image, 0, 0, spriteSize, spriteSize);
  const pixels = new Uint32Array(context.getImageData(0, 0, spriteSize, spriteSize).data.buffer);

  return {
    pixels,
    columns: findSpans(pixels, 1, spriteSize),
    rows: findSpans(pixels, spriteSize, 1),
  };
}

function findSpans(pixels, stride, step) {
  const spans = [];
  let first = 0;
  for (let next = 1; next < spriteSize; next++) {
    let offset = 0;
    while (offset < spriteSize && pixels[first * stride + offset * step] === pixels[next * stride + offset * step]) {
      offset++;
    }
    if (offset === spriteSize) continue;
    spans.push(next - first);
    first = next;
  }
  spans.push(spriteSize - first);
  return spans;
}

function stretchAxis(spans, size) {
  const lineCount = spans.filter((span) => span === 1).length;
  if (size < spriteSize || lineCount === spriteSize) {
    return Uint8Array.from({ length: size }, (_, index) => Math.floor(index * spriteSize / size));
  }

  // Keep each single-pixel mortar line the same width. Repeated brick and opening pixels absorb the remainder.
  const lineWidth = Math.round(size / spriteSize);
  const fillSize = size - lineCount * lineWidth;
  const sourceFillSize = spriteSize - lineCount;
  const samples = new Uint8Array(size);
  let mortar = 0;
  let fill = 0;
  let source = 0;
  let edge = 0;
  for (const span of spans) {
    if (span === 1) mortar += lineWidth;
    else fill += span;
    const end = mortar + Math.round(fill * fillSize / sourceFillSize);
    samples.fill(source, edge, end);
    edge = end;
    source += span;
  }
  return samples;
}

export function resizeDoorway(doorway, size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  const output = context.createImageData(size, size);
  const pixels = new Uint32Array(output.data.buffer);
  const columns = stretchAxis(doorway.columns, size);
  const rows = stretchAxis(doorway.rows, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      pixels[y * size + x] = doorway.pixels[rows[y] * spriteSize + columns[x]];
    }
  }
  context.putImageData(output, 0, 0);
  return canvas;
}
