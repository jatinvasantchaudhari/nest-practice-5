import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from './entities/customer.entity';
import { CreateCustomerDto, UpdateCustomerDto } from './dto/customer.dto';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private readonly customersRepository: Repository<Customer>,
  ) {}

  async create(dto: CreateCustomerDto): Promise<Customer> {
    const existing = await this.customersRepository.findOne({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Customer with this email already exists');
    }

    const customer = this.customersRepository.create(dto);
    return this.customersRepository.save(customer);
  }

  async findAll(): Promise<Customer[]> {
    return this.customersRepository.find({
      order: { id: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Customer> {
    const customer = await this.customersRepository.findOne({
      where: { id },
      relations: {
        tasks: {
          assignedTo: true,
        },
      },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
    return customer;
  }

  async update(id: number, dto: UpdateCustomerDto): Promise<Customer> {
    const customer = await this.findOne(id);
    if (dto.email && dto.email !== customer.email) {
      const existing = await this.customersRepository.findOne({
        where: { email: dto.email },
      });
      if (existing) {
        throw new ConflictException('Customer with this email already exists');
      }
    }
    Object.assign(customer, dto);
    return this.customersRepository.save(customer);
  }

  async remove(id: number): Promise<{ message: string }> {
    const customer = await this.findOne(id);
    await this.customersRepository.remove(customer);
    return { message: `Customer with ID ${id} deleted successfully` };
  }
}
