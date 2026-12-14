-- Week 1 Day 5 — PostgreSQL practice.
-- Run these in pgAdmin / DBeaver / VS Code SQL extension, connected to the `ecommerce` database.
-- (psql is not installed here; any SQL client works.) Read each query, predict the result, run it.

-- ============================================================
-- 0. Look around
-- ============================================================
-- \dt                                   -- (psql) list tables
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1;
SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' ORDER BY tablename, indexname;

-- ============================================================
-- 1. Basic SELECT / WHERE / ORDER BY / LIMIT  (what GET /api/products runs)
-- ============================================================
SELECT id, name, price, stock
FROM products
WHERE category = 'Books' AND stock > 0
ORDER BY price DESC
LIMIT 5 OFFSET 0;

SELECT count(*) AS total_products, sum(stock) AS units_in_stock, round(avg(price), 2) AS avg_price FROM products;

-- ============================================================
-- 2. Relationships: 1 user -> many orders -> many order_items
-- ============================================================
-- INNER JOIN: only rows that match on both sides (users who have at least one order).
SELECT u.email, o.id AS order_id, o.status, o.total, o.created_at
FROM users u
JOIN orders o ON o.user_id = u.id
ORDER BY o.created_at DESC;

-- LEFT JOIN: ALL users, even those without orders (order columns are NULL for them).
SELECT u.email, count(o.id) AS orders_placed
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
GROUP BY u.id, u.email
ORDER BY orders_placed DESC;

-- Three-table join: what a receipt shows.
SELECT o.id AS order_id, u.email, oi.name, oi.quantity, oi.unit_price, oi.line_total
FROM orders o
JOIN users u        ON u.id = o.user_id
JOIN order_items oi ON oi.order_id = o.id
ORDER BY o.created_at DESC, oi.name;

-- Many-to-many through order_items: which products are bought most?
-- (order_items.product_id has no FK on purpose, so deleted products still appear via their snapshot name.)
SELECT oi.product_id, max(oi.name) AS name, sum(oi.quantity) AS units_sold, sum(oi.line_total) AS revenue
FROM order_items oi
JOIN orders o ON o.id = oi.order_id AND o.status <> 'cancelled'
GROUP BY oi.product_id
ORDER BY units_sold DESC
LIMIT 10;

-- Revenue per customer (HAVING filters groups, WHERE filters rows).
SELECT u.email, count(*) AS orders, sum(o.total) AS spent
FROM orders o
JOIN users u ON u.id = o.user_id
WHERE o.status IN ('confirmed', 'shipped', 'delivered')
GROUP BY u.email
HAVING sum(o.total) > 50
ORDER BY spent DESC;

-- Products that were never ordered: LEFT JOIN + IS NULL ("anti-join").
SELECT p.id, p.name
FROM products p
LEFT JOIN order_items oi ON oi.product_id = p.id
WHERE oi.id IS NULL;

-- ============================================================
-- 3. Indexes: same query, with and without an index
-- ============================================================
-- EXPLAIN shows the plan. EXPLAIN ANALYZE also runs it and shows real timings.
-- On a tiny table Postgres prefers a Seq Scan (reading everything is cheaper than using an index).
-- The difference shows with thousands of rows — see "3b" to generate some.

EXPLAIN ANALYZE
SELECT * FROM orders
WHERE user_id = (SELECT id FROM users ORDER BY created_at LIMIT 1)
ORDER BY created_at DESC
LIMIT 10;
-- Look for "Index Scan using orders_user_created_idx" (good) vs "Seq Scan on orders" + "Sort" (reads
-- the whole table, then sorts).

-- 3b. Make a throwaway big table to see the effect clearly (safe: it is dropped at the end).
CREATE TEMP TABLE big_orders AS
SELECT gen_random_uuid() AS id,
       (SELECT id FROM users LIMIT 1) AS user_id,   -- all rows belong to one user; fine for the demo
       now() - (g || ' minutes')::interval AS created_at,
       (random() * 100)::numeric(10,2) AS total
FROM generate_series(1, 200000) g;

EXPLAIN ANALYZE SELECT * FROM big_orders WHERE id = (SELECT id FROM big_orders LIMIT 1 OFFSET 150000);
-- ^ Seq Scan: Postgres reads all 200 000 rows.

CREATE INDEX big_orders_id_idx ON big_orders (id);
ANALYZE big_orders;
EXPLAIN ANALYZE SELECT * FROM big_orders WHERE id = (SELECT id FROM big_orders LIMIT 1 OFFSET 150000);
-- ^ Index Scan: a handful of page reads, ~1000x faster. Cost: every INSERT/UPDATE must also
--   maintain the index, and it uses disk space. Index the columns you filter/join/sort by — not everything.

DROP TABLE big_orders;

-- ============================================================
-- 4. Composite index column order
-- ============================================================
-- orders_user_created_idx is (user_id, created_at DESC, id).
-- It serves:      WHERE user_id = ? ORDER BY created_at DESC          (equality first, then sort)
-- It does NOT help: WHERE created_at > ?  alone  (the leading column user_id is not constrained)
-- Rule of thumb: equality columns first, then range/sort columns.

-- ============================================================
-- 5. Constraints are the last line of defence (each of these must FAIL)
-- ============================================================
-- Run them one at a time; read the error message.
-- UPDATE products SET stock = -1 WHERE id = (SELECT id FROM products LIMIT 1);        -- CHECK stock >= 0
-- UPDATE orders   SET status = 'teleported' WHERE id = (SELECT id FROM orders LIMIT 1); -- CHECK status
-- INSERT INTO users (name, email, password_hash, role) VALUES ('x', 'ADMIN@example.com', 'x', 'customer');
--                                                                                     -- UNIQUE lower(email)
-- INSERT INTO orders (user_id, total) VALUES (gen_random_uuid(), 10);                  -- FK violation
-- DELETE FROM users WHERE id IN (SELECT user_id FROM orders LIMIT 1);                  -- ON DELETE RESTRICT

-- ============================================================
-- 6. Transactions (ACID): all or nothing
-- ============================================================
-- BEGIN;
--   UPDATE products SET stock = stock - 1 WHERE id = (SELECT id FROM products LIMIT 1) AND stock >= 1;
--   SELECT id, stock FROM products LIMIT 1;   -- you see the change inside your transaction
-- ROLLBACK;                                    -- ...and it never happened. (COMMIT would make it permanent.)
--
-- The conditional UPDATE is how the API avoids overselling:
--   UPDATE products SET stock = stock - :qty WHERE id = :id AND stock >= :qty;
-- "0 rows updated" means not enough stock. Check and change happen in ONE statement, so two buyers of
-- the last unit cannot both win. (Reading stock first and writing later would race.)
