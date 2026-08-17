import { config } from '../config/index.js';
import { logger } from '../utils/index.js';

/** Returns { articleCount, summary } or null if unavailable. */
export async function getNewsContext(district, disasterType) {
  if (!config.newsApiKey || !district) return null;

  try {
    const query = encodeURIComponent(`${district} ${disasterType.replace('_', ' ')}`);
    const url = `https://newsapi.org/v2/everything?q=${query}&language=en&sortBy=publishedAt&pageSize=5&apiKey=${config.newsApiKey}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`NewsAPI responded ${res.status}`);
    const data = await res.json();
    const articles = data.articles || [];
    if (articles.length === 0) {
      return { articleCount: 0, summary: `No recent news coverage found for ${district}.` };
    }
    // Paraphrase, don't quote — titles only, in our own summarizing sentence.
    const topics = articles.slice(0, 3).map((a) => a.title).filter(Boolean);
    return {
      articleCount: articles.length,
      summary: `${articles.length} recent article(s) found for ${district}, covering: ${topics.join(' | ')}`,
    };
  } catch (err) {
    logger.warn('NewsAPI call failed:', err.message);
    return null;
  }
}
