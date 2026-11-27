CREATE TABLE IF NOT EXISTS quotes (
    id SERIAL PRIMARY KEY,
    quote_code VARCHAR(32) UNIQUE NOT NULL,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    seller_name VARCHAR(255) NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    customer_cpf VARCHAR(20),
    customer_phone VARCHAR(30),
    customer_email VARCHAR(255),
    validity_days SMALLINT NOT NULL CHECK (validity_days BETWEEN 1 AND 365),
    expires_at DATE NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'issued'
        CHECK (status IN ('issued', 'converted')),
    sale_id INT REFERENCES sales(id) ON DELETE SET NULL,
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
    total NUMERIC(10, 2) NOT NULL CHECK (total >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quote_items (
    id SERIAL PRIMARY KEY,
    quote_id INT NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
    product_id INT REFERENCES products(id) ON DELETE SET NULL,
    service_id INT REFERENCES services(id) ON DELETE SET NULL,
    item_type VARCHAR(10) NOT NULL CHECK (item_type IN ('produto', 'servico')),
    item_name VARCHAR(255) NOT NULL,
    quantity INT NOT NULL CHECK (quantity BETWEEN 1 AND 1000),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    warranty_days INT NOT NULL DEFAULT 0 CHECK (warranty_days >= 0),
    CHECK (
        (item_type = 'produto' AND service_id IS NULL)
        OR (item_type = 'servico' AND product_id IS NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_quotes_user_created
    ON quotes (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotes_created
    ON quotes (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quote_items_quote
    ON quote_items (quote_id);
