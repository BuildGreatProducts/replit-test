import OpenAI from "openai";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_KEY || "your-openai-key-here"
});

export interface SummarizedArticle {
  title: string;
  summary: string;
  keyPoints: string[];
  category: string;
}

export class OpenAIService {
  async summarizeArticles(articles: Array<{ title: string; content: string; url: string }>): Promise<{
    podcastScript: string;
    episodeTitle: string;
    episodeDescription: string;
    summaries: SummarizedArticle[];
  }> {
    try {
      // First, summarize individual articles
      const summaries: SummarizedArticle[] = [];
      
      for (const article of articles.slice(0, 10)) { // Limit to top 10 articles
        const summary = await this.summarizeIndividualArticle(article);
        if (summary) {
          summaries.push(summary);
        }
      }

      // Then create the podcast script
      const scriptPrompt = `
        Create a 10-minute podcast script from these news summaries. The script should:
        - Have a professional, engaging tone suitable for AI text-to-speech
        - Include smooth transitions between topics
        - Be approximately 1,500-1,800 words (for 10 minutes of speech)
        - Start with a brief introduction and end with a conclusion
        - Group related stories together
        - Include the current date: ${new Date().toLocaleDateString()}
        
        News summaries:
        ${summaries.map((s, i) => `${i + 1}. ${s.title}\n   ${s.summary}\n   Key points: ${s.keyPoints.join(', ')}`).join('\n\n')}
        
        Please respond with JSON in this format:
        {
          "podcastScript": "The complete podcast script text",
          "episodeTitle": "Daily News Digest - [Date]",
          "episodeDescription": "Brief description of today's top stories"
        }
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: "You are a professional podcast script writer. Create engaging, informative content suitable for AI text-to-speech conversion."
          },
          {
            role: "user",
            content: scriptPrompt
          }
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 3000,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');

      return {
        podcastScript: result.podcastScript || '',
        episodeTitle: result.episodeTitle || `Daily News Digest - ${new Date().toLocaleDateString()}`,
        episodeDescription: result.episodeDescription || 'Today\'s top news stories summarized.',
        summaries
      };

    } catch (error) {
      console.error('Error in OpenAI summarization:', error);
      throw new Error(`Failed to summarize articles: ${error}`);
    }
  }

  private async summarizeIndividualArticle(article: { title: string; content: string; url: string }): Promise<SummarizedArticle | null> {
    try {
      const prompt = `
        Summarize this news article in a concise, informative way:
        
        Title: ${article.title}
        Content: ${article.content.slice(0, 2000)} // Limit content length
        
        Please respond with JSON in this format:
        {
          "title": "Article title",
          "summary": "2-3 sentence summary",
          "keyPoints": ["key point 1", "key point 2", "key point 3"],
          "category": "category (e.g., Technology, Politics, Business, etc.)"
        }
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: "You are a news analyst. Summarize articles concisely and extract key information."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 500,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        title: result.title || article.title,
        summary: result.summary || '',
        keyPoints: result.keyPoints || [],
        category: result.category || 'General'
      };

    } catch (error) {
      console.error('Error summarizing individual article:', error);
      return null;
    }
  }
}

export const openaiService = new OpenAIService();
