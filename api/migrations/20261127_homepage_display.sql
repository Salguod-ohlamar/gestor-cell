CREATE TABLE IF NOT EXISTS homepage_settings (
    id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    products_per_category SMALLINT NOT NULL DEFAULT 4
        CHECK (products_per_category BETWEEN 1 AND 8),
    updated_by INT REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO homepage_settings (id, products_per_category)
VALUES (1, 4)
ON CONFLICT (id) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_products_featured_name
    ON products (nome) WHERE destaque = TRUE;
CREATE INDEX IF NOT EXISTS idx_services_featured_name
    ON services (servico) WHERE destaque = TRUE;
