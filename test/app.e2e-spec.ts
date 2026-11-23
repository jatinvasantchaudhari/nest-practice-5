import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { Role } from './../src/common/enums/role.enum';
import { TaskStatus } from './../src/common/enums/task-status.enum';

describe('CRM Task Manager (e2e)', () => {
  let app: INestApplication;
  let userToken: string;
  let adminToken: string;
  let normalUserId: number;
  let customerId: number;
  let taskId: number;

  beforeAll(async () => {
    process.env.DB_TYPE = 'better-sqlite3';
    process.env.DB_DATABASE = ':memory:';
    process.env.JWT_SECRET = 'e2e_crm_task_manager_secret';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('1. Authentication & RBAC Flow', () => {
    it('/auth/register (POST) - Register a normal user', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Regular Sales Rep',
          email: 'sales@example.com',
          password: 'password123',
          role: Role.USER,
        })
        .expect(201);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body.user.email).toBe('sales@example.com');
      expect(res.body.user.role).toBe(Role.USER);
      normalUserId = res.body.user.id;
    });

    it('/auth/register (POST) - Register an admin user', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Super Admin',
          email: 'admin@example.com',
          password: 'adminpassword123',
          role: Role.ADMIN,
        })
        .expect(201);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body.user.role).toBe(Role.ADMIN);
    });

    it('/auth/login (POST) - Log in normal user', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'sales@example.com',
          password: 'password123',
        })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      userToken = res.body.accessToken;
    });

    it('/auth/login (POST) - Log in admin user', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'adminpassword123',
        })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      adminToken = res.body.accessToken;
    });

    it('/users/me (GET) - Get authenticated profile', async () => {
      const res = await request(app.getHttpServer())
        .get('/users/me')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body.email).toBe('sales@example.com');
      expect(res.body).not.toHaveProperty('password');
    });

    it('/users (GET) - Normal user should be 403 Forbidden', async () => {
      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('/users (GET) - Admin user can list all users', async () => {
      const res = await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('2. CRM Customer Management', () => {
    it('/customers (POST) - Create a CRM customer', async () => {
      const res = await request(app.getHttpServer())
        .post('/customers')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Raj Sharma',
          email: 'raj@acmecorp.com',
          company: 'Acme Corp',
          contact: '+91-9876543210',
        })
        .expect(201);

      expect(res.body.name).toBe('Raj Sharma');
      expect(res.body.company).toBe('Acme Corp');
      customerId = res.body.id;
    });

    it('/customers (GET) - List customers', async () => {
      const res = await request(app.getHttpServer())
        .get('/customers')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('3. Task Operations, Relations, and RBAC', () => {
    it('/tasks (POST) - User creates task linked to customer', async () => {
      const res = await request(app.getHttpServer())
        .post('/tasks')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'Follow-up call with Raj',
          description: 'Discuss enterprise contract renewal',
          status: TaskStatus.TODO,
          dueDate: new Date(Date.now() + 86400000).toISOString(),
          customerId: customerId,
        })
        .expect(201);

      expect(res.body.title).toBe('Follow-up call with Raj');
      expect(res.body.status).toBe(TaskStatus.TODO);
      expect(res.body.assignedTo.id).toBe(normalUserId);
      expect(res.body.customer.id).toBe(customerId);
      taskId = res.body.id;
    });

    it('/tasks (POST) - Non-admin cannot assign task to another user', async () => {
      await request(app.getHttpServer())
        .post('/tasks')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'Illegal Assignment',
          assignedToId: 999,
        })
        .expect(403);
    });

    it('/tasks (GET) - Filter by status and search by title', async () => {
      const res = await request(app.getHttpServer())
        .get('/tasks?status=todo&title=Follow-up')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(1);
      expect(res.body[0].title).toBe('Follow-up call with Raj');
    });

    it('/tasks/:id (PATCH) - Update task status to done', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/tasks/${taskId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          status: TaskStatus.DONE,
        })
        .expect(200);

      expect(res.body.status).toBe(TaskStatus.DONE);
    });

    it('/customers/:id (GET) - Customer includes linked tasks', async () => {
      const res = await request(app.getHttpServer())
        .get(`/customers/${customerId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body.id).toBe(customerId);
      expect(Array.isArray(res.body.tasks)).toBe(true);
      expect(res.body.tasks.length).toBe(1);
      expect(res.body.tasks[0].title).toBe('Follow-up call with Raj');
    });

    it('/tasks/:id (DELETE) - User deletes their task', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/tasks/${taskId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body.message).toContain('deleted successfully');
    });
  });
});
