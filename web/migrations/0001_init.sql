CREATE TABLE users (
  id TEXT PRIMARY KEY, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL, pass TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')), created INTEGER NOT NULL);
CREATE TABLE sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE INDEX sessions_user ON sessions(user_id);
-- One row per try, used to slow down password guessing and order spam.
CREATE TABLE attempts (k TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX attempts_k ON attempts(k, at);

CREATE TABLE shops (
  id TEXT PRIMARY KEY, owner TEXT UNIQUE REFERENCES users(id), name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'person', area TEXT NOT NULL DEFAULT '', street TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT 'wait' CHECK (state IN ('wait', 'ok', 'back', 'locked')), reason TEXT NOT NULL DEFAULT '',
  docs TEXT NOT NULL DEFAULT '[]', promos TEXT NOT NULL DEFAULT '{}', cats TEXT NOT NULL DEFAULT '[]', created INTEGER NOT NULL);
CREATE TABLE items (
  id TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id), name TEXT NOT NULL, price INTEGER NOT NULL CHECK (price > 0),
  cat TEXT NOT NULL, own TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', fabric TEXT NOT NULL DEFAULT '', wash TEXT NOT NULL DEFAULT '',
  colors TEXT NOT NULL, photos TEXT NOT NULL, video TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'wait' CHECK (status IN ('wait', 'live', 'off', 'back', 'gone')), reason TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL);
CREATE INDEX items_shop ON items(shop_id);
CREATE INDEX items_status ON items(status, created);
-- The CHECK is what stops overselling: an order that takes stock below zero fails as a whole.
CREATE TABLE stock (item_id TEXT NOT NULL REFERENCES items(id), color INTEGER NOT NULL, size INTEGER NOT NULL, n INTEGER NOT NULL CHECK (n >= 0), PRIMARY KEY (item_id, color, size));

CREATE TABLE vouchers (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), day TEXT NOT NULL, run INTEGER NOT NULL, value INTEGER NOT NULL, till TEXT NOT NULL, UNIQUE (user_id, day));
-- One checkout is one grp; each seller in it gets an order of their own.
CREATE TABLE orders (
  id TEXT PRIMARY KEY, grp TEXT NOT NULL, code TEXT NOT NULL UNIQUE, shop_id TEXT NOT NULL REFERENCES shops(id), user_id TEXT REFERENCES users(id),
  name TEXT NOT NULL, phone TEXT NOT NULL, area TEXT NOT NULL, street TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
  goods INTEGER NOT NULL, cut INTEGER NOT NULL, ship INTEGER NOT NULL, total INTEGER NOT NULL, fee INTEGER NOT NULL, voucher_id TEXT UNIQUE REFERENCES vouchers(id),
  state TEXT NOT NULL DEFAULT 'new' CHECK (state IN ('new', 'packing', 'shipping', 'done', 'cancelled', 'returned')), reason TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL, updated INTEGER NOT NULL, UNIQUE (grp, shop_id));
CREATE INDEX orders_shop ON orders(shop_id, created);
CREATE INDEX orders_user ON orders(user_id, created);
CREATE TABLE order_lines (order_id TEXT NOT NULL REFERENCES orders(id), item_id TEXT NOT NULL, name TEXT NOT NULL, photo TEXT NOT NULL, color INTEGER NOT NULL, size INTEGER NOT NULL, n INTEGER NOT NULL CHECK (n > 0), price INTEGER NOT NULL);
CREATE INDEX order_lines_order ON order_lines(order_id);

CREATE TABLE media (key TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, size INTEGER NOT NULL, created INTEGER NOT NULL);
CREATE INDEX media_user ON media(user_id, created);
CREATE TABLE settings (k TEXT PRIMARY KEY, v TEXT NOT NULL);

-- Chuse sells through a shop of its own, run by the admins.
INSERT INTO shops (id, name, state, promos, created) VALUES ('chuse', 'Chuse', 'ok', '{"combo":{"on":true,"two":5,"three":10},"ship":{"on":true,"min":299000}}', 0);
-- Nail and outside sellers start switched off: turn them on from the admin page when they are ready.
INSERT INTO settings (k, v) VALUES ('fee', '6'), ('ship', '25000'), ('openShops', 'false'), ('daily', 'true'), ('off', '["nail"]'), ('lines', '[]');
