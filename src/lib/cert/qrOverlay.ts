import qrcode from 'qrcode-generator';

export interface QrDrawOptions {
  value: string;
  x: number;
  y: number;
  sizePx: number;
  fgColor: string;
  bgColor: string;
}

export function drawVerificationQr(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  options: QrDrawOptions
): void {
  const payload = options.value.trim() || 'https://certart.sagarithm.me';
  const qr = qrcode(0, 'M');
  qr.addData(payload, 'Byte');
  qr.make();

  const modules = qr.getModuleCount();
  const quiet = 2;
  const totalCells = modules + quiet * 2;
  const size = Math.max(36, options.sizePx);
  const cell = size / totalCells;
  const left = options.x - size / 2;
  const top = options.y - size / 2;

  ctx.save();
  ctx.fillStyle = options.bgColor;
  const radius = Math.max(4, size * 0.06);
  ctx.beginPath();
  ctx.roundRect(left, top, size, size, radius);
  ctx.fill();

  ctx.fillStyle = options.fgColor;
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (qr.isDark(r, c)) {
        const px = left + (c + quiet) * cell;
        const py = top + (r + quiet) * cell;
        ctx.fillRect(px, py, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }
  ctx.restore();
}
