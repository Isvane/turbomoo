TRUNCATE TABLE animals;

ALTER TABLE users
RENAME COLUMN name TO username;

ALTER TABLE users
ADD CONSTRAINT users_username_unique UNIQUE (username);

ALTER TABLE animals
ADD COLUMN seller_username TEXT NOT NULL
REFERENCES users(username) ON UPDATE CASCADE ON DELETE CASCADE;
