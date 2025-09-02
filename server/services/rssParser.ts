import Parser from 'rss-parser';
import { type Article, type InsertArticle } from '@shared/schema';

interface RSSItem {
  title?: string;
  content?: string;
  contentSnippet?: string;
  link?: string;
  pubDate?: string;
  creator?: string;
  summary?: string;
  id?: string;
}

export class RSSParserService {
  private parser: Parser<{}, RSSItem>;

  constructor() {
    this.parser = new Parser({
      customFields: {
        item: ['content', 'contentSnippet', 'summary', 'creator']
      }
    });
  }

  async fetchArticlesFromFeed(feedUrl: string, sourceId: string): Promise<InsertArticle[]> {
    try {
      const feed = await this.parser.parseURL(feedUrl);
      const articles: InsertArticle[] = [];

      for (const item of feed.items || []) {
        if (item.title && item.link) {
          const article: InsertArticle = {
            title: item.title,
            description: item.contentSnippet || item.summary || '',
            content: item.content || item.contentSnippet || item.summary || '',
            url: item.link,
            sourceId,
            publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
          };
          articles.push(article);
        }
      }

      return articles;
    } catch (error) {
      console.error(`Error fetching RSS feed ${feedUrl}:`, error);
      throw new Error(`Failed to fetch RSS feed: ${error}`);
    }
  }

  async fetchAllActiveSources(sources: Array<{ id: string; url: string }>): Promise<InsertArticle[]> {
    const allArticles: InsertArticle[] = [];

    for (const source of sources) {
      try {
        const articles = await this.fetchArticlesFromFeed(source.url, source.id);
        allArticles.push(...articles);
      } catch (error) {
        console.error(`Failed to fetch from source ${source.id}:`, error);
        // Continue with other sources even if one fails
      }
    }

    return allArticles;
  }
}

export const rssParser = new RSSParserService();
