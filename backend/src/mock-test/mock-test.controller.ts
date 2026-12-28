import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { MockResultService } from './mock-result.service';
import { MockProgressDto } from './mock-test.dto';
import { MockTestService } from './mock-test.service';

@ApiTags('Mock Tests')
@Controller('mock-tests')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MockTestController {
  constructor(private mockTests: MockTestService, private results: MockResultService) {}

  @Get()
  findAll() {
    return this.mockTests.findAll();
  }

  @Get('history')
  getHistory(@Request() req) {
    return this.mockTests.getHistory(req.user.userId);
  }

  @Get('attempts/:attemptId')
  getResult(@Param('attemptId', ParseUUIDPipe) id: string, @Request() req) {
    return this.results.get(id, req.user.userId);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.mockTests.findOne(id);
  }

  @Post(':id/start')
  start(@Param('id', ParseUUIDPipe) id: string, @Request() req) {
    return this.mockTests.startAttempt(req.user.userId, id);
  }

  @Patch('attempts/:attemptId/progress')
  saveProgress(@Param('attemptId', ParseUUIDPipe) id: string, @Request() req, @Body() body: MockProgressDto) {
    return this.mockTests.saveProgress(id, req.user.userId, body);
  }

  @Post('attempts/:attemptId/submit')
  submit(@Param('attemptId', ParseUUIDPipe) id: string, @Request() req, @Body() body: MockProgressDto) {
    return this.mockTests.submitAttempt(id, req.user.userId, body);
  }

  /** Uses available credits on items that have no mark yet. */
  @Post('attempts/:attemptId/score')
  scoreWaiting(@Param('attemptId', ParseUUIDPipe) id: string, @Request() req) {
    return this.mockTests.scoreWaiting(id, req.user.userId);
  }
}
