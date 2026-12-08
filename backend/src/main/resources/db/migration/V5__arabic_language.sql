ALTER TABLE employees DROP CONSTRAINT ck_employees_preferred_language;
ALTER TABLE employees ADD CONSTRAINT ck_employees_preferred_language CHECK (preferred_language IN ('en', 'fr', 'ar'));
