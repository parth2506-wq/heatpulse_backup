import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const formatDateTime = (date) => {
  return new Intl.DateTimeFormat('en-IN', {
    year: 'numeric', month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
    timeZone: 'Asia/Kolkata'
  }).format(date);
};

export default async function exportPdfReport(reportData) {
  const doc = new jsPDF();
  const pageHeight = doc.internal.pageSize.height || doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.width || doc.internal.pageSize.getWidth();

  // Colors
  const colors = {
    teal: [13, 148, 136],     // #0D9488
    red: [239, 68, 68],       // #ef4444
    orange: [249, 115, 22],   // #f97316
    green: [22, 163, 74],     // #16a34a
    text: [30, 41, 59],       // slate-800
    muted: [100, 116, 139]    // slate-500
  };

  const addFooter = (doc) => {
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(...colors.muted);
      
      const footerY = pageHeight - 10;
      doc.text('Heat-Pulse AI — Confidential', 14, footerY);
      doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, footerY, { align: 'center' });
      doc.text('Municipal Authority — Amravati', pageWidth - 14, footerY, { align: 'right' });
    }
  };

  // --- PAGE 1: Executive Summary ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...colors.teal);
  doc.text('Heat-Pulse AI — Executive Report', 14, 22);

  doc.setFontSize(14);
  doc.setTextColor(...colors.text);
  doc.text('Urban Heat Island Monitoring — Amravati City', 14, 30);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(...colors.muted);
  doc.text(`Generated: ${formatDateTime(reportData.generatedAt || new Date())} IST`, 14, 38);

  // 2x2 KPI Grid
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...colors.text);
  doc.text('City KPIs', 14, 55);

  const kpiData = [
    [
      { content: 'City Avg Temp', styles: { fontStyle: 'bold' } },
      { content: `${reportData.cityAvgTemp}°C (${reportData.tempDelta > 0 ? '+' : ''}${reportData.tempDelta})` },
    ],
    [
      { content: 'Active Hotspots', styles: { fontStyle: 'bold' } },
      { content: `${reportData.activeHotspots} zones critical` },
    ],
    [
      { content: 'Sensors Online', styles: { fontStyle: 'bold' } },
      { content: `${reportData.sensorsOnline.online}/${reportData.sensorsOnline.total}` },
    ],
    [
      { content: 'Heat Risk Score', styles: { fontStyle: 'bold' } },
      { content: `${reportData.heatRiskScore}/100` },
    ]
  ];

  autoTable(doc, {
    startY: 60,
    body: kpiData,
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 12, cellPadding: 6 },
    columnStyles: {
      0: { fillColor: [240, 253, 250], textColor: colors.teal, cellWidth: 70 },
      1: { textColor: colors.text }
    },
    margin: { left: 14, right: 14 }
  });

  // --- PAGE 2: Zone Sensor Readings ---
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...colors.teal);
  doc.text('Zone Sensor Readings', 14, 22);

  const zones = [...(reportData.zones || [])].sort((a, b) => b.temp - a.temp);
  
  const zoneRows = zones.length > 0 ? zones.map(z => [
    z.name || `Zone ${z.id}`,
    `${z.temp.toFixed(1)}°C`,
    `${Math.round(z.humidity)}%`,
    `${Math.round(z.lux)} lx`,
    `${Math.round(z.risk)}/100`,
    z.status
  ]) : [['No data available', '', '', '', '', '']];

  autoTable(doc, {
    startY: 30,
    head: [['Zone', 'Temp (°C)', 'Humidity (%)', 'Light (lx)', 'Risk Score', 'Status']],
    body: zoneRows,
    theme: 'striped',
    headStyles: { fillColor: colors.teal, textColor: 255, fontStyle: 'bold', font: 'helvetica' },
    styles: { font: 'helvetica', fontSize: 11 },
    alternateRowStyles: { fillColor: [240, 253, 250] },
    margin: { left: 14, right: 14 },
    didParseCell: function(data) {
      if (data.section === 'body' && data.column.index === 5) {
        const status = data.cell.raw;
        if (status === 'CRITICAL' || status === 'HOTSPOT') data.cell.styles.textColor = colors.red;
        else if (status === 'WARNING') data.cell.styles.textColor = colors.orange;
        else if (status === 'NORMAL') data.cell.styles.textColor = colors.green;
      }
    }
  });

  // --- PAGE 3: Alerts & Recommendations ---
  doc.addPage();
  
  // Alerts
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...colors.teal);
  doc.text('Active Alerts', 14, 22);

  const alerts = reportData.alerts || [];
  const alertRows = alerts.length > 0 ? alerts.map(a => [
    a.details || a.type || 'Alert',
    a.zone || 'City Wide',
    a.severity,
    a.time || '-'
  ]) : [['No data available', '', '', '']];

  autoTable(doc, {
    startY: 30,
    head: [['Details', 'Zone', 'Severity', 'Triggered At']],
    body: alertRows,
    theme: 'striped',
    headStyles: { fillColor: colors.teal, textColor: 255, fontStyle: 'bold', font: 'helvetica' },
    styles: { font: 'helvetica', fontSize: 11 },
    alternateRowStyles: { fillColor: [240, 253, 250] },
    margin: { left: 14, right: 14 },
    didParseCell: function(data) {
      if (data.section === 'body' && data.column.index === 2) {
        const severity = data.cell.raw;
        if (severity === 'CRITICAL') data.cell.styles.textColor = colors.red;
        else if (severity === 'WARNING') data.cell.styles.textColor = colors.orange;
        else data.cell.styles.textColor = colors.green;
      }
    }
  });

  // Recommendations
  let nextY = doc.lastAutoTable.finalY + 15;
  if (nextY > pageHeight - 40) {
    doc.addPage();
    nextY = 22;
  }
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...colors.teal);
  doc.text('AI Recommendations', 14, nextY);

  const recs = reportData.recommendations || [];
  const recRows = recs.length > 0 ? recs.map(r => [
    r.priority,
    r.title || r.recommendation,
    r.desc || '-'
  ]) : [['No data available', '', '']];

  autoTable(doc, {
    startY: nextY + 8,
    head: [['Priority', 'Recommendation', 'Description']],
    body: recRows,
    theme: 'striped',
    headStyles: { fillColor: colors.teal, textColor: 255, fontStyle: 'bold', font: 'helvetica' },
    styles: { font: 'helvetica', fontSize: 11 },
    alternateRowStyles: { fillColor: [240, 253, 250] },
    margin: { left: 14, right: 14 },
    didParseCell: function(data) {
      if (data.section === 'body' && data.column.index === 0) {
        const priority = data.cell.raw;
        if (priority === 'CRITICAL') data.cell.styles.textColor = colors.red;
        else if (priority === 'HIGH') data.cell.styles.textColor = colors.orange;
        else if (priority === 'MEDIUM') data.cell.styles.textColor = colors.teal;
      }
    }
  });

  // Add Footers
  addFooter(doc);

  // Download
  const dateStr = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
  doc.save(`HeatPulse_Report_${dateStr}.pdf`);
}
