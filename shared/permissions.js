export const USER_ROLES = Object.freeze({
    ROOT: 'root',
    ADMIN: 'admin',
    USER: 'user',
});

export const ROLE_LABELS = Object.freeze({
    [USER_ROLES.ROOT]: 'Root',
    [USER_ROLES.ADMIN]: 'Administrador',
    [USER_ROLES.USER]: 'Vendedor',
});

export const PERMISSION_GROUPS = {
    products: {
        title: 'Produtos',
        permissions: {
            addProduct: { label: 'Adicionar Produto', roles: [USER_ROLES.ROOT, USER_ROLES.USER] },
            editProduct: { label: 'Editar Produto', roles: [USER_ROLES.ROOT, USER_ROLES.USER] },
            deleteProduct: { label: 'Excluir Produto', roles: [USER_ROLES.ROOT, USER_ROLES.USER] },
            exportCsv: { label: 'Exportar CSV de Produtos', roles: [USER_ROLES.ROOT, USER_ROLES.USER] },
            viewProductHistory: { label: 'Visualizar Histórico do Produto', roles: [USER_ROLES.ROOT, USER_ROLES.ADMIN] },
            viewProducts: { label: 'Consultar Dados de Produtos', roles: [USER_ROLES.ROOT, USER_ROLES.ADMIN, USER_ROLES.USER] },
        },
    },
    services: {
        title: 'Serviços',
        permissions: {
            addService: { label: 'Adicionar Serviço', roles: [USER_ROLES.ROOT, USER_ROLES.USER] },
            editService: { label: 'Editar Serviço', roles: [USER_ROLES.ROOT, USER_ROLES.USER] },
            deleteService: { label: 'Excluir Serviço', roles: [USER_ROLES.ROOT, USER_ROLES.USER] },
            viewServiceHistory: { label: 'Visualizar Histórico do Serviço', roles: [USER_ROLES.ROOT, USER_ROLES.ADMIN] },
            viewServices: { label: 'Consultar Dados de Serviços', roles: [USER_ROLES.ROOT, USER_ROLES.ADMIN, USER_ROLES.USER] },
        },
    },
    sales: {
        title: 'Vendas',
        permissions: {
            createSale: { label: 'Registrar Venda', roles: [USER_ROLES.ROOT, USER_ROLES.ADMIN, USER_ROLES.USER] },
        },
    },
    siteContent: {
        title: 'Conteúdo do Site',
        permissions: {
            manageBanners: { label: 'Gerenciar Banners', roles: [USER_ROLES.ROOT, USER_ROLES.USER] },
        },
    },
    quotes: {
        title: 'Orçamentos',
        permissions: {
            createQuote: { label: 'Criar Orçamento', roles: [USER_ROLES.ROOT, USER_ROLES.ADMIN, USER_ROLES.USER] },
            viewAllQuotes: { label: 'Visualizar Todos Orçamentos', roles: [USER_ROLES.ROOT, USER_ROLES.ADMIN] },
            manageQuotes: { label: 'Gerenciar Orçamentos (Salvar/Excluir)', roles: [USER_ROLES.ROOT, USER_ROLES.ADMIN] },
        },
    },
    admin: {
        title: 'Administração',
        permissions: {
            viewDashboardCharts: { label: 'Ver Análise Gráfica', roles: [USER_ROLES.ROOT] },
            viewSalesHistory: { label: 'Ver Histórico de Vendas', roles: [USER_ROLES.ROOT, USER_ROLES.ADMIN, USER_ROLES.USER] },
            viewUserSalesReport: { label: 'Ver Relatório por Vendedor', roles: [USER_ROLES.ROOT, USER_ROLES.USER] },
            viewDreReport: { label: 'Ver DRE Simplificado', roles: [USER_ROLES.ROOT, USER_ROLES.USER] },
            viewActivityLog: { label: 'Ver Log de Atividades', roles: [USER_ROLES.ROOT] },
            viewClients: { label: 'Consultar Clientes', roles: [USER_ROLES.ROOT, USER_ROLES.ADMIN, USER_ROLES.USER] },
            manageClients: { label: 'Gerenciar Clientes', roles: [USER_ROLES.ROOT, USER_ROLES.ADMIN, USER_ROLES.USER] },
            manageUsers: { label: 'Gerenciar Usuários', roles: [USER_ROLES.ROOT, USER_ROLES.ADMIN] },
        },
    },
    root: {
        title: 'Super Admin (Root)',
        permissions: {
            resetUserPassword: { label: 'Resetar Senha', roles: [USER_ROLES.ROOT] },
            manageBackup: { label: 'Gerenciar Backup/Restore', roles: [USER_ROLES.ROOT] },
            manageTheme: { label: 'Alterar Tema do Site', roles: [USER_ROLES.ROOT] },
        },
    },
};

export const STOCK_ACCESS_PERMISSION_KEYS = Object.freeze([
    'viewProducts',
    'addProduct',
    'viewServices',
    'addService',
]);

export const CLIENT_ACCESS_PERMISSION_KEYS = Object.freeze([
    'viewClients',
    'manageClients',
]);

export const QUOTE_ACCESS_PERMISSION_KEYS = Object.freeze([
    'createQuote',
    'viewAllQuotes',
    'manageQuotes',
]);

export const ADMINISTRATION_ACCESS_PERMISSION_KEYS = Object.freeze([
    'viewDashboardCharts',
    'viewSalesHistory',
    'viewUserSalesReport',
    'viewDreReport',
    'viewActivityLog',
    'manageClients',
    'manageUsers',
    'manageBanners',
    'manageTheme',
    'manageBackup',
]);

export const hasAnyPermission = (user, permissionKeys) => (
    user?.role === USER_ROLES.ROOT
    || permissionKeys.some(permission => user?.permissions?.[permission] === true)
);

export const API_PERMISSION_KEYS = new Set([
    'addProduct',
    'editProduct',
    'deleteProduct',
    'viewProductHistory',
    'viewProducts',
    'addService',
    'editService',
    'deleteService',
    'viewServiceHistory',
    'viewServices',
    'createSale',
    'createQuote',
    'viewAllQuotes',
    'manageQuotes',
    'manageBanners',
    'viewSalesHistory',
    'viewUserSalesReport',
    'viewDreReport',
    'viewClients',
    'manageClients',
    'manageUsers',
    'resetUserPassword',
]);

export const LOCAL_PERMISSION_KEYS = new Set([
    'exportCsv',
    'viewDashboardCharts',
    'viewActivityLog',
    'manageBackup',
    'manageTheme',
]);

export const getDefaultPermissions = role => {
    const permissions = {};
    Object.values(PERMISSION_GROUPS).forEach(group => {
        for (const key in group.permissions) {
            permissions[key] = role === USER_ROLES.ROOT || group.permissions[key].roles.includes(role);
        }
    });
    return permissions;
};
