# 🎯 Full-Stack CRM Task Manager App (NestJS)

A production-grade, full-stack CRM Task Manager backend developed with **NestJS**, **TypeORM**, **MySQL**, **Passport JWT Authentication**, **Role-Based Access Control (RBAC)**, **Swagger OpenAPI**, **Docker**, and comprehensive **Unit & E2E Tests**.

---

## 🚀 Quick Start Guide

### 1. Installation & Setup

```bash
# Navigate to project folder
cd nest-practice-5

# Install dependencies
npm install --legacy-peer-deps

# Create your environment file from example
cp .env.example .env
```

### 2. Run the Application

```bash
# Development mode with hot-reload
npm run start:dev

# Production build & start
npm run build
npm run start:prod
```

Once running:
- **API Server**: `http://localhost:3000`
- **Interactive Swagger Documentation**: `http://localhost:3000/api/docs`

---

## 🧪 Testing

### Run All Unit Tests (22 Tests across 4 Suites)
```bash
npm test
```

### Run All E2E Integration Tests (15 Tests)
```bash
npm run test:e2e
```

---

## 🐳 Running with Docker & MySQL

To run both the NestJS API and MySQL database in isolated Docker containers:

```bash
# Build and start services
docker-compose up --build -d

# View logs
docker-compose logs -f crm_api

# Stop services
docker-compose down
```

---

## 📚 In-Depth Learning Guide

A comprehensive, pedagogical conceptual guide is provided in:
👉 **[CRM_TASK_MANAGER_GUIDE.md](./CRM_TASK_MANAGER_GUIDE.md)**

It breaks down every architectural pattern, including:
1. NestJS Architecture & Dependency Injection
2. TypeORM Entities & Relational Data Modeling
3. Password Hashing (bcrypt) & JWT Authentication
4. Role-Based Access Control (Guards, Metadata, Reflection)
5. DTO Validation Pipes
6. CRM Filtering, Searching & QueryBuilder
7. Testing Methodologies (Unit & E2E)
8. Docker & Production Deployment
