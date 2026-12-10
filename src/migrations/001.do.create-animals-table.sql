CREATE TABLE animals (
    id UUID PRIMARY KEY,
    name VARCHAR(255),
    species VARCHAR(50) NOT NULL
        CHECK (species IN ('cow', 'sheep', 'duck', 'chicken', 'pig', 'horse')),
    gender VARCHAR(20) NOT NULL
        CHECK (gender IN ('male', 'female')),
    age INTEGER NOT NULL CHECK (age >= 0),
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0)
);
