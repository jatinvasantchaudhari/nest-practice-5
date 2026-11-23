import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { CreateTaskDto, UpdateTaskDto, FilterTaskDto } from './dto/task.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { Task } from './entities/task.entity';

@ApiTags('Tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new task (links to customer & assigned user)',
  })
  @ApiResponse({ status: 201, description: 'Task created successfully' })
  async create(
    @Body() createTaskDto: CreateTaskDto,
    @CurrentUser() currentUser: User,
  ): Promise<Task> {
    return this.tasksService.create(createTaskDto, currentUser);
  }

  @Get()
  @ApiOperation({
    summary:
      'List tasks with search & filter (Admins view all; Users view their own)',
  })
  @ApiResponse({ status: 200, description: 'List of tasks matching filters' })
  async findAll(
    @Query() filter: FilterTaskDto,
    @CurrentUser() currentUser: User,
  ): Promise<Task[]> {
    return this.tasksService.findAll(filter, currentUser);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get task details by ID' })
  @ApiResponse({ status: 200, description: 'Task details' })
  @ApiResponse({ status: 403, description: 'Forbidden if not assigned to user' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ): Promise<Task> {
    return this.tasksService.findOne(id, currentUser);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a task (status, dueDate, description, assignment)' })
  @ApiResponse({ status: 200, description: 'Task updated successfully' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTaskDto: UpdateTaskDto,
    @CurrentUser() currentUser: User,
  ): Promise<Task> {
    return this.tasksService.update(id, updateTaskDto, currentUser);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a task' })
  @ApiResponse({ status: 200, description: 'Task deleted successfully' })
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.tasksService.remove(id, currentUser);
  }
}
