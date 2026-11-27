import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';

process.env.JWT_SECRET = 'middleware-test-secret';

const require = createRequire(new URL('../api/package.json', import.meta.url));
const jwt = require('jsonwebtoken');
const pg = require('pg');
const originalPoolConnect = pg.Pool.prototype.connect;
const originalConsoleLog = console.log;
console.log = () => {};
pg.Pool.prototype.connect = function (callback) {
    const client = { release() {} };
    if (callback) {
        callback(null, client, () => {});
        return;
    }
    return Promise.resolve(client);
};

let usersRepository;
let hasPermission;
let protect;
let salesRouter;
let clientsRouter;
let quotesRouter;
let homepageSettingsRouter;
let productsRouter;
let servicesRouter;
let productsRepository;
let servicesRepository;
let quotesRepository;
let homepageSettingsRepository;
let productsService;
let servicesService;
let quotesService;
let homepageSettingsService;
let usersService;
let getDefaultPermissions;
let USER_ROLES;
let PERMISSION_GROUPS;
let API_PERMISSION_KEYS;
let LOCAL_PERMISSION_KEYS;
let ADMINISTRATION_ACCESS_PERMISSION_KEYS;
let STOCK_ACCESS_PERMISSION_KEYS;
let QUOTE_ACCESS_PERMISSION_KEYS;
let hasAnyPermission;
try {
    ({
        usersRepository,
        productsRepository,
        servicesRepository,
        quotesRepository,
        homepageSettingsRepository,
    } = await import('../api/repositories.js'));
    ({ hasPermission, protect } = await import('../api/authMiddleware.js'));
    ({ default: salesRouter } = await import('../api/routes/sales.js'));
    ({ default: clientsRouter } = await import('../api/routes/clients.js'));
    ({ default: quotesRouter } = await import('../api/routes/quotes.js'));
    ({ default: homepageSettingsRouter } = await import('../api/routes/homepageSettings.js'));
    ({ default: productsRouter } = await import('../api/routes/products.js'));
    ({ default: servicesRouter } = await import('../api/routes/services.js'));
    ({
        productsService,
        servicesService,
        quotesService,
        homepageSettingsService,
        usersService,
    } = await import('../api/services.js'));
    ({
        ADMINISTRATION_ACCESS_PERMISSION_KEYS,
        API_PERMISSION_KEYS,
        LOCAL_PERMISSION_KEYS,
        PERMISSION_GROUPS,
        STOCK_ACCESS_PERMISSION_KEYS,
        QUOTE_ACCESS_PERMISSION_KEYS,
        getDefaultPermissions,
        hasAnyPermission,
        USER_ROLES,
    } = await import('../shared/permissions.js'));
} finally {
    pg.Pool.prototype.connect = originalPoolConnect;
    console.log = originalConsoleLog;
}

const createResponse = () => ({
    statusCode: null,
    body: null,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(body) {
        this.body = body;
        return this;
    },
});

const getRoutePermissionMiddleware = (router, method, path, index = 1) => {
    const route = router.stack.find(layer =>
        layer.route?.path === path && layer.route.methods[method],
    );
    assert.ok(route, `Expected ${method.toUpperCase()} ${path} route`);
    return route.route.stack[index].handle;
};

const runPermissionMiddleware = (middleware, permissions) => {
    const response = createResponse();
    let authorized = false;
    middleware(
        { user: { role: 'user', permissions } },
        response,
        () => { authorized = true; },
    );
    return { authorized, response };
};

test('grants sales and client read defaults to all current roles', () => {
    for (const role of Object.values(USER_ROLES)) {
        const permissions = getDefaultPermissions(role);
        assert.equal(permissions.createSale, true);
        assert.equal(permissions.viewSalesHistory, true);
        assert.equal(permissions.viewClients, true);
        assert.equal(permissions.viewProducts, true);
        assert.equal(permissions.viewServices, true);
        assert.equal(permissions.createQuote, true);
        assert.equal(permissions.viewAllQuotes, role !== USER_ROLES.USER);
        assert.equal(permissions.manageQuotes, role !== USER_ROLES.USER);
    }
});

test('separates local permissions from API permissions', () => {
    const permissions = Object.values(PERMISSION_GROUPS)
        .flatMap(group => Object.keys(group.permissions));

    for (const permission of permissions) {
        assert.notEqual(API_PERMISSION_KEYS.has(permission), LOCAL_PERMISSION_KEYS.has(permission));
    }

    const originalConsoleError = console.error;
    console.error = () => {};
    const response = createResponse();
    let authorized = false;
    try {
        hasPermission('manageTheme')(
            { user: { role: 'root', permissions: { manageTheme: true } } },
            response,
            () => { authorized = true; },
        );
    } finally {
        console.error = originalConsoleError;
    }

    assert.equal(authorized, false);
    assert.equal(response.statusCode, 500);

    for (const permission of ['createQuote', 'viewAllQuotes', 'manageQuotes']) {
        assert.equal(API_PERMISSION_KEYS.has(permission), true);
        assert.equal(LOCAL_PERMISSION_KEYS.has(permission), false);
    }
});

test('permission-gated pages accept granular grants for their domains', () => {
    const userManager = { role: USER_ROLES.USER, permissions: { manageUsers: true } };
    const quoteManager = { role: USER_ROLES.USER, permissions: { manageQuotes: true } };
    const productViewer = { role: USER_ROLES.USER, permissions: { viewProducts: true } };
    const unrelatedUser = { role: USER_ROLES.USER, permissions: { createSale: true } };

    assert.equal(hasAnyPermission(userManager, ADMINISTRATION_ACCESS_PERMISSION_KEYS), true);
    assert.equal(hasAnyPermission(quoteManager, QUOTE_ACCESS_PERMISSION_KEYS), true);
    assert.equal(hasAnyPermission(quoteManager, ADMINISTRATION_ACCESS_PERMISSION_KEYS), false);
    assert.equal(hasAnyPermission(productViewer, STOCK_ACCESS_PERMISSION_KEYS), true);
    assert.equal(hasAnyPermission(unrelatedUser, ADMINISTRATION_ACCESS_PERMISSION_KEYS), false);
});

test('refreshes role and permissions from the database before authorization', async () => {
    const originalFindAuthDataById = usersRepository.findAuthDataById;
    usersRepository.findAuthDataById = async id => {
        assert.equal(id, 42);
        return {
            id,
            name: 'Current user name',
            role: 'user',
            permissions: { manageBanners: false },
        };
    };

    try {
        const token = jwt.sign({
            id: 42,
            name: 'Old name',
            role: 'root',
            permissions: { manageBanners: true },
        }, process.env.JWT_SECRET);
        const req = { headers: { authorization: `Bearer ${token}` } };
        const response = createResponse();
        let authenticated = false;

        await protect(req, response, () => { authenticated = true; });

        assert.equal(authenticated, true);
        assert.equal(req.user.role, 'user');
        assert.equal(req.user.name, 'Current user name');
        assert.equal(req.user.permissions.manageBanners, false);

        let authorized = false;
        const permissionResponse = createResponse();
        hasPermission('manageBanners')(req, permissionResponse, () => { authorized = true; });

        assert.equal(authorized, false);
        assert.equal(permissionResponse.statusCode, 403);
    } finally {
        usersRepository.findAuthDataById = originalFindAuthDataById;
    }
});

test('sales and client read routes use distinct permissions from write operations', () => {
    const salesList = getRoutePermissionMiddleware(salesRouter, 'get', '/');
    const salesCreate = getRoutePermissionMiddleware(salesRouter, 'post', '/');
    const clientsList = getRoutePermissionMiddleware(clientsRouter, 'get', '/');
    const clientsSearch = getRoutePermissionMiddleware(clientsRouter, 'get', '/search');
    const clientsCreate = getRoutePermissionMiddleware(clientsRouter, 'post', '/');
    const clientsUpdate = getRoutePermissionMiddleware(clientsRouter, 'put', '/:id');
    const clientsDelete = getRoutePermissionMiddleware(clientsRouter, 'delete', '/:id');

    assert.equal(runPermissionMiddleware(clientsList, {
        viewClients: false,
        manageClients: true,
    }).authorized, true);
    assert.equal(runPermissionMiddleware(salesList, {
        viewSalesHistory: true,
        createSale: false,
    }).authorized, true);
    assert.equal(runPermissionMiddleware(salesCreate, {
        viewSalesHistory: true,
        createSale: false,
    }).response.statusCode, 403);
    assert.equal(runPermissionMiddleware(clientsList, {
        viewClients: true,
        manageClients: false,
    }).authorized, true);
    assert.equal(runPermissionMiddleware(clientsSearch, {
        viewClients: true,
        manageClients: false,
    }).authorized, true);
    assert.equal(runPermissionMiddleware(clientsCreate, {
        viewClients: true,
        manageClients: false,
    }).response.statusCode, 403);
    assert.equal(runPermissionMiddleware(clientsUpdate, {
        viewClients: true,
        manageClients: false,
    }).response.statusCode, 403);
    assert.equal(runPermissionMiddleware(clientsDelete, {
        viewClients: true,
        manageClients: false,
    }).response.statusCode, 403);
});

test('product and service creation use their own permission without requiring read access', () => {
    const productCreate = getRoutePermissionMiddleware(productsRouter, 'post', '/');
    const serviceCreate = getRoutePermissionMiddleware(servicesRouter, 'post', '/');

    assert.equal(runPermissionMiddleware(productCreate, {
        viewProducts: false,
        addProduct: true,
    }).authorized, true);
    assert.equal(runPermissionMiddleware(serviceCreate, {
        viewServices: false,
        addService: true,
    }).authorized, true);
});

test('users with manageUsers can list, update, and delete regular users', async () => {
    const originalList = usersRepository.list;
    const originalFindById = usersRepository.findById;
    const originalFindEmailExceptId = usersRepository.findEmailExceptId;
    const originalUpdate = usersRepository.update;
    const originalDelete = usersRepository.delete;
    const manager = { id: 10, role: USER_ROLES.USER, permissions: { manageUsers: true } };
    let updatedFields;
    let deletedId;

    usersRepository.list = async requestingUser => {
        assert.equal(requestingUser, manager);
        return [{ id: 11, role: USER_ROLES.USER }];
    };
    usersRepository.findById = async id => ({ id, role: USER_ROLES.USER, name: 'Regular User' });
    usersRepository.findEmailExceptId = async () => null;
    usersRepository.update = async (id, fields) => {
        updatedFields = fields;
        return { id, role: USER_ROLES.USER, name: fields.values[0] };
    };
    usersRepository.delete = async id => { deletedId = id; };

    try {
        await assert.rejects(
            usersService.list({ role: USER_ROLES.USER, permissions: {} }),
            error => error.status === 403,
        );
        assert.deepEqual(await usersService.list(manager), [{ id: 11, role: USER_ROLES.USER }]);
        const updated = await usersService.update(11, { name: 'Updated user' }, manager);
        assert.equal(updated.name, 'Updated user');
        assert.deepEqual(updatedFields.assignments, ['name = $1']);
        assert.deepEqual(updatedFields.values, ['Updated user']);
        assert.deepEqual(await usersService.delete(11, manager), { message: 'Usuário "Regular User" excluído com sucesso.' });
        assert.equal(deletedId, 11);
    } finally {
        usersRepository.list = originalList;
        usersRepository.findById = originalFindById;
        usersRepository.findEmailExceptId = originalFindEmailExceptId;
        usersRepository.update = originalUpdate;
        usersRepository.delete = originalDelete;
    }
});

test('user managers cannot modify or delete administrator accounts', async () => {
    const originalFindById = usersRepository.findById;
    usersRepository.findById = async id => ({ id, role: USER_ROLES.ADMIN, name: 'Admin' });

    try {
        const manager = { id: 10, role: USER_ROLES.USER, permissions: { manageUsers: true } };
        await assert.rejects(
            usersService.update(11, { name: 'Changed' }, manager),
            error => error.status === 403,
        );
        await assert.rejects(
            usersService.delete(11, manager),
            error => error.status === 403,
        );
    } finally {
        usersRepository.findById = originalFindById;
    }
});

test('product and service internal reads require API permissions', () => {
    const productInternal = getRoutePermissionMiddleware(productsRouter, 'get', '/internal');
    const productSearch = getRoutePermissionMiddleware(productsRouter, 'get', '/search');
    const serviceInternal = getRoutePermissionMiddleware(servicesRouter, 'get', '/internal');
    const serviceSearch = getRoutePermissionMiddleware(servicesRouter, 'get', '/search');

    assert.equal(runPermissionMiddleware(productInternal, { viewProducts: false }).response.statusCode, 403);
    assert.equal(runPermissionMiddleware(productSearch, { viewProducts: false }).response.statusCode, 403);
    assert.equal(runPermissionMiddleware(serviceInternal, { viewServices: false }).response.statusCode, 403);
    assert.equal(runPermissionMiddleware(serviceSearch, { viewServices: false }).response.statusCode, 403);
});

test('public product and service responses omit internal fields and history requires its API permission', async () => {
    const originalProductsList = productsRepository.list;
    const originalFeaturedProductsList = productsRepository.listFeatured;
    const originalServicesList = servicesRepository.list;
    const originalFeaturedServicesList = servicesRepository.listFeatured;
    const productRows = [{
        id: 1,
        nome: 'Test phone',
        categoria: 'Phones',
        marca: 'Test brand',
        fornecedor: 'Internal supplier',
        em_estoque: 5,
        qtda_minima: 2,
        preco: '100.00',
        preco_final: '150.00',
        markup: '50%',
        imagem: 'image-data',
        destaque: true,
        tempo_de_garantia: 30,
        historico: [{ acao: 'internal change' }],
    }];
    const serviceRows = [{
        id: 2,
        servico: 'Screen repair',
        fornecedor: 'Internal supplier',
        marca: 'Test brand',
        tipo_reparo: 'Display',
        tecnico: 'Internal technician',
        preco: '80.00',
        preco_final: '120.00',
        markup: '50%',
        imagem: 'image-data',
        destaque: true,
        tempo_de_garantia: 30,
        historico: [{ acao: 'internal change' }],
    }];
    productsRepository.list = async () => productRows;
    productsRepository.listFeatured = async () => productRows;
    servicesRepository.list = async () => serviceRows;
    servicesRepository.listFeatured = async () => serviceRows;

    try {
        const [publicProduct] = await productsService.listPublic();
        const [publicService] = await servicesService.listPublic();
        assert.equal(publicProduct.preco, undefined);
        assert.equal(publicProduct.fornecedor, undefined);
        assert.equal(publicProduct.historico, undefined);
        assert.equal(publicService.preco, undefined);
        assert.equal(publicService.tecnico, undefined);
        assert.equal(publicService.historico, undefined);

        const [productWithoutHistory] = await productsService.list({ permissions: {} });
        const [serviceWithoutHistory] = await servicesService.list({ permissions: {} });
        assert.equal(productWithoutHistory.historico, undefined);
        assert.equal(serviceWithoutHistory.historico, undefined);

        const [productWithHistory] = await productsService.list({
            permissions: { viewProductHistory: true },
        });
        const [serviceWithHistory] = await servicesService.list({
            permissions: { viewServiceHistory: true },
        });
        assert.equal(productWithHistory.historico[0].acao, 'internal change');
        assert.equal(serviceWithHistory.historico[0].acao, 'internal change');
    } finally {
        productsRepository.list = originalProductsList;
        productsRepository.listFeatured = originalFeaturedProductsList;
        servicesRepository.list = originalServicesList;
        servicesRepository.listFeatured = originalFeaturedServicesList;
    }
});

test('rejects a valid token when its user no longer exists', async () => {
    const originalFindAuthDataById = usersRepository.findAuthDataById;
    usersRepository.findAuthDataById = async () => null;

    try {
        const token = jwt.sign({ id: 42 }, process.env.JWT_SECRET);
        const req = { headers: { authorization: `Bearer ${token}` } };
        const response = createResponse();
        let authenticated = false;

        await protect(req, response, () => { authenticated = true; });

        assert.equal(authenticated, false);
        assert.equal(response.statusCode, 401);
    } finally {
        usersRepository.findAuthDataById = originalFindAuthDataById;
    }
});

test('quote route access uses granular API permissions', () => {
    const catalog = getRoutePermissionMiddleware(quotesRouter, 'get', '/catalog');
    const list = getRoutePermissionMiddleware(quotesRouter, 'get', '/');
    const create = getRoutePermissionMiddleware(quotesRouter, 'post', '/');
    const convert = getRoutePermissionMiddleware(quotesRouter, 'post', '/:id/convert');
    const remove = getRoutePermissionMiddleware(quotesRouter, 'delete', '/:id');

    assert.deepEqual(QUOTE_ACCESS_PERMISSION_KEYS, ['createQuote', 'viewAllQuotes', 'manageQuotes']);
    assert.equal(runPermissionMiddleware(catalog, { createQuote: true }).authorized, true);
    assert.equal(runPermissionMiddleware(catalog, { viewAllQuotes: true }).response.statusCode, 403);
    assert.equal(runPermissionMiddleware(list, { createQuote: true }).authorized, true);
    assert.equal(runPermissionMiddleware(list, { viewAllQuotes: true }).authorized, true);
    assert.equal(runPermissionMiddleware(list, { createSale: true }).response.statusCode, 403);
    assert.equal(runPermissionMiddleware(create, { createQuote: true }).authorized, true);
    assert.equal(runPermissionMiddleware(create, { manageQuotes: true }).response.statusCode, 403);
    assert.equal(runPermissionMiddleware(convert, { createSale: true }).authorized, true);
    assert.equal(runPermissionMiddleware(convert, { createQuote: true }).response.statusCode, 403);
    assert.equal(runPermissionMiddleware(remove, { manageQuotes: true }).authorized, true);
    assert.equal(runPermissionMiddleware(remove, { viewAllQuotes: true }).response.statusCode, 403);
});

test('quote APIs return safe catalog fields and scope sellers to their own quotes', async () => {
    const originalCatalog = quotesRepository.searchCatalog;
    const originalList = quotesRepository.list;
    let listParameters;
    quotesRepository.searchCatalog = async () => ({
        items: [{
            id: 8,
            type: 'produto',
            name: 'Phone',
            category: 'Mobile',
            unitPrice: '1299.90',
            warrantyDays: 30,
            supplier: 'private supplier',
            cost: '100.00',
        }],
        total: '1',
    });
    quotesRepository.list = async parameters => {
        listParameters = parameters;
        return { quotes: [], total: 0 };
    };

    try {
        const catalog = await quotesService.catalog({ type: 'all', search: '' });
        assert.deepEqual(catalog.items, [{
            id: 8,
            type: 'produto',
            name: 'Phone',
            category: 'Mobile',
            unitPrice: 1299.9,
            warrantyDays: 30,
        }]);
        assert.equal('supplier' in catalog.items[0], false);
        await quotesService.list({}, {
            id: 12,
            role: USER_ROLES.USER,
            permissions: { createQuote: true },
        });
        assert.equal(listParameters.userId, 12);
        await quotesService.list({}, {
            id: 13,
            role: USER_ROLES.ADMIN,
            permissions: { viewAllQuotes: true },
        });
        assert.equal(listParameters.userId, null);
    } finally {
        quotesRepository.searchCatalog = originalCatalog;
        quotesRepository.list = originalList;
    }
});

test('quote creation validates input and sends only normalized item snapshots to persistence', async () => {
    const originalCreate = quotesRepository.create;
    let receivedInput;
    let receivedUser;
    quotesRepository.create = async (input, user) => {
        receivedInput = input;
        receivedUser = user;
        return { quoteCode: input.quoteCode };
    };
    const user = { id: 22, name: 'Seller' };
    const input = {
        customerName: '  Cliente  ',
        customerCpf: '',
        customerPhone: '(11) 99999-9999',
        customerEmail: 'cliente@example.com',
        validityDays: 7,
        items: [{
            id: '5',
            type: 'produto',
            quantity: 2,
            expectedUnitPrice: 12.34,
        }],
    };

    try {
        const result = await quotesService.create(input, user);
        assert.match(result.quoteCode, /^ORC-\d{8}-[A-F0-9]{12}$/);
        assert.equal(receivedUser, user);
        assert.equal(receivedInput.customerName, 'Cliente');
        assert.equal(receivedInput.customerCpf, null);
        assert.equal(receivedInput.items[0].id, 5);
        assert.equal(receivedInput.items[0].quantity, 2);
        assert.equal(receivedInput.items[0].expectedUnitPriceCents, 1234);

        await assert.rejects(
            quotesService.create({ ...input, items: [{ ...input.items[0], quantity: 0 }] }, user),
            error => error.status === 400,
        );
    } finally {
        quotesRepository.create = originalCreate;
    }
});

test('homepage display settings require banner management permission to update', () => {
    const updateSettings = getRoutePermissionMiddleware(homepageSettingsRouter, 'put', '/');

    assert.equal(runPermissionMiddleware(updateSettings, { manageBanners: true }).authorized, true);
    assert.equal(runPermissionMiddleware(updateSettings, { manageBanners: false }).response.statusCode, 403);
});

test('public product and service listings query only highlighted items', async () => {
    const originalDatabaseQuery = (await import('../api/db.js')).default.query;
    const statements = [];
    const database = (await import('../api/db.js')).default;
    database.query = async statement => {
        statements.push(statement);
        return { rows: [] };
    };

    try {
        await productsRepository.listFeatured();
        await servicesRepository.listFeatured();
        assert.equal(statements.length, 2);
        assert.match(statements[0], /WHERE destaque = TRUE/);
        assert.match(statements[1], /WHERE destaque = TRUE/);
    } finally {
        database.query = originalDatabaseQuery;
    }
});

test('homepage display setting persists valid quantities and rejects invalid values', async () => {
    const originalUpdate = homepageSettingsRepository.updateProductsPerCategory;
    homepageSettingsRepository.updateProductsPerCategory = async (value, userId) => ({
        productsPerCategory: value,
        userId,
    });

    try {
        const result = await homepageSettingsService.update(
            { productsPerCategory: 6 },
            { id: 21 },
        );
        assert.deepEqual(result, { productsPerCategory: 6 });
        await assert.rejects(
            homepageSettingsService.update({ productsPerCategory: 0 }, { id: 21 }),
            error => error.status === 400,
        );
        await assert.rejects(
            homepageSettingsService.update({ productsPerCategory: 9 }, { id: 21 }),
            error => error.status === 400,
        );
    } finally {
        homepageSettingsRepository.updateProductsPerCategory = originalUpdate;
    }
});
