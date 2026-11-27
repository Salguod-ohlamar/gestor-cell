-- Tabela de Usuários
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL, -- Armazenaremos o hash da senha
    role VARCHAR(50) NOT NULL,
    name VARCHAR(255) NOT NULL,
    permissions JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Produtos
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    categoria VARCHAR(100),
    marca VARCHAR(100),
    fornecedor VARCHAR(100),
    em_estoque INT NOT NULL DEFAULT 0,
    qtda_minima INT NOT NULL DEFAULT 0,
    preco NUMERIC(10, 2) NOT NULL,
    preco_final NUMERIC(10, 2) NOT NULL,
    markup VARCHAR(20),
    imagem TEXT,
    destaque BOOLEAN DEFAULT FALSE,
    tempo_de_garantia INT DEFAULT 0, -- em dias
    historico JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Serviços
CREATE TABLE services (
    id SERIAL PRIMARY KEY,
    servico VARCHAR(255) NOT NULL,
    fornecedor VARCHAR(100),
    marca VARCHAR(100),
    tipo_reparo VARCHAR(100),
    tecnico VARCHAR(100),
    preco NUMERIC(10, 2) NOT NULL,
    preco_final NUMERIC(10, 2) NOT NULL,
    markup VARCHAR(20),
    imagem TEXT,
    destaque BOOLEAN DEFAULT FALSE,
    tempo_de_garantia INT DEFAULT 0, -- em dias
    historico JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Clientes
CREATE TABLE clients (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    cpf VARCHAR(20) UNIQUE,
    phone VARCHAR(20),
    email VARCHAR(255),
    last_purchase TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Vendas
CREATE TABLE sales (
    id SERIAL PRIMARY KEY,
    receipt_code VARCHAR(50) UNIQUE,
    client_id INT REFERENCES clients(id),
    user_id INT REFERENCES users(id),
    vendedor_name VARCHAR(255),
    subtotal NUMERIC(10, 2) NOT NULL,
    discount_percentage NUMERIC(5, 2),
    discount_value NUMERIC(10, 2),
    total NUMERIC(10, 2) NOT NULL,
    payment_method VARCHAR(50),
    sale_date TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Itens da Venda (tabela de junção)
CREATE TABLE sale_items (
    id SERIAL PRIMARY KEY,
    sale_id INT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id INT REFERENCES products(id),
    service_id INT REFERENCES services(id),
    item_type VARCHAR(10) NOT NULL, -- 'produto' ou 'servico'
    quantity INT NOT NULL,
    item_name VARCHAR(255), -- Denormalizado para facilitar a geração de recibos
    unit_price NUMERIC(10, 2) NOT NULL,
    CONSTRAINT chk_item_link CHECK (product_id IS NOT NULL OR service_id IS NOT NULL)
);

-- Tabela de Log de Atividades
CREATE TABLE activity_log (
    id SERIAL PRIMARY KEY,
    admin_name VARCHAR(255),
    action VARCHAR(255),
    details TEXT,
    "timestamp" TIMESTAMPTZ DEFAULT NOW()
);

-- Função e Triggers para atualizar o campo 'updated_at' automaticamente
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_timestamp BEFORE UPDATE ON products FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();
CREATE TRIGGER set_timestamp BEFORE UPDATE ON services FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();
CREATE TRIGGER set_timestamp BEFORE UPDATE ON clients FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();

-- Orçamentos. Em bancos existentes, aplique api/migrations/20261127_quotes.sql.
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

-- Configuração pública da quantidade de produtos exibidos por categoria.
-- Em bancos existentes, aplique api/migrations/20261127_homepage_display.sql.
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