import OpenAI from "openai";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY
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
      
      console.log(`Processing ${Math.min(articles.length, 5)} articles for summarization`);
      
      for (const article of articles.slice(0, 5)) { // Limit to top 5 articles for 5-minute podcast
        console.log(`Summarizing article: ${article.title}`);
        const summary = await this.summarizeIndividualArticle(article);
        if (summary) {
          summaries.push(summary);
          console.log(`✓ Successfully summarized: ${summary.title}`);
        } else {
          console.log(`✗ Failed to summarize: ${article.title}`);
        }
      }
      
      console.log(`Successfully summarized ${summaries.length} articles`);
      
      if (summaries.length === 0) {
        throw new Error('No articles could be summarized. Check article content and OpenAI API key.');
      }

      // Then create the podcast script
      const scriptPrompt = `
        Create a 5-minute podcast script from these news summaries. The script should:
        - Have a professional, engaging tone suitable for AI text-to-speech
        - Include smooth transitions between topics
        - Be approximately 750-900 words (for 5 minutes of speech)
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

      console.log('Sending script generation request to OpenAI...');
      
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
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
      
      console.log('✓ Received response from OpenAI');

      const content = response.choices[0].message.content;
      if (!content) {
        throw new Error('No content received from OpenAI');
      }
      
      console.log('Parsing OpenAI response...');
      const result = JSON.parse(content);
      
      if (!result.podcastScript || result.podcastScript.length < 100) {
        throw new Error('Invalid podcast script received from OpenAI');
      }
      
      console.log(`✓ Generated podcast script (${result.podcastScript.length} characters)`);
      
      return {
        podcastScript: result.podcastScript,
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
      // Validate article content
      const content = article.content || article.title;
      if (!content || content.length < 50) {
        console.log(`Skipping article with insufficient content: ${article.title}`);
        return null;
      }
      
      const prompt = `
        Summarize this news article in a concise, informative way:
        
        Title: ${article.title}
        Content: ${content.slice(0, 2000)}
        
        Please respond with JSON in this format:
        {
          "title": "Article title",
          "summary": "2-3 sentence summary",
          "keyPoints": ["key point 1", "key point 2", "key point 3"],
          "category": "category (e.g., Technology, Politics, Business, etc.)"
        }
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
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
