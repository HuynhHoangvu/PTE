import {
  Controller, Post, Get, Param, Body, ParseUUIDPipe,
  UseGuards, Request, UploadedFile, UseInterceptors,
  Response, NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { AttemptsService } from './attempts.service';
import { SubmitSpeakingDto, SubmitTextDto } from './attempts.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@ApiTags('Attempts')
@Controller('attempts')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AttemptsController {
  constructor(private attemptsService: AttemptsService) {}

  @Post('speaking')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('audio'))
  submitSpeaking(@Request() req, @UploadedFile() file: Express.Multer.File, @Body() body: SubmitSpeakingDto) {
    const audioBuffer = file?.buffer?.length ? file.buffer : body.audioBase64 ? Buffer.from(body.audioBase64, 'base64') : undefined;
    return this.attemptsService.submitSpeaking({ ...body, userId: req.user.userId, audioBuffer });
  }

  @Post('text')
  submitText(@Request() req, @Body() body: SubmitTextDto) {
    return this.attemptsService.submitText({ ...body, userId: req.user.userId });
  }

  /** Scores a saved answer that failed or is waiting for a credit. */
  @Post(':id/score')
  rescore(@Param('id', ParseUUIDPipe) id: string, @Request() req) {
    return this.attemptsService.rescore(id, { userId: req.user.userId });
  }

  // Poll for score result
  @Get(':id/score')
  pollScore(@Param('id') id: string, @Request() req) {
    return this.attemptsService.pollScore(id, req.user.userId);
  }

  // Get attempts for a specific question
  @Get('question/:questionId')
  getByQuestion(@Param('questionId') questionId: string, @Request() req) {
    return this.attemptsService.getAttemptsByQuestion(questionId, req.user.userId);
  }

  @Get(':id')
  getAttempt(@Param('id') id: string, @Request() req) {
    return this.attemptsService.getAttempt(id, req.user.userId);
  }

  // Get audio data from database
  @Get(':id/audio')
  async getAudio(@Param('id') id: string, @Request() req, @Response() res) {
    const audioData = await this.attemptsService.getAttemptAudio(id, req.user.userId);
    if (!audioData) {
      throw new NotFoundException('Audio not found');
    }
    res.type('audio/webm');
    res.send(audioData);
  }
}
