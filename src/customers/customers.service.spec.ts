import { Test, TestingModule } from '@nestjs/testing';
import { CustomersService } from './customers.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Customer } from './entities/customer.entity';
import { NotFoundException, ConflictException } from '@nestjs/common';

describe('CustomersService', () => {
  let service: CustomersService;
  let repository: any;

  beforeEach(async () => {
    repository = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((dto) => dto),
      save: jest.fn((entity) => Promise.resolve({ id: 1, ...entity })),
      remove: jest.fn((entity) => Promise.resolve(entity)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomersService,
        {
          provide: getRepositoryToken(Customer),
          useValue: repository,
        },
      ],
    }).compile();

    service = module.get<CustomersService>(CustomersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create customer if email is unique', async () => {
      repository.findOne.mockResolvedValue(null);
      const dto = {
        name: 'Raj Sharma',
        email: 'raj@acme.com',
        company: 'Acme Corp',
        contact: '+1234567890',
      };
      const result = await service.create(dto);
      expect(result).toHaveProperty('id', 1);
      expect(result.company).toBe('Acme Corp');
    });

    it('should throw ConflictException on duplicate email', async () => {
      repository.findOne.mockResolvedValue({ id: 1, email: 'dup@acme.com' });
      await expect(
        service.create({
          name: 'Raj',
          email: 'dup@acme.com',
          company: 'Acme',
          contact: '123',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException if customer does not exist', async () => {
      repository.findOne.mockResolvedValue(null);
      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });
});
