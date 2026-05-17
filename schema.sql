-- Schema for Spice Haven restaurant project

-- Table: menu
CREATE TABLE IF NOT EXISTS menu (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL,
  category TEXT,
  tag TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table: orders
CREATE TABLE IF NOT EXISTS orders (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  location TEXT NOT NULL,
  notes TEXT,
  total_amount INTEGER NOT NULL,
  items JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Example menu item insertions
-- INSERT INTO menu (title, description, price, category, tag)
-- VALUES
--   ('Butter Chicken Biryani', 'Fragrant basmati rice with tender chicken simmered in a rich buttery sauce.', 720, 'Main', 'Chef’s Special'),
--   ('Grilled Paneer Tikka', 'Smoky paneer cubes marinated in spices and roasted to golden perfection.', 540, 'Vegetarian', 'Popular');
