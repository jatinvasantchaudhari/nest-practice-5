import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { CustomersModule } from './customers/customers.module';
import { TasksModule } from './tasks/tasks.module';
import { User } from './users/entities/user.entity';
import { Customer } from './customers/entities/customer.entity';
import { Task } from './tasks/entities/task.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService): TypeOrmModuleOptions => {
        const dbType = config.get<string>('DB_TYPE', 'mysql');
        if (dbType === 'better-sqlite3' || dbType === 'sqlite') {
          return {
            type: 'better-sqlite3',
            database: config.get<string>('DB_DATABASE', ':memory:'),
            entities: [User, Customer, Task],
            synchronize: true,
          } as unknown as TypeOrmModuleOptions;
        }

        return {
          type: 'mysql',
          host:
            config.get<string>('DB_HOST') ||
            config.get<string>('MYSQLHOST') ||
            'localhost',
          port: Number(
            config.get<number>('DB_PORT') ||
              config.get<number>('MYSQLPORT') ||
              3306,
          ),
          username:
            config.get<string>('DB_USERNAME') ||
            config.get<string>('MYSQLUSER') ||
            'root',
          password:
            config.get<string>('DB_PASSWORD') ||
            config.get<string>('MYSQLPASSWORD') ||
            '',
          database:
            config.get<string>('DB_DATABASE') ||
            config.get<string>('MYSQLDATABASE') ||
            'crm_task_manager',
          entities: [User, Customer, Task],
          synchronize: config.get<string>('DB_SYNCHRONIZE', 'true') === 'true',
          ssl:
            config.get<string>('DB_SSL') === 'true' ||
            config.get<string>('MYSQL_SSL') === 'true'
              ? { rejectUnauthorized: false }
              : false,
        };
      },
    }),
    UsersModule,
    AuthModule,
    CustomersModule,
    TasksModule,
  ],
})
export class AppModule {}
