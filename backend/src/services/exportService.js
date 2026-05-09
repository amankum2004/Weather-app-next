const { Parser } = require('json2csv');
const xml2js = require('xml2js');
const PDFDocument = require('pdfkit');

function toJSON(records) {
  return JSON.stringify(records, null, 2);
}

function toCSV(records) {
  if (!records.length) return '';
  const flat = records.map((r) => {
    const weather = JSON.parse(r.weather_data);
    return {
      id: r.id,
      location: r.location,
      location_resolved: r.location_resolved,
      lat: r.lat,
      lon: r.lon,
      date_from: r.date_from,
      date_to: r.date_to,
      notes: r.notes,
      created_at: r.created_at,
      avg_temp: weather.results?.[0]?.temp ?? '',
      description: weather.results?.[0]?.description ?? '',
    };
  });
  const parser = new Parser();
  return parser.parse(flat);
}

async function toXML(records) {
  const builder = new xml2js.Builder({ rootName: 'WeatherQueries' });
  const data = records.map((r) => ({
    query: {
      id: r.id,
      location: r.location,
      location_resolved: r.location_resolved,
      lat: r.lat,
      lon: r.lon,
      date_from: r.date_from,
      date_to: r.date_to,
      notes: r.notes,
      created_at: r.created_at,
      weather_data: r.weather_data,
    },
  }));
  return builder.buildObject({ query: data.map((d) => d.query) });
}

function toMarkdown(records) {
  let md = '# Weather Query Records\n\n';
  for (const r of records) {
    const weather = JSON.parse(r.weather_data);
    md += `## Record #${r.id}: ${r.location_resolved || r.location}\n`;
    md += `- **Date Range:** ${r.date_from} to ${r.date_to}\n`;
    md += `- **Coordinates:** ${r.lat}, ${r.lon}\n`;
    if (r.notes) md += `- **Notes:** ${r.notes}\n`;
    md += `- **Created:** ${r.created_at}\n`;
    if (weather.results?.length) {
      md += `\n### Forecast\n`;
      md += `| Date | Temp (°F) | Description | Humidity |\n`;
      md += `|------|-----------|-------------|----------|\n`;
      for (const day of weather.results) {
        md += `| ${day.date} | ${day.temp} | ${day.description} | ${day.humidity}% |\n`;
      }
    }
    md += '\n---\n\n';
  }
  return md;
}

function toPDF(records, res) {
  const doc = new PDFDocument({ margin: 40 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="weather_records.pdf"');
  doc.pipe(res);

  doc.fontSize(18).text('Weather Query Records', { align: 'center' });
  doc.moveDown();

  for (const r of records) {
    const weather = JSON.parse(r.weather_data);
    doc.fontSize(13).text(`#${r.id} - ${r.location_resolved || r.location}`, { underline: true });
    doc.fontSize(10)
      .text(`Date Range: ${r.date_from} to ${r.date_to}`)
      .text(`Coordinates: ${r.lat}, ${r.lon}`)
      .text(`Created: ${r.created_at}`);
    if (r.notes) doc.text(`Notes: ${r.notes}`);

    if (weather.results?.length) {
      doc.moveDown(0.5).text('Forecast:', { bold: true });
      for (const day of weather.results) {
        doc.text(`  ${day.date}: ${day.temp}°F, ${day.description}, Humidity: ${day.humidity}%`);
      }
    }
    doc.moveDown();
  }

  doc.end();
}

module.exports = { toJSON, toCSV, toXML, toMarkdown, toPDF };
