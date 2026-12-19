import { Body, Controller, Post } from '@nestjs/common';
import { AiService } from './ai.service';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('draft-request')
  draftRequest(@Body('prompt') prompt: string) {
    return this.aiService.draftServiceRequest(prompt);
  }
    @Post('draft-request-audio')
  draftRequestAudio(
    @Body() body: { audioBase64: string; mimeType?: string },
  ) {
    return this.aiService.draftServiceRequestFromAudio(
      body.audioBase64,
      body.mimeType || 'audio/mp4',
    );
  }
    @Post('draft-quote')
  draftQuote(
    @Body()
    body: {
      title: string;
      description: string;
      subCity?: string;
      budgetHintEtb?: number;
    },
  ) {
    return this.aiService.draftQuotation(body);
  }
    @Post('draft-request-image')
  draftRequestImage(
    @Body() body: { imageBase64: string; mimeType?: string; note?: string },
  ) {
    return this.aiService.draftServiceRequestFromImage(
      body.imageBase64,
      body.mimeType || 'image/jpeg',
      body.note,
    );
  }
    @Post('chat')
  chat(@Body('message') message: string) {
    return this.aiService.chat(message);
  }
}
