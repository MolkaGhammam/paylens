CREATE TABLE app_user (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username      VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    full_name     VARCHAR(100) NOT NULL,
    full_name_ar  VARCHAR(100) NOT NULL,
    role          VARCHAR(10)  NOT NULL
        CONSTRAINT app_user_role_check CHECK (role IN ('EMPLOYEE', 'HR', 'PAYROLL', 'ADMIN')),
    employee_id   BIGINT,
    locale        CHAR(2)      NOT NULL DEFAULT 'fr'
        CONSTRAINT app_user_locale_check CHECK (locale IN ('en', 'fr', 'ar'))
);

-- Demo users. Every password is "password".
INSERT INTO app_user (username, password_hash, full_name, full_name_ar, role) VALUES
('amira@medina-co.tn', '$2a$10$cPJ2f5r.N.S8vg6uhQKyveXeb.bqSpMcFHfiz3V01EN1HWU5A1R8m', 'Amira Ben Salah', 'أميرة بن صالح', 'EMPLOYEE'),
('karim@medina-co.tn', '$2a$10$cPJ2f5r.N.S8vg6uhQKyveXeb.bqSpMcFHfiz3V01EN1HWU5A1R8m', 'Karim Haddad', 'كريم حداد', 'HR'),
('leila@medina-co.tn', '$2a$10$cPJ2f5r.N.S8vg6uhQKyveXeb.bqSpMcFHfiz3V01EN1HWU5A1R8m', 'Leila Trabelsi', 'ليلى الطرابلسي', 'PAYROLL'),
('sami@medina-co.tn', '$2a$10$cPJ2f5r.N.S8vg6uhQKyveXeb.bqSpMcFHfiz3V01EN1HWU5A1R8m', 'Sami Mansour', 'سامي المنصور', 'ADMIN');
