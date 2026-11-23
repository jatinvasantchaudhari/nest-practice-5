import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './entities/task.entity';
import { CreateTaskDto, UpdateTaskDto, FilterTaskDto } from './dto/task.dto';
import { User } from '../users/entities/user.entity';
import { Customer } from '../customers/entities/customer.entity';
import { Role } from '../common/enums/role.enum';
import { TaskStatus } from '../common/enums/task-status.enum';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly tasksRepository: Repository<Task>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(Customer)
    private readonly customersRepository: Repository<Customer>,
  ) {}

  async create(createDto: CreateTaskDto, currentUser: User): Promise<Task> {
    const task = new Task();
    task.title = createDto.title;
    task.description = createDto.description ?? '';
    task.status = createDto.status || TaskStatus.TODO;
    if (createDto.dueDate) {
      task.dueDate = new Date(createDto.dueDate);
    }

    // Role-based assignment: Admin can assign to anyone; Users can only assign to themselves
    let targetUserId = currentUser.id;
    if (createDto.assignedToId) {
      if (currentUser.role === Role.ADMIN) {
        targetUserId = createDto.assignedToId;
      } else if (createDto.assignedToId !== currentUser.id) {
        throw new ForbiddenException(
          'Non-admin users can only assign tasks to themselves',
        );
      }
    }

    const assignedUser = await this.usersRepository.findOne({
      where: { id: targetUserId },
    });
    if (!assignedUser) {
      throw new NotFoundException(`User with ID ${targetUserId} not found`);
    }
    task.assignedTo = assignedUser;

    // Link customer if customerId provided
    if (createDto.customerId) {
      const customer = await this.customersRepository.findOne({
        where: { id: createDto.customerId },
      });
      if (!customer) {
        throw new NotFoundException(
          `Customer with ID ${createDto.customerId} not found`,
        );
      }
      task.customer = customer;
    }

    return this.tasksRepository.save(task);
  }

  async findAll(filter: FilterTaskDto, currentUser: User): Promise<Task[]> {
    const query = this.tasksRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.assignedTo', 'assignedTo')
      .leftJoinAndSelect('task.customer', 'customer');

    // Access control: Non-admins can only see their own tasks
    if (currentUser.role !== Role.ADMIN) {
      query.andWhere('assignedTo.id = :userId', { userId: currentUser.id });
    } else if (filter.assignedToId) {
      query.andWhere('assignedTo.id = :assignedToId', {
        assignedToId: filter.assignedToId,
      });
    }

    // Filter by status
    if (filter.status) {
      query.andWhere('task.status = :status', { status: filter.status });
    }

    // Search by title (case-insensitive substring)
    if (filter.title) {
      query.andWhere('LOWER(task.title) LIKE LOWER(:title)', {
        title: `%${filter.title}%`,
      });
    }

    // Filter by customer
    if (filter.customerId) {
      query.andWhere('customer.id = :customerId', {
        customerId: filter.customerId,
      });
    }

    query.orderBy('task.id', 'DESC');
    return query.getMany();
  }

  async findOne(id: number, currentUser: User): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id },
      relations: {
        assignedTo: true,
        customer: true,
      },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    // Non-admin can only access their own task
    if (
      currentUser.role !== Role.ADMIN &&
      (!task.assignedTo || task.assignedTo.id !== currentUser.id)
    ) {
      throw new ForbiddenException(
        'Access denied: You can only view tasks assigned to you',
      );
    }

    return task;
  }

  async update(
    id: number,
    updateDto: UpdateTaskDto,
    currentUser: User,
  ): Promise<Task> {
    const task = await this.findOne(id, currentUser);

    if (updateDto.title !== undefined) {
      task.title = updateDto.title;
    }
    if (updateDto.description !== undefined) {
      task.description = updateDto.description;
    }
    if (updateDto.status !== undefined) {
      task.status = updateDto.status;
    }
    if (updateDto.dueDate !== undefined) {
      task.dueDate = new Date(updateDto.dueDate);
    }

    if (updateDto.assignedToId !== undefined) {
      if (
        currentUser.role !== Role.ADMIN &&
        updateDto.assignedToId !== currentUser.id
      ) {
        throw new ForbiddenException(
          'Only admins can reassign tasks to other users',
        );
      }
      const user = await this.usersRepository.findOne({
        where: { id: updateDto.assignedToId },
      });
      if (!user) {
        throw new NotFoundException(
          `User with ID ${updateDto.assignedToId} not found`,
        );
      }
      task.assignedTo = user;
    }

    if (updateDto.customerId !== undefined) {
      const customer = await this.customersRepository.findOne({
        where: { id: updateDto.customerId },
      });
      if (!customer) {
        throw new NotFoundException(
          `Customer with ID ${updateDto.customerId} not found`,
        );
      }
      task.customer = customer;
    }

    return this.tasksRepository.save(task);
  }

  async remove(
    id: number,
    currentUser: User,
  ): Promise<{ message: string }> {
    const task = await this.findOne(id, currentUser);
    await this.tasksRepository.remove(task);
    return { message: `Task with ID ${id} deleted successfully` };
  }
}
