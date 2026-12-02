export interface ColorReadRow {
  pipeline: 'color_read' | 'color_retry' | 'color_128';
  tint: string;
  hueKey: 'blue' | 'purple' | 'green' | 'pink';
  canvasWidthPx: 100 | 140 | 200;
  packets: number;
  correct: number;
  wrong: number;
}

export const COLOR_EXPERIMENT_ROWS: ColorReadRow[] = [
  // color_read.csv
  { pipeline: 'color_read', tint: '#1980da', hueKey: 'blue', canvasWidthPx: 100, packets: 9, correct: 1, wrong: 0 },
  { pipeline: 'color_read', tint: '#1980da', hueKey: 'blue', canvasWidthPx: 140, packets: 9, correct: 6, wrong: 0 },
  { pipeline: 'color_read', tint: '#1980da', hueKey: 'blue', canvasWidthPx: 200, packets: 9, correct: 9, wrong: 0 },
  { pipeline: 'color_read', tint: '#913fc0', hueKey: 'purple', canvasWidthPx: 100, packets: 9, correct: 3, wrong: 0 },
  { pipeline: 'color_read', tint: '#913fc0', hueKey: 'purple', canvasWidthPx: 140, packets: 9, correct: 6, wrong: 0 },
  { pipeline: 'color_read', tint: '#913fc0', hueKey: 'purple', canvasWidthPx: 200, packets: 9, correct: 9, wrong: 0 },
  { pipeline: 'color_read', tint: '#087a51', hueKey: 'green', canvasWidthPx: 100, packets: 9, correct: 2, wrong: 0 },
  { pipeline: 'color_read', tint: '#087a51', hueKey: 'green', canvasWidthPx: 140, packets: 9, correct: 6, wrong: 0 },
  { pipeline: 'color_read', tint: '#087a51', hueKey: 'green', canvasWidthPx: 200, packets: 9, correct: 8, wrong: 0 },
  { pipeline: 'color_read', tint: '#edabcf', hueKey: 'pink', canvasWidthPx: 100, packets: 9, correct: 1, wrong: 0 },
  { pipeline: 'color_read', tint: '#edabcf', hueKey: 'pink', canvasWidthPx: 140, packets: 9, correct: 6, wrong: 0 },
  { pipeline: 'color_read', tint: '#edabcf', hueKey: 'pink', canvasWidthPx: 200, packets: 9, correct: 8, wrong: 0 },

  // color_retry.csv
  { pipeline: 'color_retry', tint: '#1980da', hueKey: 'blue', canvasWidthPx: 100, packets: 9, correct: 5, wrong: 0 },
  { pipeline: 'color_retry', tint: '#1980da', hueKey: 'blue', canvasWidthPx: 140, packets: 9, correct: 9, wrong: 0 },
  { pipeline: 'color_retry', tint: '#1980da', hueKey: 'blue', canvasWidthPx: 200, packets: 9, correct: 9, wrong: 0 },
  { pipeline: 'color_retry', tint: '#913fc0', hueKey: 'purple', canvasWidthPx: 100, packets: 9, correct: 3, wrong: 0 },
  { pipeline: 'color_retry', tint: '#913fc0', hueKey: 'purple', canvasWidthPx: 140, packets: 9, correct: 8, wrong: 0 },
  { pipeline: 'color_retry', tint: '#913fc0', hueKey: 'purple', canvasWidthPx: 200, packets: 9, correct: 9, wrong: 0 },
  { pipeline: 'color_retry', tint: '#087a51', hueKey: 'green', canvasWidthPx: 100, packets: 9, correct: 3, wrong: 0 },
  { pipeline: 'color_retry', tint: '#087a51', hueKey: 'green', canvasWidthPx: 140, packets: 9, correct: 8, wrong: 0 },
  { pipeline: 'color_retry', tint: '#087a51', hueKey: 'green', canvasWidthPx: 200, packets: 9, correct: 9, wrong: 0 },
  { pipeline: 'color_retry', tint: '#edabcf', hueKey: 'pink', canvasWidthPx: 100, packets: 9, correct: 4, wrong: 0 },
  { pipeline: 'color_retry', tint: '#edabcf', hueKey: 'pink', canvasWidthPx: 140, packets: 9, correct: 7, wrong: 0 },
  { pipeline: 'color_retry', tint: '#edabcf', hueKey: 'pink', canvasWidthPx: 200, packets: 9, correct: 8, wrong: 0 },

  // color_128.csv
  { pipeline: 'color_128', tint: '#1980da', hueKey: 'blue', canvasWidthPx: 100, packets: 9, correct: 3, wrong: 0 },
  { pipeline: 'color_128', tint: '#1980da', hueKey: 'blue', canvasWidthPx: 140, packets: 9, correct: 9, wrong: 0 },
  { pipeline: 'color_128', tint: '#1980da', hueKey: 'blue', canvasWidthPx: 200, packets: 9, correct: 9, wrong: 0 },
  { pipeline: 'color_128', tint: '#913fc0', hueKey: 'purple', canvasWidthPx: 100, packets: 9, correct: 3, wrong: 0 },
  { pipeline: 'color_128', tint: '#913fc0', hueKey: 'purple', canvasWidthPx: 140, packets: 9, correct: 7, wrong: 0 },
  { pipeline: 'color_128', tint: '#913fc0', hueKey: 'purple', canvasWidthPx: 200, packets: 9, correct: 9, wrong: 0 },
  { pipeline: 'color_128', tint: '#087a51', hueKey: 'green', canvasWidthPx: 100, packets: 9, correct: 3, wrong: 0 },
  { pipeline: 'color_128', tint: '#087a51', hueKey: 'green', canvasWidthPx: 140, packets: 9, correct: 7, wrong: 0 },
  { pipeline: 'color_128', tint: '#087a51', hueKey: 'green', canvasWidthPx: 200, packets: 9, correct: 9, wrong: 0 },
  { pipeline: 'color_128', tint: '#edabcf', hueKey: 'pink', canvasWidthPx: 100, packets: 9, correct: 3, wrong: 0 },
  { pipeline: 'color_128', tint: '#edabcf', hueKey: 'pink', canvasWidthPx: 140, packets: 9, correct: 7, wrong: 0 },
  { pipeline: 'color_128', tint: '#edabcf', hueKey: 'pink', canvasWidthPx: 200, packets: 9, correct: 8, wrong: 0 },
];

export interface PacketLossRow {
  bytes: 4 | 27 | 32;
  loss: 0 | 0.05 | 0.15;
  channel: 'independent' | 'burst';
  repair: boolean;
  medianS: number;
  p95S: number;
  completedBy10sPct: number;
}

export const PACKET_LOSS_ROWS: PacketLossRow[] = [
  { bytes: 4, loss: 0, channel: 'independent', repair: false, medianS: 2.01, p95S: 2.14, completedBy10sPct: 100.0 },
  { bytes: 4, loss: 0, channel: 'independent', repair: true, medianS: 2.21, p95S: 2.38, completedBy10sPct: 100.0 },
  { bytes: 4, loss: 0.05, channel: 'independent', repair: false, medianS: 2.07, p95S: 4.11, completedBy10sPct: 100.0 },
  { bytes: 4, loss: 0.05, channel: 'independent', repair: true, medianS: 2.26, p95S: 2.62, completedBy10sPct: 100.0 },
  { bytes: 4, loss: 0.15, channel: 'independent', repair: false, medianS: 3.14, p95S: 6.05, completedBy10sPct: 99.8 },
  { bytes: 4, loss: 0.15, channel: 'independent', repair: true, medianS: 2.41, p95S: 4.62, completedBy10sPct: 100.0 },
  { bytes: 4, loss: 0.15, channel: 'burst', repair: false, medianS: 2.13, p95S: 5.73, completedBy10sPct: 99.9 },
  { bytes: 4, loss: 0.15, channel: 'burst', repair: true, medianS: 2.34, p95S: 5.18, completedBy10sPct: 99.8 },

  { bytes: 27, loss: 0, channel: 'independent', repair: false, medianS: 8.5, p95S: 8.63, completedBy10sPct: 100.0 },
  { bytes: 27, loss: 0, channel: 'independent', repair: true, medianS: 9.67, p95S: 9.82, completedBy10sPct: 100.0 },
  { bytes: 27, loss: 0.05, channel: 'independent', repair: false, medianS: 13.65, p95S: 19.66, completedBy10sPct: 27.1 },
  { bytes: 27, loss: 0.05, channel: 'independent', repair: true, medianS: 9.75, p95S: 17.05, completedBy10sPct: 76.3 },
  { bytes: 27, loss: 0.15, channel: 'independent', repair: false, medianS: 17.31, p95S: 30.35, completedBy10sPct: 1.5 },
  { bytes: 27, loss: 0.15, channel: 'independent', repair: true, medianS: 15.32, p95S: 20.07, completedBy10sPct: 19.2 },
  { bytes: 27, loss: 0.15, channel: 'burst', repair: false, medianS: 16.11, p95S: 28.31, completedBy10sPct: 14.6 },
  { bytes: 27, loss: 0.15, channel: 'burst', repair: true, medianS: 16.44, p95S: 28.37, completedBy10sPct: 21.1 },

  { bytes: 32, loss: 0, channel: 'independent', repair: false, medianS: 9.94, p95S: 10.07, completedBy10sPct: 70.8 },
  { bytes: 32, loss: 0, channel: 'independent', repair: true, medianS: 11.35, p95S: 11.5, completedBy10sPct: 0.0 },
  { bytes: 32, loss: 0.05, channel: 'independent', repair: false, medianS: 16.49, p95S: 23.93, completedBy10sPct: 12.7 },
  { bytes: 32, loss: 0.05, channel: 'independent', repair: true, medianS: 11.44, p95S: 20.39, completedBy10sPct: 0.0 },
  { bytes: 32, loss: 0.15, channel: 'independent', repair: false, medianS: 21.83, p95S: 36.92, completedBy10sPct: 0.2 },
  { bytes: 32, loss: 0.15, channel: 'independent', repair: true, medianS: 18.89, p95S: 23.46, completedBy10sPct: 0.0 },
  { bytes: 32, loss: 0.15, channel: 'burst', repair: false, medianS: 19.39, p95S: 35.6, completedBy10sPct: 5.4 },
  { bytes: 32, loss: 0.15, channel: 'burst', repair: true, medianS: 19.96, p95S: 33.81, completedBy10sPct: 0.0 },
];

export const REPRODUCE_COMMANDS = `python -m pip install ./python Pillow
python -m playwright install chromium
python -I python/verify.py
python3 paper/research/packet_loss.py`;
