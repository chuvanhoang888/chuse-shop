-- Which colour a photo shows: {"photo/abc.jpg": 4}. Photos left out show every colour.
ALTER TABLE items ADD COLUMN shades TEXT NOT NULL DEFAULT '{}';
