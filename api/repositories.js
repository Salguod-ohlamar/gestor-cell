import db from './db.js';

export const query = (text, params) => db.query(text, params);

export const withTransaction = async (operation) => {
    const client = await db.getClient();
    let transactionStarted = false;
    try {
        await client.query('BEGIN');
        transactionStarted = true;
        const result = await operation(client);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        if (transactionStarted) await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

export const productsRepository = {
    async list() {
        const { rows } = await query('SELECT * FROM products ORDER BY nome ASC');
        return rows;
    },
    async search(term) {
        const { rows } = await query(`
            SELECT * FROM products
            WHERE nome ILIKE $1 AND em_estoque > 0
            ORDER BY nome ASC LIMIT 20
        `, [`%${term}%`]);
        return rows;
    },
    async create(values) {
        const { rows } = await query(`
            INSERT INTO products (
                nome, categoria, marca, fornecedor, em_estoque, qtda_minima,
                preco, preco_final, markup, imagem, destaque, tempo_de_garantia, historico
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            RETURNING *
        `, values);
        return rows[0];
    },
    async update(id, values) {
        const { rows } = await query(`
            UPDATE products SET
                nome = $1, categoria = $2, marca = $3, fornecedor = $4, em_estoque = $5, qtda_minima = $6,
                preco = $7, preco_final = $8, markup = $9, imagem = $10, destaque = $11, tempo_de_garantia = $12,
                historico = $13, updated_at = NOW()
            WHERE id = $14 RETURNING *
        `, [...values, id]);
        return rows[0] || null;
    },
    async hasSales(id) {
        const { rows } = await query('SELECT 1 FROM sale_items WHERE product_id = $1 LIMIT 1', [id]);
        return rows.length > 0;
    },
    async delete(id) {
        const { rows, rowCount } = await query('DELETE FROM products WHERE id = $1 RETURNING nome', [id]);
        return { row: rows[0], rowCount };
    },
};

export const servicesRepository = {
    async list() {
        const { rows } = await query('SELECT * FROM services ORDER BY servico ASC');
        return rows;
    },
    async search(term) {
        const { rows } = await query(`
            SELECT * FROM services WHERE servico ILIKE $1 ORDER BY servico ASC LIMIT 20
        `, [`%${term}%`]);
        return rows;
    },
    async create(values) {
        const { rows } = await query(`
            INSERT INTO services (
                servico, fornecedor, marca, tipo_reparo, tecnico,
                preco, preco_final, markup, imagem, destaque, tempo_de_garantia, historico
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            RETURNING *
        `, values);
        return rows[0];
    },
    async update(id, values) {
        const { rows } = await query(`
            UPDATE services SET
                servico = $1, fornecedor = $2, marca = $3, tipo_reparo = $4, tecnico = $5,
                preco = $6, preco_final = $7, markup = $8, imagem = $9, destaque = $10, tempo_de_garantia = $11,
                historico = $12, updated_at = NOW()
            WHERE id = $13 RETURNING *
        `, [...values, id]);
        return rows[0] || null;
    },
    async hasSales(id) {
        const { rows } = await query('SELECT 1 FROM sale_items WHERE service_id = $1 LIMIT 1', [id]);
        return rows.length > 0;
    },
    async delete(id) {
        const { rows, rowCount } = await query('DELETE FROM services WHERE id = $1 RETURNING servico', [id]);
        return { row: rows[0], rowCount };
    },
};

export const bannersRepository = {
    async list(activeOnly) {
        const filter = activeOnly ? ' WHERE is_active = TRUE' : '';
        const { rows } = await query(`SELECT * FROM banners${filter} ORDER BY sort_order ASC, created_at DESC`);
        return rows;
    },
    async create(values) {
        const { rows } = await query(`
            INSERT INTO banners (title, text, image_url, link_url, is_active, sort_order)
            VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
        `, values);
        return rows[0];
    },
    async update(id, values) {
        const { rows } = await query(`
            UPDATE banners SET
                title = $1, text = $2, image_url = $3, link_url = $4, is_active = $5, sort_order = $6,
                updated_at = NOW()
            WHERE id = $7 RETURNING *
        `, [...values, id]);
        return rows[0] || null;
    },
    async delete(id) {
        return query('DELETE FROM banners WHERE id = $1', [id]);
    },
};

export const authRepository = {
    async findUserByEmail(email) {
        const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
        return rows[0] || null;
    },
    async findForRecovery(email, name) {
        const { rows } = await query(
            'SELECT id FROM users WHERE lower(email) = $1 AND lower(name) = $2',
            [email, name],
        );
        return rows;
    },
};

export const usersRepository = {
    async findById(id) {
        const { rows } = await query('SELECT * FROM users WHERE id = $1', [id]);
        return rows[0] || null;
    },
    async findAuthDataById(id) {
        const { rows } = await query(
            'SELECT id, name, role, permissions FROM users WHERE id = $1',
            [id],
        );
        return rows[0] || null;
    },
    async findEmail(email) {
        const { rows } = await query('SELECT id FROM users WHERE email = $1', [email]);
        return rows[0] || null;
    },
    async findEmailExceptId(email, id) {
        const { rows } = await query('SELECT id FROM users WHERE lower(email) = $1 AND id != $2', [email, id]);
        return rows[0] || null;
    },
    async create(values) {
        const { rows } = await query(`
            INSERT INTO users (name, email, password_hash, role, permissions, title)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING id, name, email, role, permissions, title
        `, values);
        return rows[0];
    },
    async list(requestingUser) {
        const statement = requestingUser.role === 'root'
            ? 'SELECT id, name, email, role, permissions, title FROM users ORDER BY name ASC'
            : 'SELECT id, name, email, role, permissions, title FROM users WHERE role <> $1 ORDER BY name ASC';
        const { rows } = await query(statement, requestingUser.role === 'root' ? [] : ['root']);
        return rows;
    },
    async update(id, fields) {
        const { assignments, values } = fields;
        values.push(id);
        const { rows } = await query(
            `UPDATE users SET ${assignments.join(', ')} WHERE id = $${values.length} RETURNING id, name, email, role, permissions, title`,
            values,
        );
        return rows[0] || null;
    },
    async setPassword(id, passwordHash) {
        return query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, id]);
    },
    async delete(id) {
        return query('DELETE FROM users WHERE id = $1', [id]);
    },
};

export const clientsRepository = {
    async list() {
        const { rows } = await query('SELECT * FROM clients ORDER BY name ASC');
        return rows;
    },
    async search(cpf) {
        const { rows } = await query('SELECT * FROM clients WHERE cpf = $1', [cpf]);
        return rows[0] || null;
    },
    async findByCpf(cpf) {
        const { rows } = await query('SELECT id FROM clients WHERE cpf = $1', [cpf]);
        return rows[0] || null;
    },
    async findByCpfExceptId(cpf, id) {
        const { rows } = await query('SELECT id FROM clients WHERE cpf = $1 AND id != $2', [cpf, id]);
        return rows[0] || null;
    },
    async create(values) {
        const { rows } = await query(
            'INSERT INTO clients (name, cpf, phone, email) VALUES ($1, $2, $3, $4) RETURNING *',
            values,
        );
        return rows[0];
    },
    async update(id, values) {
        const { rows } = await query(`
            UPDATE clients SET name = $1, cpf = $2, phone = $3, email = $4, updated_at = NOW()
            WHERE id = $5 RETURNING *
        `, [...values, id]);
        return rows[0] || null;
    },
    async deleteWithSales(id) {
        return withTransaction(async client => {
            const { rows: clients, rowCount } = await client.query('SELECT name FROM clients WHERE id = $1', [id]);
            if (rowCount === 0) return null;
            await client.query('DELETE FROM sales WHERE client_id = $1', [id]);
            await client.query('DELETE FROM clients WHERE id = $1', [id]);
            return clients[0].name;
        });
    },
};

export const salesRepository = {
    async list(requestingUser) {
        let statement = `
            SELECT
                s.id,
                s.receipt_code AS "receiptCode",
                s.client_id AS "clienteId",
                c.name AS "customer",
                c.cpf AS "customerCpf",
                c.phone AS "customerPhone",
                c.email AS "customerEmail",
                s.user_id AS "userId",
                s.vendedor_name AS "vendedor",
                s.subtotal,
                s.discount_percentage AS "discountPercentage",
                s.discount_value AS "discountValue",
                s.total,
                s.payment_method AS "paymentMethod",
                s.sale_date AS "date",
                json_agg(json_build_object(
                    'id', COALESCE(si.product_id, si.service_id),
                    'type', si.item_type,
                    'nome', si.item_name,
                    'servico', si.item_name,
                    'quantity', si.quantity,
                    'precoFinal', si.unit_price,
                    'tempoDeGarantia', COALESCE(p.tempo_de_garantia, sv.tempo_de_garantia, 0)
                )) AS items
            FROM sales s
            JOIN sale_items si ON s.id = si.sale_id
            LEFT JOIN clients c ON s.client_id = c.id AND c.id IS NOT NULL
            LEFT JOIN products p ON si.product_id = p.id
            LEFT JOIN services sv ON si.service_id = sv.id
        `;
        let params = [];
        if (requestingUser.role === 'admin') {
            statement += ` WHERE s.vendedor_name NOT IN (SELECT name FROM users WHERE role = 'root')`;
        } else if (requestingUser.role !== 'root') {
            statement += ' WHERE s.vendedor_name = $1';
            params = [requestingUser.name];
        }
        statement += ' GROUP BY s.id, c.id ORDER BY s.sale_date DESC;';
        const { rows } = await query(statement, params);
        return rows.map(sale => ({ ...sale, total: parseFloat(sale.total) }));
    },
    async create(data, userId, receiptCode) {
        return withTransaction(async client => {
            let clientId = null;
            if (data.customerCpf) {
                const { rows: existingClients } = await client.query(
                    'SELECT id FROM clients WHERE cpf = $1',
                    [data.customerCpf],
                );
                if (existingClients.length > 0) {
                    clientId = existingClients[0].id;
                    await client.query(
                        'UPDATE clients SET last_purchase = NOW(), phone = $1, email = $2, name = $3 WHERE id = $4',
                        [data.customerPhone, data.customerEmail, data.customer, clientId],
                    );
                } else {
                    const { rows } = await client.query(`
                        INSERT INTO clients (name, cpf, phone, email, last_purchase)
                        VALUES ($1, $2, $3, $4, NOW()) RETURNING id
                    `, [data.customer, data.customerCpf, data.customerPhone, data.customerEmail]);
                    clientId = rows[0].id;
                }
            }

            const { rows: sales } = await client.query(`
                INSERT INTO sales (
                    receipt_code, client_id, user_id, vendedor_name, subtotal,
                    discount_percentage, discount_value, total, payment_method
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                RETURNING id, sale_date
            `, [
                receiptCode, clientId, userId, data.vendedor, data.subtotal,
                data.discountPercentage, data.discountValue, data.total, data.paymentMethod,
            ]);
            const sale = sales[0];

            for (const item of data.items) {
                await client.query(`
                    INSERT INTO sale_items (sale_id, product_id, service_id, item_type, quantity, item_name, unit_price)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                `, [
                    sale.id,
                    item.type === 'produto' ? item.id : null,
                    item.type === 'servico' ? item.id : null,
                    item.type,
                    item.quantity,
                    item.nome || item.servico,
                    item.precoFinal,
                ]);

                if (item.type === 'produto') {
                    const { rows: products } = await client.query(
                        'SELECT em_estoque FROM products WHERE id = $1 FOR UPDATE',
                        [item.id],
                    );
                    if (products[0].em_estoque < item.quantity) {
                        throw new Error(`Estoque insuficiente para o produto "${item.nome || item.servico}".`);
                    }
                    const historyEntry = {
                        data: new Date(),
                        acao: 'Venda Realizada',
                        detalhes: `Venda de ${item.quantity} unidade(s). Venda Cód: ${receiptCode}.`,
                    };
                    await client.query(`
                        UPDATE products SET em_estoque = em_estoque - $1, historico = historico || $2::jsonb
                        WHERE id = $3
                    `, [item.quantity, JSON.stringify(historyEntry), item.id]);
                }
            }

            return { id: sale.id, clienteId: clientId, date: sale.sale_date };
        });
    },
};

export const reportsRepository = {
    async salesByUser(userId, startDate, endDate) {
        const { rows } = await query(`
            SELECT
                s.id,
                s.receipt_code AS "receiptCode",
                s.client_id AS "clienteId",
                c.name AS "customer",
                s.total,
                s.payment_method AS "paymentMethod",
                s.sale_date AS "date",
                json_agg(json_build_object(
                    'id', COALESCE(si.product_id, si.service_id),
                    'type', si.item_type,
                    'nome', si.item_name,
                    'servico', si.item_name,
                    'quantity', si.quantity,
                    'precoFinal', si.unit_price
                )) AS items
            FROM sales s
            JOIN sale_items si ON s.id = si.sale_id
            LEFT JOIN clients c ON s.client_id = c.id
            WHERE s.user_id = $1 AND s.sale_date >= $2 AND s.sale_date <= $3
            GROUP BY s.id, c.id
            ORDER BY s.sale_date ASC
        `, [userId, startDate, endDate]);
        return rows;
    },
    async dreSales(startDate, endDate) {
        const { rows } = await query(
            'SELECT SUM(total) as total_revenue, SUM(discount_value) as total_discount FROM sales WHERE sale_date >= $1 AND sale_date <= $2',
            [startDate, endDate],
        );
        return rows[0];
    },
    async dreCosts(startDate, endDate) {
        const { rows } = await query(`
            SELECT SUM(
                CASE
                    WHEN si.item_type = 'produto' THEN si.quantity * p.preco
                    WHEN si.item_type = 'servico' THEN si.quantity * s.preco
                    ELSE 0
                END
            ) as total_cost
            FROM sale_items si
            JOIN sales ON si.sale_id = sales.id
            LEFT JOIN products p ON si.product_id = p.id AND si.item_type = 'produto'
            LEFT JOIN services s ON si.service_id = s.id AND si.item_type = 'servico'
            WHERE sales.sale_date >= $1 AND sales.sale_date <= $2
        `, [startDate, endDate]);
        return rows[0];
    },
};
