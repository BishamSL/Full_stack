# AWS & Microservices – 8-Week Project Roadmap

> **Project:** Scalable E-commerce Platform
> **Background:** 4 years of MEAN Stack development experience
> **Goal:** Become proficient in Redis, AWS, Microservices, Distributed Systems, and Cloud Deployment
> **Duration:** 8 Weeks (2–3 hours daily, 6 days per week) — **self-paced: one day at a time**

Progress is tracked by the checkboxes below.

---

## 1. Technology Stack

| Area | Technology |
| :--- | :--- |
| Frontend | Angular |
| Backend | Node.js + Express |
| Architecture | Microservices |
| Database | AWS RDS PostgreSQL |
| Caching | Redis / ElastiCache |
| Messaging | AWS SQS |
| Serverless | AWS Lambda |
| Load Balancer | AWS ALB |
| Scaling | AWS Auto Scaling Group |
| Containers | Docker |
| Storage | AWS S3 |
| Monitoring | CloudWatch |
| CI/CD | GitHub Actions |

## 2. Implementation Order

Follow this exact sequence. **Do not jump directly into AWS deployment.**

1. Understand the project requirements.
2. Build the basic application using Node.js and Angular.
3. Separate the application into microservices.
4. Learn and integrate Redis.
5. Configure AWS RDS.
6. Implement SQS and Lambda.
7. Dockerize all services.
8. Deploy services on EC2.
9. Configure Application Load Balancer.
10. Configure Auto Scaling Group.
11. Implement monitoring and CI/CD.
12. Perform load and failure testing.

---

## 3. Weekly Learning & Implementation Plan

### WEEK 1 – Project Foundation
**Goal:** Build a working E-commerce application.
**Deliverable:** Working E-commerce application with basic functionality.

- **Day 1 – Project Setup**
  - [x] Understand the project requirements. (`docs/requirements.md`)
  - [x] Create a GitHub repository.
  - [x] Create an Angular application.
  - [x] Create Node.js + Express backend.
  - [x] Configure environment variables.
- **Day 2 – User Service**
  - [x] Registration API.
  - [x] Login API.
  - [x] JWT authentication.
  - [x] Password hashing.
  - [x] User profile API.
  - [x] (Extra, requested) Refresh tokens: httpOnly cookie, rotation + reuse detection, logout.
- **Day 3 – Product Service**
  - [x] Create product API.
  - [x] Update product API.
  - [x] Delete product API.
  - [x] Get product details.
  - [x] Product listing with pagination.
- **Day 4 – Order Service**
  - [x] Create order API.
  - [x] Get order details.
  - [x] Update order status.
  - [x] Order history.
- **Day 5 – Database**
  - [x] Learn PostgreSQL basics.
  - [x] Create `users`, `products`, and `orders` tables. (+ `order_items`, `refresh_tokens`; migrations in `backend/src/db/migrations`)
  - [x] Implement relationships. (users→orders→order_items, FK actions; Sequelize models + repositories now use PostgreSQL)
  - [x] Learn joins and indexes. (practice file: `docs/day5-sql-practice.sql`)
- **Day 6 – Frontend Integration**
  - [x] Integrate Angular with backend. (HttpClient + auth interceptor, silent session restore, refresh-token single-flight)
  - [x] Build product listing page. (paginated via `?page=`)
  - [x] Build login and registration. (reactive forms, guards, safe `returnUrl`)
  - [x] Build cart and order pages. (browser-side cart, checkout, order history and details)
  - [x] (Extra, requested) Admin "All orders" screen: filter by status, move orders through the lifecycle (new `GET /api/orders/all`, migration 006).

### WEEK 2 – Microservices Architecture
**Goal:** Understand how independent services communicate.
**Deliverable:** Three independent microservices communicating with each other.

- **Day 1 – Architecture Basics**
  - [ ] Understand monolithic vs. microservices architecture.
  - [ ] Learn service boundaries.
  - [ ] Identify independent business domains.
- **Day 2 – Domain Separation**
  - [ ] Separate User Service.
  - [ ] Separate Product Service.
  - [ ] Separate Order Service.
- **Day 3 – Independent Services**
  - [ ] Create independent Express applications.
  - [ ] Configure individual environment variables.
  - [ ] Configure separate database ownership.
- **Day 4 – Inter-Service Communication**
  - [ ] Implement REST API communication.
  - [ ] Implement service-to-service authentication.
  - [ ] Understand synchronous communication.
- **Day 5 – API Gateway**
  - [ ] Implement API Gateway or reverse proxy.
  - [ ] Configure routing.
  - [ ] Implement centralized authentication.
- **Day 6 – Resilience & Testing**
  - [ ] Test all services independently.
  - [ ] Handle service failures.
  - [ ] Learn retry and timeout concepts.

### WEEK 3 – Redis Cache
**Goal:** Improve API performance using Redis.
**Deliverable:** Product Service using Redis caching.

- **Day 1 – Redis Setup**
  - [ ] Understand Redis.
  - [ ] Install Redis locally using Docker.
  - [ ] Connect Redis with Node.js.
  - [ ] Learn Redis CLI.
- **Day 2 – Data Structures & TTL**
  - [ ] Understand Redis strings, hashes, and sets.
  - [ ] Implement basic Redis operations.
  - [ ] Learn TTL and expiration.
- **Day 3 – Product Detail Caching**
  - [ ] Implement product caching.
  - [ ] Implement cache-aside pattern.
  - [ ] Store product details in Redis.
- **Day 4 – Listing Cache & Invalidation**
  - [ ] Implement product listing cache.
  - [ ] Implement cache invalidation.
  - [ ] Update cache when product information changes.
- **Day 5 – Advanced Redis Use Cases**
  - [ ] Implement API rate limiting.
  - [ ] Explore session storage.
  - [ ] Handle Redis connection failures.
- **Day 6 – Benchmarking**
  - [ ] Perform load testing.
  - [ ] Compare API performance with and without Redis.
  - [ ] Measure cache hit and miss ratios.

### WEEK 4 – AWS RDS and SQS
**Goal:** Move database infrastructure to AWS and learn asynchronous communication.
**Deliverable:** Application using AWS RDS and SQS.

- **Day 1 – AWS Networking & IAM**
  - [ ] Understand AWS account and IAM.
  - [ ] Learn VPC and security groups.
  - [ ] Understand public and private subnets.
- **Day 2 – AWS RDS Setup**
  - [ ] Create AWS RDS PostgreSQL instance.
  - [ ] Configure database credentials.
  - [ ] Connect Node.js to RDS securely.
- **Day 3 – Production Database Practices**
  - [ ] Configure connection pooling.
  - [ ] Implement database migrations.
  - [ ] Understand backups and Multi-AZ.
- **Day 4 – Database Scaling & Tuning**
  - [ ] Learn read replicas.
  - [ ] Explore query optimization.
  - [ ] Understand database indexing.
- **Day 5 – AWS SQS Setup**
  - [ ] Learn AWS SQS.
  - [ ] Create a queue.
  - [ ] Connect Order Service to SQS.
- **Day 6 – Asynchronous Processing**
  - [ ] Implement asynchronous order processing.
  - [ ] Implement retry handling.
  - [ ] Understand dead-letter queues (DLQ).

### WEEK 5 – AWS Lambda and S3
**Goal:** Learn serverless and event-driven processing.
**Deliverable:** Event-driven application using SQS, Lambda, and S3.

- **Day 1 – AWS Lambda Basics**
  - [ ] Understand AWS Lambda.
  - [ ] Create your first Lambda function.
  - [ ] Learn Lambda execution roles.
- **Day 2 – Event-Driven Orders**
  - [ ] Integrate Lambda with SQS.
  - [ ] Process order events.
  - [ ] Handle failed events.
- **Day 3 – Notifications**
  - [ ] Implement order confirmation email.
  - [ ] Understand asynchronous processing.
- **Day 4 – AWS S3 Media Storage**
  - [ ] Learn AWS S3.
  - [ ] Upload product images.
  - [ ] Generate pre-signed URLs.
- **Day 5 – Document Generation**
  - [ ] Implement invoice generation.
  - [ ] Store invoices in S3.
  - [ ] Trigger processing through events.
- **Day 6 – Reliability & Observability**
  - [ ] Test Lambda failures.
  - [ ] Understand retries and idempotency.
  - [ ] Monitor Lambda through CloudWatch.

### WEEK 6 – Docker and EC2 Deployment
**Goal:** Prepare all services for cloud deployment.
**Deliverable:** Dockerized microservices running on AWS EC2.

- **Day 1 – Docker Fundamentals**
  - [ ] Learn Docker architecture.
  - [ ] Understand images and containers.
  - [ ] Install Docker locally.
- **Day 2 – Containerizing Services**
  - [ ] Create `Dockerfile` for User Service.
  - [ ] Create `Dockerfile` for Product Service.
  - [ ] Create `Dockerfile` for Order Service.
- **Day 3 – Local Orchestration**
  - [ ] Learn Docker Compose.
  - [ ] Run all services together.
  - [ ] Configure service networking.
- **Day 4 – AWS EC2 Setup**
  - [ ] Learn EC2.
  - [ ] Create EC2 instance.
  - [ ] Configure SSH and security groups.
- **Day 5 – Cloud Deployment**
  - [ ] Deploy Node.js services on EC2.
  - [ ] Configure environment variables.
  - [ ] Connect services to RDS and Redis.
- **Day 6 – Verification & Logging**
  - [ ] Test deployment.
  - [ ] Configure application logs.
  - [ ] Understand instance health.

### WEEK 7 – Load Balancer and Auto Scaling
**Goal:** Understand production traffic distribution and horizontal scaling.
**Deliverable:** Application deployed behind ALB with EC2 Auto Scaling.

- **Day 1 – ALB Concepts**
  - [ ] Understand Application Load Balancer.
  - [ ] Learn listeners and target groups.
  - [ ] Understand health checks.
- **Day 2 – ALB Configuration**
  - [ ] Create Application Load Balancer.
  - [ ] Register EC2 instances.
  - [ ] Configure routing.
- **Day 3 – Auto Scaling Preparation**
  - [ ] Learn Launch Templates.
  - [ ] Understand Auto Scaling Groups.
  - [ ] Configure instance startup scripts.
- **Day 4 – ASG Configuration**
  - [ ] Create Auto Scaling Group.
  - [ ] Configure minimum, desired, and maximum capacity.
  - [ ] Configure scaling policies.
- **Day 5 – Load & Scale Testing**
  - [ ] Understand CPU-based scaling.
  - [ ] Perform load testing.
  - [ ] Observe additional instances launching.
- **Day 6 – High Availability Testing**
  - [ ] Test instance failure.
  - [ ] Understand health checks and replacement.
  - [ ] Verify traffic distribution.

### WEEK 8 – Production Readiness
**Goal:** Make the application production-style and interview-ready.
**Deliverable:** Complete cloud-deployed E-commerce microservices project.

- **Day 1 – Monitoring**
  - [ ] Learn CloudWatch.
  - [ ] Configure CPU and memory monitoring.
  - [ ] Configure application logs.
- **Day 2 – CI/CD**
  - [ ] Learn GitHub Actions.
  - [ ] Create CI pipeline.
  - [ ] Automate Docker builds.
- **Day 3 – Deployment Automation**
  - [ ] Automate service deployment.
  - [ ] Understand deployment rollback.
  - [ ] Manage environment configurations.
- **Day 4 – Performance Testing**
  - [ ] Use JMeter or k6.
  - [ ] Test concurrent requests.
  - [ ] Measure API response times.
  - [ ] Compare Redis performance.
- **Day 5 – Failure Testing**
  - [ ] Test Redis unavailability.
  - [ ] Test database connection failure.
  - [ ] Test Lambda retries.
  - [ ] Test SQS dead-letter queues.
- **Day 6 – Documentation**
  - [ ] Prepare architecture diagram.
  - [ ] Document API endpoints.
  - [ ] Document deployment process.
  - [ ] Document performance measurements.
  - [ ] Prepare interview explanations.

---

## 4. Final Architecture

```text
Angular Frontend
       │
       ▼
AWS Application Load Balancer (ALB)
       │
       ▼
  API Gateway
       │
       ├──► User Service
       ├──► Product Service
       ├──► Order Service
       ├──► Payment Service
       └──► Notification Service
```

Supporting infrastructure: Redis/ElastiCache (caching, rate limiting), AWS RDS PostgreSQL (persistence), SQS (async queue), Lambda (background processing), S3 (files/invoices), EC2 + ASG (hosting), CloudWatch (monitoring/logging).

## 5. Final Project Checklist

### Backend & Microservices
- [ ] Independent microservices
- [ ] REST API communication
- [ ] API Gateway
- [ ] Authentication
- [ ] Retry and timeout handling

### Redis
- [ ] Cache-aside pattern
- [ ] TTL
- [ ] Cache invalidation
- [ ] Rate limiting
- [ ] Cache performance measurement

### AWS Database
- [ ] RDS PostgreSQL
- [ ] Connection pooling
- [ ] Database indexes
- [ ] Backups
- [ ] Read replicas

### AWS Services
- [ ] SQS
- [ ] Lambda
- [ ] S3
- [ ] EC2
- [ ] ALB
- [ ] ASG
- [ ] CloudWatch

### DevOps
- [ ] Docker
- [ ] Docker Compose
- [ ] GitHub Actions
- [ ] Automated deployment
- [ ] Load testing

## 6. Important Interview Topics

1. What is the difference between Redis and database caching?
2. What happens when Redis goes down?
3. How does cache invalidation work?
4. What is the difference between RDS Multi-AZ and Read Replica?
5. What is the difference between ALB and API Gateway?
6. How does an Auto Scaling Group work?
7. How does Lambda get triggered by SQS?
8. What happens when Lambda processing fails?
9. What is idempotency?
10. How do microservices communicate?
11. What is the Saga pattern?
12. How do you handle distributed transactions?

## 7. Recommended Daily Study Routine

| Activity | Duration |
| :--- | :--- |
| Learn concepts | 30 minutes |
| Follow documentation / tutorial | 30 minutes |
| Implement in project | 60 minutes |
| Test and debug | 30 minutes |
| Notes and interview preparation | 15 minutes |
| **Total** | **2 hours 45 minutes** |

> **Cost note:** Focus on understanding *why* each AWS service is needed. Set up AWS Budgets and billing alerts, and delete or stop paid resources when you finish practicing.
