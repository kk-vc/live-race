import { SILKS_COLORS } from './palette';

// 仮想解像度(16:9)。実キャンバスへはレターボックスでフィットさせる
export const VW = 1280;
export const VH = 720;

/** 出走表オーバーレイの共通描画。人数に応じて列数とフォントを自動調整(最大100名) */
export function drawEntryList(g: CanvasRenderingContext2D, names: string[], title: string): void {
  const n = names.length;
  g.fillStyle = 'rgba(10,12,24,0.82)';
  g.fillRect(0, 0, VW, VH);
  g.fillStyle = '#ffb300';
  g.font = 'bold 44px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillText(title, VW / 2, 42);

  const cols = n <= 8 ? 1 : n <= 16 ? 2 : n <= 36 ? 3 : n <= 64 ? 4 : 5;
  const rows = Math.ceil(n / cols);
  const rowH = Math.min(48, 540 / rows);
  const fontSize = Math.min(26, Math.max(10, rowH * 0.55));
  const colW = Math.min(380, (VW - 120) / cols);
  const left = VW / 2 - (colW * cols) / 2;
  g.font = `bold ${fontSize}px sans-serif`;
  for (let i = 0; i < n; i++) {
    const col = Math.floor(i / rows);
    const row = i % rows;
    const x = left + col * colW + 20;
    const y = 130 + row * rowH;
    g.fillStyle = SILKS_COLORS[i % SILKS_COLORS.length];
    g.fillRect(x, y, rowH * 0.55, rowH * 0.55);
    g.fillStyle = '#fff';
    g.textAlign = 'left';
    g.fillText(`${i + 1}  ${names[i]}`, x + rowH * 0.75, y, colW - rowH);
  }
  g.textAlign = 'start';
}

/** 観客席ストリップ(ドット人混み)を作る共通ヘルパー */
export function buildCrowdStrip(baseColor = '#5a5a6e'): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 36;
  const g = c.getContext('2d')!;
  g.fillStyle = baseColor;
  g.fillRect(0, 0, c.width, c.height);
  const colors = ['#d9c2a0', '#c2657a', '#7ab0d4', '#e0d77a', '#9fd47a', '#b08bd4'];
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    g.fillRect(Math.floor(Math.random() * 320) * 2, Math.floor(Math.random() * 18) * 2, 2, 2);
  }
  return c;
}

/** 文字パターンからドット絵スプライトを描く共通ヘルパー */
export function renderPattern(pattern: string[], palette: Record<string, string>): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(...pattern.map((r) => r.length));
  c.height = pattern.length;
  const g = c.getContext('2d')!;
  pattern.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]];
      if (!color) continue;
      g.fillStyle = color;
      g.fillRect(x, y, 1, 1);
    }
  });
  return c;
}
