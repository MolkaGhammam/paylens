ALTER TABLE employees ADD COLUMN first_name VARCHAR(50);
ALTER TABLE employees ADD COLUMN last_name VARCHAR(50);
ALTER TABLE employees ADD COLUMN phone VARCHAR(30);
ALTER TABLE employees ADD COLUMN preferred_language VARCHAR(2) NOT NULL DEFAULT 'en';
ALTER TABLE employees ADD CONSTRAINT ck_employees_preferred_language CHECK (preferred_language IN ('en', 'fr'));
