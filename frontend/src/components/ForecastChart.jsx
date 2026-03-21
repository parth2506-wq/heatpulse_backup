import { BrainCircuit, Sparkles } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getPredictions } from '../services/api';

const W = 520, H = 200;
const PAD = { top: 16, right: 16, bottom: 32, left: 40 };

const yMin = 20, yMax = 44;
const chartW = W - PAD.left - PAD.right;
const chartH = H - PAD.top - PAD.bottom;

function toX(i, total) { return PAD.left + (i / (total - 1)) * chartW; }
function toY(v) { return PAD.top + chartH - ((v - yMin) / (yMax - yMin)) * chartH; }

function buildPath(data) {
    return data.map((v, i) => `${i === 0 ? 'M' : 'L'}${toX(i, data.length).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
}

function buildArea(data) {
    const linePath = buildPath(data);
    const n = data.length - 1;
    return `${linePath} L${toX(n, data.length).toFixed(1)},${(PAD.top + chartH).toFixed(1)} L${PAD.left.toFixed(1)},${(PAD.top + chartH).toFixed(1)} Z`;
}

// Whether a series should have dashed line and no dots (City Avg)
function isAvgSeries(name) {
    return name.toLowerCase().includes('avg');
}

export default function ForecastChart() {
    const [predData, setPredData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        getPredictions()
            .then(setPredData)
            .catch(err => {
                console.error(err);
                setError(true);
            })
            .finally(() => setLoading(false));
    }, []);

    const xLabels = predData?.labels ?? ['Now', '+1h', '+2h', '+3h', '+4h', '+5h'];
    const series = predData?.series ?? [];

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
            {loading ? (
                <div className="glass-3 shimmer-card" style={{ height: `${H}px`, borderRadius: '8px' }} />
            ) : error ? (
                <div className="glass-red" style={{ height: `${H}px`, borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#f8fafc' }}>
                    <div style={{ marginBottom: '8px', fontWeight: 600 }}>Failed to load forecast data</div>
                    <button onClick={() => window.location.reload()} style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer' }}>Retry</button>
                </div>
            ) : (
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
                            <text key={l} x={toX(i, xLabels.length)} y={H - 4} fontSize="9" fill="#64748b" textAnchor="middle">{l}</text>
                        ))}

                        {/* Area fills and lines */}
                        {series.map((s) => {
                            const avg = isAvgSeries(s.name);
                            return (
                                <g key={s.name}>
                                    {!avg && (
                                        <path d={buildArea(s.data)} fill={s.color} fillOpacity={0.1} />
                                    )}
                                    <path
                                        d={buildPath(s.data)}
                                        fill="none"
                                        stroke={s.color}
                                        strokeWidth={avg ? 1.5 : 2.5}
                                        strokeDasharray={avg ? '5,4' : undefined}
                                    />
                                    {!avg && s.data.map((v, i) => (
                                        <circle
                                            key={i}
                                            cx={toX(i, s.data.length)} cy={toY(v)} r={4}
                                            fill={s.color}
                                            style={{ filter: `drop-shadow(0 0 4px ${s.color})`, cursor: 'pointer' }}
                                        />
                                    ))}
                                </g>
                            );
                        })}
                    </svg>
                </div>
            )}

            {/* Legend */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {series.map(s => {
                    const avg = isAvgSeries(s.name);
                    return (
                        <div key={s.name} style={{
                            display: 'flex', alignItems: 'center', gap: '6px',
                            padding: '4px 10px', borderRadius: '9999px',
                            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                            fontSize: '11px', color: '#94a3b8',
                        }}>
                            {avg
                                ? <svg width="14" height="2"><line x1="0" y1="1" x2="14" y2="1" stroke={s.color} strokeWidth="1.5" strokeDasharray="3,2" /></svg>
                                : <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: s.color }} />
                            }
                            {s.name}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
