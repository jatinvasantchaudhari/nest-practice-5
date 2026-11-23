import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Role } from '../common/enums/role.enum';
import { NotFoundException, ConflictException } from '@nestjs/common';

describe('UsersService', () => {
  let service: UsersService;
  let repository: any;

  beforeEach(async () => {
    repository = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((dto) => dto),
      save: jest.fn((entity) => Promise.resolve({ id: 1, ...entity })),
      remove: jest.fn((entity) => Promise.resolve(entity)),
      createQueryBuilder: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: repository,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findById', () => {
    it('should return user if found', async () => {
      repository.findOne.mockResolvedValue({ id: 1, name: 'Alice', email: 'alice@test.com' });
      const user = await service.findById(1);
      expect(user).toEqual({ id: 1, name: 'Alice', email: 'alice@test.com' });
    });

    it('should throw NotFoundException if user not found', async () => {
      repository.findOne.mockResolvedValue(null);
      await expect(service.findById(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateRole', () => {
    it('should update role to ADMIN', async () => {
      repository.findOne.mockResolvedValue({ id: 1, name: 'Bob', role: Role.USER });
      repository.save.mockImplementation((u: any) => Promise.resolve(u));

      const updated = await service.updateRole(1, Role.ADMIN);
      expect(updated.role).toBe(Role.ADMIN);
    });
  });

  describe('create', () => {
    it('should throw ConflictException if email exists', async () => {
      repository.findOne.mockResolvedValue({ id: 1, email: 'exists@test.com' });
      await expect(
        service.create({
          name: 'Exists',
          email: 'exists@test.com',
          password: 'hashed',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });
});
