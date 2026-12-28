import { Body, Controller, Delete, Get, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Put, Query, Request, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuditService } from '../audit/audit.service';
import { Roles, STAFF } from '../common/guards/roles.guard';
import { UserRole } from '../users/user.entity';
import {
  AdjustCreditsDto, ArchiveDto, CreateUserDto, EditScoreDto, ImportQuestionsDto, MockTestDto, PackDto, PageQuery, PaymentListQuery, QuestionDto,
  QuestionListQuery, ReasonDto, RejectDto, ReviewListQuery, UpdateUserDto, UserListQuery,
} from './admin.dto';
import { AdminBillingService } from './billing.service';
import { AdminContentService } from './content.service';
import { AdminDashboardService } from './dashboard.service';
import { AdminReviewsService } from './reviews.service';
import { AdminUsersService } from './users.service';

const Id = () => Param('id', ParseUUIDPipe);

@ApiTags('Admin') @ApiBearerAuth()
@Roles(...STAFF)
@Controller('admin/dashboard')
export class AdminDashboardController {
  constructor(private dashboard: AdminDashboardService) {}

  @Get() overview(@Request() req) { return this.dashboard.overview(req.user.role); }
}

@ApiTags('Admin') @ApiBearerAuth()
@Roles(...STAFF)
@Controller('admin/questions')
export class AdminQuestionsController {
  constructor(private content: AdminContentService) {}

  @Get() list(@Query() q: QuestionListQuery) { return this.content.listQuestions(q); }
  @Get('export') export(@Query() q: QuestionListQuery) { return this.content.exportQuestions(q); }
  @Post('import') import(@Body() dto: ImportQuestionsDto, @Request() req) { return this.content.importQuestions(dto, req.user); }
  @Get(':id') get(@Id() id: string) { return this.content.getQuestion(id); }
  @Post() create(@Body() dto: QuestionDto, @Request() req) { return this.content.saveQuestion(dto, req.user); }
  @Put(':id') update(@Id() id: string, @Body() dto: QuestionDto, @Request() req) { return this.content.saveQuestion(dto, req.user, id); }
  @Patch(':id/archive') archive(@Id() id: string, @Body() dto: ArchiveDto, @Request() req) { return this.content.archiveQuestion(id, dto.archived, req.user); }
}

@ApiTags('Admin') @ApiBearerAuth()
@Roles(...STAFF)
@Controller('admin/mock-tests')
export class AdminMockTestsController {
  constructor(private content: AdminContentService) {}

  @Get() list(@Query() q: QuestionListQuery) { return this.content.listTests(q); }
  @Get('draft') draft() { return this.content.draftTest(); }
  @Get(':id') get(@Id() id: string) { return this.content.getTest(id); }
  @Post() create(@Body() dto: MockTestDto, @Request() req) { return this.content.saveTest(dto, req.user); }
  @Put(':id') update(@Id() id: string, @Body() dto: MockTestDto, @Request() req) { return this.content.saveTest(dto, req.user, id); }
  @Patch(':id/archive') archive(@Id() id: string, @Body() dto: ArchiveDto, @Request() req) { return this.content.archiveTest(id, dto.archived, req.user); }
}

@ApiTags('Admin') @ApiBearerAuth()
@Roles(...STAFF)
@Controller('admin/reviews')
export class AdminReviewsController {
  constructor(private reviews: AdminReviewsService) {}

  @Get() list(@Query() q: ReviewListQuery) { return this.reviews.list(q); }
  @Get('mocks') mocks(@Query() q: ReviewListQuery) { return this.reviews.listMocks(q); }
  @Get('mocks/:id') mock(@Id() id: string) { return this.reviews.mock(id); }
  @Get(':id') get(@Id() id: string) { return this.reviews.detail(id); }
  @Patch(':id') edit(@Id() id: string, @Body() dto: EditScoreDto, @Request() req) { return this.reviews.edit(id, dto, req.user); }
  @Post(':id/rescore') rescore(@Id() id: string, @Body() dto: ReasonDto, @Request() req) { return this.reviews.rescore(id, dto.reason, req.user); }

  @Get(':id/audio')
  async audio(@Id() id: string) {
    const audio = await this.reviews.audio(id);
    if (!audio) throw new NotFoundException('Không có bản ghi âm');
    return new StreamableFile(audio, { type: 'audio/webm' });
  }
}

@ApiTags('Admin') @ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin/users')
export class AdminUsersController {
  constructor(private users: AdminUsersService) {}

  @Get() list(@Query() q: UserListQuery) { return this.users.list(q); }
  @Get(':id') get(@Id() id: string) { return this.users.detail(id); }
  @Post() create(@Body() dto: CreateUserDto, @Request() req) { return this.users.create(dto, req.user); }
  @Patch(':id') update(@Id() id: string, @Body() dto: UpdateUserDto, @Request() req) { return this.users.update(id, dto, req.user); }
  @Delete(':id') remove(@Id() id: string, @Request() req) { return this.users.remove(id, req.user); }
  @Post(':id/credits') credits(@Id() id: string, @Body() dto: AdjustCreditsDto, @Request() req) { return this.users.adjustCredits(id, dto, req.user); }
}

@ApiTags('Admin') @ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin/billing')
export class AdminBillingController {
  constructor(private billing: AdminBillingService) {}

  @Get('packs') packs() { return this.billing.listPacks(); }
  @Post('packs') createPack(@Body() dto: PackDto, @Request() req) { return this.billing.savePack(dto, req.user); }
  @Put('packs/:id') updatePack(@Id() id: string, @Body() dto: PackDto, @Request() req) { return this.billing.savePack(dto, req.user, id); }
  @Get('payments') payments(@Query() q: PaymentListQuery) { return this.billing.listPayments(q); }
  @Post('payments/:id/verify') verify(@Id() id: string, @Request() req) { return this.billing.verify(id, req.user); }
  @Post('payments/:id/reject') reject(@Id() id: string, @Body() dto: RejectDto, @Request() req) { return this.billing.reject(id, dto.note, req.user); }
  @Get('ledger') ledger(@Query() q: PageQuery) { return this.billing.listLedger(q); }
}

@ApiTags('Admin') @ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin/audit')
export class AdminAuditController {
  constructor(private audit: AuditService) {}

  @Get() list(@Query() q: PageQuery) { return this.audit.list(q); }
}
