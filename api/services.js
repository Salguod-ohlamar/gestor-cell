import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import { getDefaultPermissions, PERMISSION_GROUPS, USER_ROLES } from './permissions.js';
import { AppError } from './errors.js';
import {
    authRepository,
    bannersRepository,
    clientsRepository,
    homepageSettingsRepository,
    productsRepository,
    quotesRepository,
    reportsRepository,
    salesRepository,
    servicesRepository,
    usersRepository,
} from './repositories.js';

const mapProduct = (product, includeHistory = false) => ({
    id: product.id,
    nome: product.nome,
    categoria: product.categoria,
    marca: product.marca,
    fornecedor: product.fornecedor,
    emEstoque: product.em_estoque,
    qtdaMinima: product.qtda_minima,
    preco: parseFloat(String(product.preco).replace(',', '.')),
    precoFinal: parseFloat(String(product.preco_final).replace(',', '.')),
    markup: product.markup,
    imagem: product.imagem,
    destaque: !!product.destaque,
    tempoDeGarantia: product.tempo_de_garantia,
    ...(includeHistory ? { historico: product.historico } : {}),
});

const mapPublicProduct = product => ({
    id: product.id,
    nome: product.nome,
    categoria: product.categoria,
    marca: product.marca,
    precoFinal: parseFloat(String(product.preco_final).replace(',', '.')),
    imagem: product.imagem,
    destaque: !!product.destaque,
});

const mapService = (service, includeHistory = false) => ({
    id: service.id,
    servico: service.servico,
    fornecedor: service.fornecedor,
    marca: service.marca,
    tipoReparo: service.tipo_reparo,
    tecnico: service.tecnico,
    preco: parseFloat(String(service.preco).replace(',', '.')),
    precoFinal: parseFloat(String(service.preco_final).replace(',', '.')),
    markup: service.markup,
    imagem: service.imagem,
    destaque: !!service.destaque,
    tempoDeGarantia: service.tempo_de_garantia,
    ...(includeHistory ? { historico: service.historico } : {}),
});

const mapPublicService = service => ({
    id: service.id,
    servico: service.servico,
    tipoReparo: service.tipo_reparo,
    precoFinal: parseFloat(String(service.preco_final).replace(',', '.')),
    imagem: service.imagem,
    destaque: !!service.destaque,
});

export const productsService = {
    async listPublic() {
        return (await productsRepository.listFeatured()).map(mapPublicProduct);
    },
    async list(user) {
        const includeHistory = user?.permissions?.viewProductHistory === true;
        return (await productsRepository.list()).map(product => mapProduct(product, includeHistory));
    },
    async search(term, user) {
        if (!term) return [];
        const includeHistory = user?.permissions?.viewProductHistory === true;
        return (await productsRepository.search(term)).map(product => mapProduct(product, includeHistory));
    },
    async create(input, user) {
        const history = [{
            data: new Date(),
            acao: 'Produto Criado',
            detalhes: `Produto "${input.nome}" criado com estoque inicial de ${input.emEstoque}.`,
        }];
        const row = await productsRepository.create([
            input.nome, input.categoria, input.marca, input.fornecedor,
            parseInt(input.emEstoque, 10), parseInt(input.qtdaMinima, 10),
            parseFloat(input.preco), parseFloat(input.precoFinal), input.markup,
            input.imagem, !!input.destaque, parseInt(input.tempoDeGarantia, 10) || 0,
            JSON.stringify(history),
        ]);
        return mapProduct(row, user?.permissions?.viewProductHistory === true);
    },
    async update(id, input, user) {
        const row = await productsRepository.update(id, [
            input.nome, input.categoria, input.marca, input.fornecedor,
            parseInt(input.emEstoque, 10), parseInt(input.qtdaMinima, 10),
            parseFloat(input.preco), parseFloat(input.precoFinal), input.markup,
            input.imagem, !!input.destaque, parseInt(input.tempoDeGarantia, 10) || 0,
            JSON.stringify(input.historico),
        ]);
        if (!row) throw new AppError(404, 'Produto não encontrado.');
        return mapProduct(row, user?.permissions?.viewProductHistory === true);
    },
    async delete(id) {
        if (await productsRepository.hasSales(id)) {
            throw new AppError(409, 'Não é possível excluir o produto pois ele possui vendas associadas.');
        }
        const result = await productsRepository.delete(id);
        if (!result.rowCount) throw new AppError(404, 'Produto não encontrado.');
        return { message: `Produto "${result.row.nome}" excluído com sucesso.` };
    },
};

export const servicesService = {
    async listPublic() {
        return (await servicesRepository.listFeatured()).map(mapPublicService);
    },
    async list(user) {
        const includeHistory = user?.permissions?.viewServiceHistory === true;
        return (await servicesRepository.list()).map(service => mapService(service, includeHistory));
    },
    async search(term, user) {
        if (!term) return [];
        const includeHistory = user?.permissions?.viewServiceHistory === true;
        return (await servicesRepository.search(term)).map(service => mapService(service, includeHistory));
    },
    async create(input, user) {
        const history = [{
            data: new Date(),
            acao: 'Serviço Criado',
            detalhes: `Serviço "${input.servico}" criado.`,
        }];
        const row = await servicesRepository.create([
            input.servico, input.fornecedor, input.marca, input.tipoReparo, input.tecnico,
            parseFloat(input.preco), parseFloat(input.precoFinal), input.markup, input.imagem,
            !!input.destaque, parseInt(input.tempoDeGarantia, 10) || 0, JSON.stringify(history),
        ]);
        return mapService(row, user?.permissions?.viewServiceHistory === true);
    },
    async update(id, input, user) {
        const row = await servicesRepository.update(id, [
            input.servico, input.fornecedor, input.marca, input.tipoReparo, input.tecnico,
            parseFloat(input.preco), parseFloat(input.precoFinal), input.markup, input.imagem,
            !!input.destaque, parseInt(input.tempoDeGarantia, 10) || 0, JSON.stringify(input.historico),
        ]);
        if (!row) throw new AppError(404, 'Serviço não encontrado.');
        return mapService(row, user?.permissions?.viewServiceHistory === true);
    },
    async delete(id) {
        if (await servicesRepository.hasSales(id)) {
            throw new AppError(409, 'Não é possível excluir o serviço pois ele possui vendas associadas.');
        }
        const result = await servicesRepository.delete(id);
        if (!result.rowCount) throw new AppError(404, 'Serviço não encontrado.');
        return { message: `Serviço "${result.row.servico}" excluído com sucesso.` };
    },
};

export const bannersService = {
    list: () => bannersRepository.list(true),
    listAll: () => bannersRepository.list(false),
    async create(input) {
        return bannersRepository.create([
            input.title, input.text, input.image_url, input.link_url, input.is_active, input.sort_order || 0,
        ]);
    },
    async update(id, input) {
        const row = await bannersRepository.update(id, [
            input.title, input.text, input.image_url, input.link_url, input.is_active, input.sort_order || 0,
        ]);
        if (!row) throw new AppError(404, 'Banner não encontrado.');
        return row;
    },
    async delete(id) {
        const result = await bannersRepository.delete(id);
        if (!result.rowCount) throw new AppError(404, 'Banner não encontrado.');
        return { message: 'Banner excluído com sucesso.' };
    },
};

const DEFAULT_PRODUCTS_PER_CATEGORY = 4;
const MAX_PRODUCTS_PER_CATEGORY = 8;

export const homepageSettingsService = {
    async get() {
        const settings = await homepageSettingsRepository.get();
        return {
            productsPerCategory: Number(settings?.productsPerCategory) || DEFAULT_PRODUCTS_PER_CATEGORY,
        };
    },
    async update(input, requestingUser) {
        const productsPerCategory = Number(input?.productsPerCategory);
        if (!Number.isInteger(productsPerCategory)
            || productsPerCategory < 1
            || productsPerCategory > MAX_PRODUCTS_PER_CATEGORY) {
            throw new AppError(400, 'A quantidade deve estar entre 1 e 8 produtos por categoria.');
        }

        const settings = await homepageSettingsRepository.updateProductsPerCategory(
            productsPerCategory,
            requestingUser.id,
        );
        return { productsPerCategory: Number(settings.productsPerCategory) };
    },
};

export const authService = {
    async login(input) {
        const user = await authRepository.findUserByEmail(input.email.toLowerCase());
        if (!user || !(await bcrypt.compare(input.password, user.password_hash))) {
            throw new AppError(401, 'Credenciais inválidas.');
        }
        const permissions = { ...getDefaultPermissions(user.role), ...(user.permissions || {}) };
        if (user.role === USER_ROLES.ROOT) {
            Object.values(PERMISSION_GROUPS).forEach(group => {
                Object.keys(group.permissions).forEach(permission => { permissions[permission] = true; });
            });
        }
        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: '8h' },
        );
        const { password_hash, ...userWithoutPassword } = user;
        return { token, user: { ...userWithoutPassword, permissions } };
    },
    async recover(input) {
        const rows = await authRepository.findForRecovery(input.email.toLowerCase(), input.name.toLowerCase());
        if (rows.length > 0) {
            console.log(`Solicitação de recuperação de senha para: ${input.email}`);
        } else {
            console.log(`Tentativa falha de recuperação de senha para: ${input.email}`);
        }
        return { message: 'Se um usuário com esse email e nome existir, um link de recuperação foi enviado.' };
    },
};

export const usersService = {
    async create(input) {
        const email = input.email.toLowerCase();
        if (await usersRepository.findEmail(email)) throw new AppError(409, 'Este email já está cadastrado.');
        const passwordHash = await bcrypt.hash(input.password, await bcrypt.genSalt(10));
        const role = USER_ROLES.USER;
        return usersRepository.create([
            input.name, email, passwordHash, role, JSON.stringify(getDefaultPermissions(role)), input.title || 'Vendedor',
        ]);
    },
    async resetPassword(id, requestingUser) {
        const target = await usersRepository.findById(id);
        if (!target) throw new AppError(404, 'Usuário não encontrado.');
        if (target.role === USER_ROLES.ROOT) throw new AppError(403, 'Não é possível resetar a senha do usuário root.');
        if (target.role === USER_ROLES.ADMIN && requestingUser.role !== USER_ROLES.ROOT) {
            throw new AppError(403, 'Apenas o usuário root pode resetar a senha de um administrador.');
        }
        const newPassword = Math.random().toString(36).slice(-8);
        const passwordHash = await bcrypt.hash(newPassword, await bcrypt.genSalt(10));
        await usersRepository.setPassword(id, passwordHash);
        return { message: `Senha de ${target.name} resetada com sucesso.`, newPassword };
    },
    async list(requestingUser) {
        if (requestingUser.permissions?.manageUsers !== true) {
            throw new AppError(403, 'Acesso negado. Permissão para gerenciar usuários insuficiente.');
        }
        return usersRepository.list(requestingUser);
    },
    async update(id, input, requestingUser) {
        if (requestingUser.permissions?.manageUsers !== true) {
            throw new AppError(403, 'Acesso negado. Permissão para gerenciar usuários insuficiente.');
        }
        const target = await usersRepository.findById(id);
        if (!target) throw new AppError(404, 'Usuário não encontrado.');
        if (target.role === USER_ROLES.ROOT) throw new AppError(403, 'O usuário root não pode ser editado.');
        if (target.role === USER_ROLES.ADMIN && requestingUser.role !== USER_ROLES.ROOT) {
            throw new AppError(403, 'Apenas o usuário root pode editar um administrador.');
        }
        if (input.email && await usersRepository.findEmailExceptId(input.email.toLowerCase(), id)) {
            throw new AppError(409, 'Este email já está em uso por outro usuário.');
        }

        const assignments = [];
        const values = [];
        const addField = (column, value) => {
            values.push(value);
            assignments.push(`${column} = $${values.length}`);
        };
        if (input.name) addField('name', input.name);
        if (input.email) addField('email', input.email.toLowerCase());
        if (input.title) addField('title', input.title);
        if (input.role === USER_ROLES.ADMIN && requestingUser.role === USER_ROLES.ROOT) addField('role', input.role);
        if (input.password) {
            addField('password_hash', await bcrypt.hash(input.password, await bcrypt.genSalt(10)));
        }
        if (input.permissions && requestingUser.role === USER_ROLES.ROOT) {
            addField('permissions', JSON.stringify(input.permissions));
        }
        if (assignments.length === 0) {
            throw new AppError(400, 'Nenhum dado para atualizar foi fornecido.');
        }
        return usersRepository.update(id, { assignments, values });
    },
    async delete(id, requestingUser) {
        if (requestingUser.permissions?.manageUsers !== true) {
            throw new AppError(403, 'Acesso negado. Permissão para gerenciar usuários insuficiente.');
        }
        const target = await usersRepository.findById(id);
        if (!target) throw new AppError(404, 'Usuário não encontrado.');
        if (target.role === USER_ROLES.ROOT) throw new AppError(403, 'O usuário root não pode ser excluído.');
        if (target.role === USER_ROLES.ADMIN && requestingUser.role !== USER_ROLES.ROOT) {
            throw new AppError(403, 'Apenas o usuário root pode excluir um administrador.');
        }
        await usersRepository.delete(id);
        return { message: `Usuário "${target.name}" excluído com sucesso.` };
    },
};

export const clientsService = {
    async list() {
        return (await clientsRepository.list()).map(client => ({
            id: client.id,
            name: client.name,
            cpf: client.cpf,
            phone: client.phone,
            email: client.email,
            lastPurchase: client.last_purchase || null,
        }));
    },
    async create(input) {
        if (await clientsRepository.findByCpf(input.cpf)) {
            throw new AppError(409, 'Este CPF/CNPJ já está cadastrado.');
        }
        return clientsRepository.create([input.name, input.cpf, input.phone, input.email]);
    },
    async update(id, input) {
        if (await clientsRepository.findByCpfExceptId(input.cpf, id)) {
            throw new AppError(409, 'Este CPF/CNPJ já está em uso por outro cliente.');
        }
        const row = await clientsRepository.update(id, [input.name, input.cpf, input.phone, input.email]);
        if (!row) throw new AppError(404, 'Cliente não encontrado.');
        return {
            id: row.id,
            name: row.name,
            cpf: row.cpf,
            phone: row.phone,
            email: row.email,
            lastPurchase: row.last_purchase,
        };
    },
    async delete(id) {
        const clientName = await clientsRepository.deleteWithSales(id);
        if (!clientName) throw new AppError(404, 'Cliente não encontrado.');
        return { message: `Cliente "${clientName}" e todo o seu histórico foram excluídos com sucesso.` };
    },
    async search(cpf) {
        const client = await clientsRepository.search(cpf);
        if (!client) throw new AppError(404, 'Cliente não encontrado.');
        return client;
    },
};

export const salesService = {
    list: requestingUser => salesRepository.list(requestingUser),
    async create(input, requestingUser) {
        const now = new Date();
        const receiptCode = `BC-${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        const sale = await salesRepository.create(input, requestingUser.id, receiptCode);
        return { id: sale.id, receiptCode, clienteId: sale.clienteId, date: sale.date, ...input };
    },
};

const parseQuoteItems = items => {
    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
        throw new AppError(400, 'O orçamento deve conter entre 1 e 100 itens.');
    }

    const normalizedItems = new Map();
    for (const item of items) {
        const id = Number(item?.id);
        const quantity = Number(item?.quantity);
        const expectedUnitPrice = Number(item?.expectedUnitPrice);
        if (!['produto', 'servico'].includes(item?.type)
            || !Number.isSafeInteger(id) || id < 1
            || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000
            || !Number.isFinite(expectedUnitPrice) || expectedUnitPrice < 0 || expectedUnitPrice > 99_999_999.99) {
            throw new AppError(400, 'Um ou mais itens do orçamento são inválidos.');
        }

        const expectedUnitPriceCents = Math.round(expectedUnitPrice * 100);
        const key = `${item.type}:${id}`;
        const existing = normalizedItems.get(key);
        if (existing && existing.expectedUnitPriceCents !== expectedUnitPriceCents) {
            throw new AppError(400, 'O mesmo item foi enviado com preços diferentes.');
        }
        const nextQuantity = (existing?.quantity || 0) + quantity;
        if (nextQuantity > 1000) {
            throw new AppError(400, 'A quantidade de um item não pode ultrapassar 1.000 unidades.');
        }
        normalizedItems.set(key, {
            id,
            type: item.type,
            quantity: nextQuantity,
            expectedUnitPriceCents,
        });
    }

    return [...normalizedItems.values()];
};

const normalizeQuoteInput = input => {
    const customerName = typeof input?.customerName === 'string' ? input.customerName.trim() : '';
    const customerCpf = typeof input?.customerCpf === 'string' ? input.customerCpf.trim() : '';
    const customerPhone = typeof input?.customerPhone === 'string' ? input.customerPhone.trim() : '';
    const customerEmail = typeof input?.customerEmail === 'string' ? input.customerEmail.trim() : '';
    const validityDays = Number(input?.validityDays);

    if (!customerName || customerName.length > 255) {
        throw new AppError(400, 'Informe o nome do cliente (até 255 caracteres).');
    }
    if (customerCpf.length > 20 || customerPhone.length > 30 || customerEmail.length > 255) {
        throw new AppError(400, 'Os dados de contato do cliente excedem o limite permitido.');
    }
    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
        throw new AppError(400, 'O e-mail do cliente é inválido.');
    }
    if (!Number.isSafeInteger(validityDays) || validityDays < 1 || validityDays > 365) {
        throw new AppError(400, 'A validade deve ser de 1 a 365 dias.');
    }

    const createdAt = new Date();
    const expiresAt = new Date(createdAt);
    expiresAt.setUTCDate(expiresAt.getUTCDate() + validityDays);
    const dateStamp = createdAt.toISOString().slice(0, 10).replace(/-/g, '');

    return {
        customerName,
        customerCpf: customerCpf || null,
        customerPhone: customerPhone || null,
        customerEmail: customerEmail || null,
        validityDays,
        expiresAt: expiresAt.toISOString().slice(0, 10),
        quoteCode: `ORC-${dateStamp}-${randomBytes(6).toString('hex').toUpperCase()}`,
        items: parseQuoteItems(input?.items),
    };
};

const makeReceiptCode = () => {
    const now = new Date();
    const dateStamp = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
    ].join('');
    return `BC-${dateStamp}-${randomBytes(6).toString('hex').toUpperCase()}`;
};

export const quotesService = {
    async catalog(query) {
        const search = typeof query.search === 'string' ? query.search.trim() : '';
        const type = query.type || 'all';
        const limit = Number(query.limit || 20);
        const offset = Number(query.offset || 0);
        const { items, total } = await quotesRepository.searchCatalog({ type, search, limit, offset });
        return {
            items: items.map(item => ({
                id: Number(item.id),
                type: item.type,
                name: item.name,
                category: item.category,
                unitPrice: Number(item.unitPrice),
                warrantyDays: Number(item.warrantyDays) || 0,
            })),
            total: Number(total),
            limit,
            offset,
        };
    },
    async list(query, requestingUser) {
        const canViewAll = requestingUser.role === USER_ROLES.ROOT
            || requestingUser.permissions?.viewAllQuotes === true
            || requestingUser.permissions?.manageQuotes === true;
        const result = await quotesRepository.list({
            userId: canViewAll ? null : requestingUser.id,
            search: typeof query.search === 'string' ? query.search.trim() : '',
            status: query.status || 'all',
            limit: Number(query.limit || 10),
            offset: Number(query.offset || 0),
        });
        return { ...result, total: Number(result.total) };
    },
    async create(input, requestingUser) {
        return quotesRepository.create(normalizeQuoteInput(input), requestingUser);
    },
    async delete(id) {
        const result = await quotesRepository.delete(id);
        if (!result) throw new AppError(404, 'Orçamento não encontrado ou não pode ser excluído.');
        return { message: 'Orçamento excluído com sucesso.' };
    },
    async convertToSale(id, input, requestingUser) {
        const canViewAll = requestingUser.role === USER_ROLES.ROOT
            || requestingUser.permissions?.viewAllQuotes === true
            || requestingUser.permissions?.manageQuotes === true;
        const result = await quotesRepository.convertToSale({
            id,
            requestingUser,
            canViewAll,
            paymentMethod: input.paymentMethod,
            receiptCode: makeReceiptCode(),
        });
        if (!result) throw new AppError(404, 'Orçamento não encontrado.');
        return result;
    },
};

export const reportsService = {
    async salesByUser(query) {
        const sales = (await reportsRepository.salesByUser(query.userId, query.startDate, query.endDate))
            .map(sale => ({ ...sale, total: parseFloat(sale.total) }));
        if (sales.length === 0) {
            return { sales: [], totalVendido: 0, totalVendas: 0, totalsByPaymentMethod: {} };
        }
        return {
            sales,
            totalVendido: sales.reduce((total, sale) => total + sale.total, 0),
            totalVendas: sales.length,
        };
    },
    async dre(query) {
        const [sales, costs] = await Promise.all([
            reportsRepository.dreSales(query.startDate, query.endDate),
            reportsRepository.dreCosts(query.startDate, query.endDate),
        ]);
        const totalRevenue = parseFloat(sales.total_revenue) || 0;
        const totalDiscount = parseFloat(sales.total_discount) || 0;
        const totalCost = parseFloat(costs.total_cost) || 0;
        return {
            period: { start: query.startDate, end: query.endDate },
            receitaBruta: totalRevenue + totalDiscount,
            deducoes: totalDiscount,
            receitaLiquida: totalRevenue,
            custoVendas: totalCost,
            lucroBruto: totalRevenue - totalCost,
        };
    },
};
