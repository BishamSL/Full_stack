# Project Requirements – Scalable E-commerce Platform

## Purpose
A learning project: build an e-commerce platform, then evolve it into a cloud-deployed,
scalable microservices system (Redis, AWS RDS/SQS/Lambda/S3/EC2/ALB/ASG, Docker, CI/CD).

## Actors
| Actor | Can do |
| :--- | :--- |
| Customer | Register, log in, browse products, add to cart, place orders, view order history |
| Admin | Everything a customer can + create/update/delete products, update order status |

## Functional requirements (Week 1 scope)
1. **Users** – registration, login (JWT), password hashing, profile.
2. **Products** – CRUD, detail view, paginated listing.
3. **Orders** – create order, order details, update status, order history.
4. **Database** – PostgreSQL: `users`, `products`, `orders` (+ order items), relationships, indexes.
5. **Frontend** – Angular: product listing, login/registration, cart, orders.

## Added in later weeks (not built yet)
- Week 2: split into independent services + API Gateway, service-to-service auth, retries/timeouts.
- Week 3: Redis cache-aside, invalidation, rate limiting.
- Week 4: AWS RDS, connection pooling, migrations, SQS async order processing, DLQ.
- Week 5: Lambda (order events, email, invoices), S3 (images, invoices), idempotency.
- Week 6–7: Docker, Compose, EC2, ALB, Auto Scaling.
- Week 8: CloudWatch, GitHub Actions CI/CD, load/failure testing, documentation.

## Target services (end state)
User, Product, Order, Payment, Notification — behind an API Gateway.

## Non-functional goals
- Each service independently deployable, with its own DB ownership.
- Config only via environment variables (no secrets in git).
- Resilient to Redis / DB / downstream-service failure.
- Observable (logs, metrics) and horizontally scalable.

## Out of scope
Real payment processing, admin dashboards beyond basic CRUD, multi-region.
