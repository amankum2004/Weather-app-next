const axios = require('axios');

async function searchVideos(location) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return { items: [], error: 'YouTube API key not configured' };

  try {
    const res = await axios.get('https://www.googleapis.com/youtube/v3/search', {
      params: {
        part: 'snippet',
        q: `${location} travel weather`,
        type: 'video',
        maxResults: 4,
        key,
      },
    });
    return { items: res.data.items || [] };
  } catch (err) {
    return { items: [], error: err.response?.data?.error?.message || err.message };
  }
}

module.exports = { searchVideos };
