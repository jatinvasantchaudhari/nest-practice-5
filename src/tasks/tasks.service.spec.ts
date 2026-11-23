import { Test, TestingModule } from '@nestjs/testing';
import { TasksService } from './tasks.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Task } from './entities/task.entity';
import { User } from '../users/entities/user.entity';
import { Customer } from '../customers/entities/customer.entity';
import { Role } from '../common/enums/role.enum';
import { TaskStatus } from '../common/enums/task-status.enum';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

describe('TasksService', () => {
  let service: TasksService;
  let taskRepo: any;
  let userRepo: any;
  let customerRepo: any;

  const mockUser: User = {
    id: 1,
    name: 'Normal User',
    email: 'user@test.com',
    password: 'hashedpassword',
    role: Role.USER,
    tasks: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockAdmin: User = {
    id: 2,
    name: 'Admin User',
    email: 'admin@test.com',
    password: 'hashedpassword',
    role: Role.ADMIN,
    tasks: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    taskRepo = {
      save: jest.fn((t) => Promise.resolve({ id: 1, ...t })),
      findOne: jest.fn(),
      remove: jest.fn((t) => Promise.resolve(t)),
      createQueryBuilder: jest.fn(),
    };
    userRepo = {
      findOne: jest.fn(),
    };
    customerRepo = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: getRepositoryToken(Task), useValue: taskRepo },
        { provide: getRepositoryToken(User), useValue: userRepo },
        { provide: getRepositoryToken(Customer), useValue: customerRepo },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should allow regular user to create task assigned to themselves', async () => {
      userRepo.findOne.mockResolvedValue(mockUser);
      const result = await service.create(
        { title: 'My Task', description: 'Test' },
        mockUser,
      );
      expect(result.title).toBe('My Task');
      expect(result.assignedTo).toEqual(mockUser);
    });

    it('should forbid regular user from assigning task to another user', async () => {
      await expect(
        service.create(
          { title: 'Unauthorized Task', assignedToId: 99 },
          mockUser,
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow admin to assign task to any user', async () => {
      userRepo.findOne.mockResolvedValue(mockUser);
      const result = await service.create(
        { title: 'Admin Assigned Task', assignedToId: 1 },
        mockAdmin,
      );
      expect(result.title).toBe('Admin Assigned Task');
      expect(result.assignedTo.id).toBe(1);
    });
  });

  describe('findOne (Access Control)', () => {
    it('should allow user to view their own task', async () => {
      taskRepo.findOne.mockResolvedValue({
        id: 1,
        title: 'Task 1',
        assignedTo: { id: 1 },
      });

      const task = await service.findOne(1, mockUser);
      expect(task.id).toBe(1);
    });

    it('should forbid user from viewing another users task', async () => {
      taskRepo.findOne.mockResolvedValue({
        id: 2,
        title: 'Other Task',
        assignedTo: { id: 99 },
      });

      await expect(service.findOne(2, mockUser)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should allow admin to view any users task', async () => {
      taskRepo.findOne.mockResolvedValue({
        id: 2,
        title: 'Other Task',
        assignedTo: { id: 99 },
      });

      const task = await service.findOne(2, mockAdmin);
      expect(task.id).toBe(2);
    });
  });
});
