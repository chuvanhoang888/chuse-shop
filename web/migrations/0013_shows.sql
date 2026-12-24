-- The duck a buyer raises. fed: days it was fed in all, never lost by staying away. last: the last of those days in Viet Nam.
CREATE TABLE pets (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL DEFAULT '', fed INTEGER NOT NULL DEFAULT 0, last TEXT NOT NULL DEFAULT '', wear TEXT NOT NULL DEFAULT 'plain');
-- Only the month a child was born, given by the parent for the birthday gift. told: the last year they were reminded.
CREATE TABLE births (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12), told INTEGER NOT NULL DEFAULT 0);
-- kind: 'day' from the daily pocket, 'gift' for a birthday (its day is 'sn' and the year, so one a year). min: goods needed before it counts.
ALTER TABLE vouchers ADD COLUMN kind TEXT NOT NULL DEFAULT 'day';
ALTER TABLE vouchers ADD COLUMN min INTEGER NOT NULL DEFAULT 149000;
