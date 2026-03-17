import { BrainCircuit, Sparkles } from 'lucide-react';

const W = 520, H = 200;
const PAD = { top: 16, right: 16, bottom: 32, left: 40 };

const series = {
    zoneC: {
        color: '#ef4444',
        label: 'Zone C — Hotspot',
        data: [38.4, 39.1, 40.2, 41.0, 40.6, 39.8],
        strokeWidth: 2.5,
        fillOpacity: 0.12,
        showDots: true,
    },
    zoneA: {
        color: '#00C9B1',
        label: 'Zone A — Cool',
        data: [21.3, 21.5, 21.8, 21.6, 21.4, 21.7],
        strokeWidth: 2,
        fillOpacity: 0.08,
        showDots: true,
    },
    avg: {
        color: '#64748b',
        label: 'City Average',
        data: [31.4, 31.8, 32.1, 32.4, 32.2, 31.9],
        strokeWidth: 1.5,
        dash: '5,4',
        fillOpacity: 0,
        showDots: false,
    },
};

const xLabels = ['Now', '+1h', '+2h', '+3h', '+4h', '+5h'];
const yMin = 20, yMax = 44;
const chartW = W - PAD.left - PAD.right;
const chartH = H - PAD.top - PAD.bottom;

function toX(i) { return PAD.left + (i / (xLabels.length - 1)) * chartW; }
function toY(v) { return PAD.top + chartH - ((v - yMin) / (yMax - yMin)) * chartH; }

function buildPath(data) {
    return data.map((v, i) => `${i === 0 ? 'M' : 'L'}${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
}

function buildArea(data, color) {
    const linePath = buildPath(data);
    const n = data.length - 1;
    const area = `${linePath} L${toX(n).toFixed(1)},${(PAD.top + chartH).toFixed(1)} L${PAD.left.toFixed(1)},${(PAD.top + chartH).toFixed(1)} Z`;
    return area;
}

export default function ForecastChart() {
    return (
        <div className="glass-purple shimmer-card card-hover" style={{ borderRadius: '16px', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <BrainCircuit size={18} style={{ color: '#CC66FF' }} />
                    <span style={{ fontSize: '16px', fontWeight: 600 }}>AI Temperature Forecast</span>
                    <span style={{ fontSize: '13px', color: '#64748b' }}>— Next 6 Hours</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '9999px', fontSize: '11px', color: '#CC66FF' }} className="glass-purple">
                    <Sparkles size={12} />
                    <span>Powered by Heat-Pulse AI</span>
                </div>
            </div>

            {/* SVG Chart */}
            <div style={{ position: 'relative' }}>
                <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}>
                    {/* Background grid */}
                    {[0, 0.25, 0.5, 0.75, 1].map(t => {
                        const y = PAD.top + t * chartH;
                        return (
                            <line key={t}
                                x1={PAD.left} y1={y} x2={PAD.left + chartW} y2={y}
                                stroke="rgba(255,255,255,0.04)" strokeDasharray="4,4" />
                        );
                    })}

                    {/* Y axis labels */}
                    {[20, 28, 36, 44].map(v => (
                        <text key={v} x={PAD.left - 6} y={toY(v) + 3.5} fontSize="9" fill="#64748b" textAnchor="end">{v}°</text>
                    ))}

                    {/* X axis labels */}
                    {xLabels.map((l, i) => (
                        <text key={l} x={toX(i)} y={H - 4} fontSize="9" fill="#64748b" textAnchor="middle">{l}</text>
                    ))}

                    {/* Area fills and lines */}
                    {Object.entries(series).map(([key, s]) => (
                        <g key={key}>
                            {s.fillOpacity > 0 && (
                                <path d={buildArea(s.data, s.color)} fill={s.color} fillOpacity={s.fillOpacity} />
                            )}
                            <path
                                d={buildPath(s.data)}
                                fill="none"
                                stroke={s.color}
                                strokeWidth={s.strokeWidth}
                                strokeDasharray={s.dash}
                            />
                            {s.showDots && s.data.map((v, i) => (
                                <circle
                                    key={i}
                                    cx={toX(i)} cy={toY(v)} r={4}
                                    fill={s.color}
                                    style={{ filter: `drop-shadow(0 0 4px ${s.color})`, cursor: 'pointer' }}
                                />
                            ))}
                        </g>
                    ))}
                </svg>
            </div>

            {/* Legend */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {Object.entries(series).map(([key, s]) => (
                    <div key={key} style={{
                        display: 'flex', alignItems: 'center', gap: '6px',
                        padding: '4px 10px', borderRadius: '9999px',
                        background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                        fontSize: '11px', color: '#94a3b8',
                    }}>
                        {s.dash
                            ? <svg width="14" height="2"><line x1="0" y1="1" x2="14" y2="1" stroke={s.color} strokeWidth="1.5" strokeDasharray="3,2" /></svg>
                            : <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: s.color }} />
                        }
                        {s.label}
                    </div>
                ))}
            </div>
        </div>
    );
}
