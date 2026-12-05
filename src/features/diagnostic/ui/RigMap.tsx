import type { TrialConfig } from '../model/acoustics';
import { frameShort, sampleLabels, type FrameId, type StrikeId } from '../model/rig';

const scale = (x: number, y: number) => [40 + x * 26, 24 + y * 20] as const;
const frameCorners = {
  left: scale(0, 0), right: scale(10, 6),
} as const;
const strikeAt: Record<StrikeId, readonly [number, number]> = {
  'strike-left': [0, 3], 'strike-right': [10, 3], 'strike-top': [5, 0], 'strike-bottom': [5, 6],
};
const segmentAt: Record<FrameId, readonly [number, number]> = {
  'frame-left': [0, 3], 'frame-right': [10, 3], 'frame-top': [5, 0], 'frame-bottom': [5, 6],
};
const seatX = [2, 4, 6, 8].map((x, index) => ({ x, index }));
const seatGlyphs = ['甲', '乙', '丙', '丁'];

const nearestFrame = (strike: StrikeId): string => ({
  'strike-left': frameShort['frame-left'], 'strike-right': frameShort['frame-right'],
  'strike-top': frameShort['frame-top'], 'strike-bottom': frameShort['frame-bottom'],
})[strike];

export function RigMap({ config }: { config: TrialConfig }) {
  const [left, top] = frameCorners.left;
  const [right, bottom] = frameCorners.right;
  return <div className="rig-map">
    <svg viewBox="0 0 360 200" role="img" aria-label="印框示意：四个座位拾振位与四处敲点">
      <rect x={left} y={top} width={right - left} height={bottom - top} className="rig-frame" />
      <rect x={left + 5} y={top + 5} width={right - left - 10} height={bottom - top - 10} className="rig-frame-inner" />
      {(['frame-left', 'frame-right', 'frame-top', 'frame-bottom'] as FrameId[]).map(id => {
        const [x, y] = scale(segmentAt[id][0], segmentAt[id][1]);
        const label = id === 'frame-left' ? '左框' : id === 'frame-right' ? '右框' : id === 'frame-top' ? '上框' : '下框';
        return <g key={id} className="rig-segment">
          <circle cx={x} cy={y} r={3} />
          <text x={id === 'frame-left' ? x - 8 : id === 'frame-right' ? x + 8 : x}
            y={id === 'frame-top' ? y - 8 : id === 'frame-bottom' ? y + 14 : y + 4}
            textAnchor={id === 'frame-left' ? 'end' : id === 'frame-right' ? 'start' : 'middle'}>{label}</text>
        </g>;
      })}
      {seatX.map((seat, index) => {
        const [x, y] = scale(seat.x, 3);
        const sampled = config.sample === `seat-${index + 1}`;
        return <g key={seat.index} className={'rig-seat' + (sampled ? ' sampled' : '')}>
          <rect x={x - 17} y={y - 17} width={34} height={34} rx={2} />
          <text className="rig-glyph" x={x} y={y + 5} textAnchor="middle">{seatGlyphs[index]}</text>
          <circle className="rig-pickup" cx={x + 10} cy={y + 10} r={sampled ? 4.5 : 3} />
          {sampled && <circle className="rig-ring" cx={x + 10} cy={y + 10} r={8} />}
        </g>;
      })}
      {(Object.keys(strikeAt) as StrikeId[]).map(id => {
        const [x, y] = scale(strikeAt[id][0], strikeAt[id][1]);
        const active = config.strike === id;
        const label = id === 'strike-left' ? '敲左' : id === 'strike-right' ? '敲右' : id === 'strike-top' ? '敲上' : '敲下';
        return <g key={id} className={'rig-strike' + (active ? ' active' : '')}>
          <path d="M0 0 L0 -9 L8 0 Z" transform={`translate(${x} ${y}) rotate(${id === 'strike-left' ? 180 : id === 'strike-right' ? 0 : id === 'strike-top' ? 90 : -90})`} />
          <text x={id === 'strike-left' ? x - 14 : id === 'strike-right' ? x + 14 : x}
            y={id === 'strike-top' ? y - 14 : id === 'strike-bottom' ? y + 20 : y + 4}
            textAnchor={id === 'strike-left' ? 'end' : id === 'strike-right' ? 'start' : 'middle'}>{label}</text>
        </g>;
      })}
      <text className="rig-caption" x={180} y={192} textAnchor="middle">四座拾振 · 四沿敲击 · 框段标于四边</text>
    </svg>
    <p className="rig-legend">{nearestFrame(config.strike)}最近 · {sampleLabels[config.sample]}拾振</p>
  </div>;
}
