import { AppError, sendControllerError } from './errors.js';
import {
    authService,
    bannersService,
    clientsService,
    homepageSettingsService,
    productsService,
    quotesService,
    reportsService,
    salesService,
    servicesService,
    usersService,
} from './services.js';

const controller = (operation, { status = 200, log, fallback, jsonServerError = false }) => async (req, res) => {
    try {
        const result = await operation(req);
        return res.status(status).json(result);
    } catch (error) {
        if (jsonServerError && !(error instanceof AppError)) {
            console.error(log, error);
            return res.status(500).json({ message: error.message || fallback });
        }
        return sendControllerError(res, error, log, fallback);
    }
};

export const productsController = {
    list: controller(() => productsService.listPublic(), {
        log: 'Erro ao buscar produtos:',
        fallback: 'Erro no servidor ao buscar produtos.',
    }),
    internalList: controller(req => productsService.list(req.user), {
        log: 'Erro ao buscar dados internos dos produtos:',
        fallback: 'Erro no servidor ao buscar produtos.',
    }),
    search: controller(req => productsService.search(req.query.q, req.user), {
        log: 'Product search error:',
        fallback: 'Erro no servidor ao buscar produtos.',
    }),
    create: controller(req => productsService.create(req.body, req.user), {
        status: 201,
        log: 'Create product error:',
        fallback: 'Erro no servidor ao criar produto.',
    }),
    update: controller(req => productsService.update(req.params.id, req.body, req.user), {
        log: 'Update product error:',
        fallback: 'Erro no servidor ao atualizar produto.',
    }),
    delete: controller(req => productsService.delete(req.params.id), {
        log: 'Delete product error:',
        fallback: 'Erro no servidor ao excluir produto.',
    }),
};

export const servicesController = {
    list: controller(() => servicesService.listPublic(), {
        log: 'Erro ao buscar serviços:',
        fallback: 'Erro no servidor ao buscar serviços.',
    }),
    internalList: controller(req => servicesService.list(req.user), {
        log: 'Erro ao buscar dados internos dos serviços:',
        fallback: 'Erro no servidor ao buscar serviços.',
    }),
    search: controller(req => servicesService.search(req.query.q, req.user), {
        log: 'Service search error:',
        fallback: 'Erro no servidor ao buscar serviços.',
    }),
    create: controller(req => servicesService.create(req.body, req.user), {
        status: 201,
        log: 'Create service error:',
        fallback: 'Erro no servidor ao criar serviço.',
    }),
    update: controller(req => servicesService.update(req.params.id, req.body, req.user), {
        log: 'Update service error:',
        fallback: 'Erro no servidor ao atualizar serviço.',
    }),
    delete: controller(req => servicesService.delete(req.params.id), {
        log: 'Delete service error:',
        fallback: 'Erro no servidor ao excluir serviço.',
    }),
};

export const bannersController = {
    list: controller(() => bannersService.list(), {
        log: 'Erro ao buscar banners:',
        fallback: 'Erro no servidor ao buscar banners.',
    }),
    listAll: controller(() => bannersService.listAll(), {
        log: 'Erro ao buscar todos os banners:',
        fallback: 'Erro no servidor ao buscar banners.',
    }),
    create: controller(req => bannersService.create(req.body), {
        status: 201,
        log: 'Create banner error:',
        fallback: 'Erro no servidor ao criar banner.',
    }),
    update: controller(req => bannersService.update(req.params.id, req.body), {
        log: 'Update banner error:',
        fallback: 'Erro no servidor ao atualizar banner.',
    }),
    delete: controller(req => bannersService.delete(req.params.id), {
        log: 'Delete banner error:',
        fallback: 'Erro no servidor ao excluir banner.',
    }),
};

export const authController = {
    login: controller(req => authService.login(req.body), {
        log: 'Login error:',
        fallback: 'Erro no servidor durante o login.',
    }),
    session: controller(req => ({ user: req.user }), {
        log: 'Session validation error:',
        fallback: 'Erro no servidor ao validar a sessão.',
    }),
    recover: controller(req => authService.recover(req.body), {
        log: 'Password recovery error:',
        fallback: 'Erro no servidor durante a recuperação de senha.',
    }),
};

export const usersController = {
    create: controller(req => usersService.create(req.body), {
        status: 201,
        log: 'Registration error:',
        fallback: 'Erro no servidor ao registrar usuário.',
    }),
    resetPassword: controller(req => usersService.resetPassword(req.params.id, req.user), {
        log: 'Reset password error:',
        fallback: 'Erro no servidor ao resetar a senha.',
    }),
    list: controller(req => usersService.list(req.user), {
        log: 'Error fetching users:',
        fallback: 'Erro no servidor ao buscar usuários.',
    }),
    update: controller(req => usersService.update(req.params.id, req.body, req.user), {
        log: 'Update user error:',
        fallback: 'Erro no servidor ao atualizar o usuário.',
    }),
    delete: controller(req => usersService.delete(req.params.id, req.user), {
        log: 'Delete user error:',
        fallback: 'Erro no servidor ao excluir o usuário.',
    }),
};

export const homepageSettingsController = {
    get: controller(() => homepageSettingsService.get(), {
        log: 'Erro ao buscar configurações da página inicial:',
        fallback: 'Erro no servidor ao buscar as configurações da página inicial.',
    }),
    update: controller(req => homepageSettingsService.update(req.body, req.user), {
        log: 'Erro ao atualizar configurações da página inicial:',
        fallback: 'Erro no servidor ao atualizar as configurações da página inicial.',
    }),
};

export const clientsController = {
    list: controller(() => clientsService.list(), {
        log: 'Error fetching clients:',
        fallback: 'Erro no servidor ao buscar clientes.',
    }),
    create: controller(req => clientsService.create(req.body), {
        status: 201,
        log: 'Create client error:',
        fallback: 'Erro no servidor ao criar cliente.',
    }),
    update: controller(req => clientsService.update(req.params.id, req.body), {
        log: 'Update client error:',
        fallback: 'Erro no servidor ao atualizar o cliente.',
    }),
    delete: controller(req => clientsService.delete(req.params.id), {
        log: 'Hard delete client error:',
        fallback: 'Erro no servidor ao excluir o cliente e seu histórico.',
    }),
    search: controller(req => clientsService.search(req.query.cpf), {
        log: 'Search client error:',
        fallback: 'Erro no servidor ao buscar cliente.',
    }),
};

export const salesController = {
    list: controller(req => salesService.list(req.user), {
        log: 'Error fetching sales history:',
        fallback: 'Erro no servidor ao buscar histórico de vendas.',
    }),
    create: controller(req => salesService.create(req.body, req.user), {
        status: 201,
        log: 'Sale creation error:',
        fallback: 'Erro no servidor ao finalizar a venda.',
        jsonServerError: true,
    }),
};

export const quotesController = {
    catalog: controller(req => quotesService.catalog(req.query), {
        log: 'Erro ao buscar catálogo para orçamentos:',
        fallback: 'Erro no servidor ao buscar o catálogo.',
    }),
    list: controller(req => quotesService.list(req.query, req.user), {
        log: 'Erro ao buscar orçamentos:',
        fallback: 'Erro no servidor ao buscar orçamentos.',
    }),
    create: controller(req => quotesService.create(req.body, req.user), {
        status: 201,
        log: 'Erro ao criar orçamento:',
        fallback: 'Erro no servidor ao criar orçamento.',
    }),
    delete: controller(req => quotesService.delete(req.params.id), {
        log: 'Erro ao excluir orçamento:',
        fallback: 'Erro no servidor ao excluir orçamento.',
    }),
    convertToSale: controller(req => quotesService.convertToSale(req.params.id, req.body, req.user), {
        log: 'Erro ao converter orçamento em venda:',
        fallback: 'Erro no servidor ao converter orçamento em venda.',
    }),
};

export const reportsController = {
    salesByUser: controller(req => reportsService.salesByUser(req.query), {
        log: 'Sales by user report error:',
        fallback: 'Erro no servidor ao gerar o relatório de vendas por vendedor.',
    }),
    dre: controller(req => reportsService.dre(req.query), {
        log: 'DRE report error:',
        fallback: 'Erro no servidor ao gerar o DRE.',
    }),
};
