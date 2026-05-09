// Returns a Google Maps embed URL and static map URL for a given lat/lon
function getMapData(lat, lon, locationName) {
  const key = process.env.GOOGLE_MAPS_API_KEY;

  const embedUrl = key
    ? `https://www.google.com/maps/embed/v1/place?key=${key}&q=${encodeURIComponent(locationName)}&zoom=10`
    : null;

  const staticMapUrl = key
    ? `https://maps.googleapis.com/maps/api/staticmap?center=${lat},${lon}&zoom=10&size=600x300&markers=color:red%7C${lat},${lon}&key=${key}`
    : null;

  // Fallback: OpenStreetMap embed (no key needed)
  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.5},${lat - 0.5},${lon + 0.5},${lat + 0.5}&layer=mapnik&marker=${lat},${lon}`;

  return {
    embedUrl,
    staticMapUrl,
    osmUrl,
    googleMapsLink: `https://www.google.com/maps?q=${lat},${lon}`,
  };
}

module.exports = { getMapData };
