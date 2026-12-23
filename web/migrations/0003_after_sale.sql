-- What happens after an order is placed: returns, reviews and penalty points.
-- ask: waiting for the shop. refused / agreed: the shop answered. chuse: waiting for an admin. refunded / closed: over.
CREATE TABLE returns (order_id TEXT PRIMARY KEY REFERENCES orders(id), shop_id TEXT NOT NULL REFERENCES shops(id),
  state TEXT NOT NULL DEFAULT 'ask' CHECK (state IN ('ask', 'agreed', 'refused', 'chuse', 'refunded', 'closed')),
  reason TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', answer TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE INDEX returns_shop ON returns(shop_id, state);
CREATE TABLE reviews (id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), item_id TEXT NOT NULL, shop_id TEXT NOT NULL REFERENCES shops(id), who TEXT NOT NULL,
  stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5), fit TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '', bought TEXT NOT NULL DEFAULT '', reply TEXT NOT NULL DEFAULT '',
  hidden INTEGER NOT NULL DEFAULT 0, edited INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, UNIQUE (order_id, item_id));
CREATE INDEX reviews_item ON reviews(item_id, hidden);
CREATE INDEX reviews_shop ON reviews(shop_id, created);
CREATE TABLE strikes (id TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id), points INTEGER NOT NULL, why TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX strikes_shop ON strikes(shop_id, created);
CREATE INDEX orders_state ON orders(state, updated);
