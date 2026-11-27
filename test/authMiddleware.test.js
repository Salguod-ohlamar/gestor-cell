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
let productsRouter;
let servicesRouter;
let productsRepository;
let servicesRepository;
let productsService;
let servicesService;
let getDefaultPermissions;
let USER_ROLES;
let PERMISSION_GROUPS;
let API_PERMISSION_KEYS;
let LOCAL_PERMISSION_KEYS;
try {
    ({
        usersRepository,
        productsRepository,
        servicesRepository,
    } = await import('../api/repositories.js'));
    ({ hasPermission, protect } = await import('../api/authMiddleware.js'));
    ({ default: salesRouter } = await import('../api/routes/sales.js'));
    ({ default: clientsRouter } = await import('../api/routes/clients.js'));
    ({ default: productsRouter } = await import('../api/routes/products.js'));
    ({ default: servicesRouter } = await import('../api/routes/services.js'));
    ({ productsService, servicesService } = await import('../api/services.js'));
    ({
        API_PERMISSION_KEYS,
        LOCAL_PERMISSION_KEYS,
        PERMISSION_GROUPS,
        getDefaultPermissions,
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
    const originalServicesList = servicesRepository.list;
    productsRepository.list = async () => [{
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
    servicesRepository.list = async () => [{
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
        servicesRepository.list = originalServicesList;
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
