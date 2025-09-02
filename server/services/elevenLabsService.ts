import fs from 'fs';
import path from 'path';

export class ElevenLabsService {
  private apiKey: string;
  private baseUrl = 'https://api.elevenlabs.io/v1';

  constructor() {
    this.apiKey = process.env.ELEVENLABS_API_KEY || '';
    if (!this.apiKey) {
      console.error('ELEVENLABS_API_KEY is not set');
    }
  }

  async generateSpeech(text: string, voiceId: string = 'pNInz6obpgDQGcFmaJgB'): Promise<string> {
    try {
      console.log(`Generating speech for ${text.length} characters using voice ${voiceId}...`);
      
      if (!this.apiKey) {
        throw new Error('ElevenLabs API key is not configured');
      }
      
      if (!text || text.length < 10) {
        throw new Error('Text is too short for speech generation');
      }
      const response = await fetch(`${this.baseUrl}/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': this.apiKey,
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_monolingual_v1',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.5,
            style: 0.0,
            use_speaker_boost: true
          }
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('ElevenLabs API Error:', {
          status: response.status,
          statusText: response.statusText,
          body: errorText
        });
        throw new Error(`ElevenLabs API error: ${response.status} ${response.statusText} - ${errorText}`);
      }
      
      console.log('✓ Received audio response from ElevenLabs');

      // Save the audio file
      const audioBuffer = await response.arrayBuffer();
      const fileName = `podcast_${Date.now()}.mp3`;
      const filePath = path.join(process.cwd(), 'public', 'audio', fileName);
      
      // Ensure directory exists
      const audioDir = path.dirname(filePath);
      if (!fs.existsSync(audioDir)) {
        fs.mkdirSync(audioDir, { recursive: true });
      }

      fs.writeFileSync(filePath, new Uint8Array(audioBuffer));
      
      console.log(`✓ Audio saved to: ${filePath}`);
      console.log(`✓ Audio file size: ${audioBuffer.byteLength} bytes`);
      
      return `/audio/${fileName}`;
    } catch (error) {
      console.error('Error generating speech:', error);
      throw new Error(`Failed to generate speech: ${error}`);
    }
  }

  getVoiceIdByType(voiceType: string): string {
    const voiceMap: Record<string, string> = {
      'professional_male': 'pNInz6obpgDQGcFmaJgB',
      'professional_female': 'EXAVITQu4vr4xnSDxMaL',
      'casual_male': 'VR6AewLTigWG4xSOukaG',
      'casual_female': 'jsCqWAovK2LkecY7zXl4',
    };

    return voiceMap[voiceType] || voiceMap['professional_male'];
  }

  async getAudioDuration(audioPath: string): Promise<number> {
    // For now, return estimated duration based on text length
    // In a real implementation, you might use a library like 'node-ffmpeg' to get actual duration
    const stats = fs.statSync(path.join(process.cwd(), 'public', audioPath.slice(1)));
    // Rough estimation: 1MB ≈ 60 seconds of speech
    return Math.floor((stats.size / 1024 / 1024) * 60);
  }
}

export const elevenLabsService = new ElevenLabsService();
