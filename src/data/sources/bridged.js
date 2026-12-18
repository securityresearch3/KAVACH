// Real sources. These run in Electron's MAIN process, not here in the window:
// they need secrets (Telegram bot token, API keys) and network access that a
// web page should never hold. The window asks for their items through the
// preload bridge:  window.kavach.fetchSource(sourceId, params) -> RawItem[]
//
// Until that bridge exists, each source simply returns nothing, so the
// dashboard keeps working on sample data. To switch one on, implement it in
// src/main/sources.js and set `enabled: true` below.

function bridged(id, name, description) {
  return {
    id,
    name,
    description,
    enabled: false,
    async fetchRaw(params) {
      const bridge = typeof window !== 'undefined' ? window.kavach : undefined;
      if (!bridge?.fetchSource) return [];
      return bridge.fetchSource(id, params);
    },
  };
}

// 1. Instagram reels you forward to the Kavach Telegram channel or bot.
//    Main process: read new channel posts with the Telegram Bot API, download
//    the reel, transcribe the Marathi/Hindi audio, then return one RawItem per reel.
export const telegramSource = bridged(
  'telegram',
  'Telegram (shared Instagram reels)',
  'Reels forwarded to the Kavach Telegram channel',
);

// 2. Local newspapers on the web (Lokmat, Divya Marathi, Sakal, Deshdoot ...).
//    Main process: read their RSS feeds or city pages and return one RawItem per article.
export const webNewsSource = bridged('web-news', 'Local newspapers (web)', 'Marathi and city news sites');

// 3. National newspapers that offer a free API or RSS (The Hindu, Times of
//    India, Indian Express ...). Main process: query by city name and return RawItems.
export const newsApiSource = bridged('news-api', 'National newspapers (API/RSS)', 'The Hindu, Times of India and others');
