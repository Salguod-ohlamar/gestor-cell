import React, { createContext, useContext } from 'react';
import { Outlet } from 'react-router-dom';
import { useEstoque } from './useEstoque.jsx';

const ProductsContext = createContext(null);
const ServicesContext = createContext(null);
const SalesContext = createContext(null);
const ClientsContext = createContext(null);
const AdminContext = createContext(null);

const productKeys = [
    'estoque', 'paginatedEstoque', 'sortConfig', 'handleSort', 'handleExcluirProduto',
    'searchTerm', 'setSearchTerm', 'showLowStockOnly', 'setShowLowStockOnly',
    'currentPage', 'setCurrentPage', 'totalPages', 'isAddModalOpen',
    'handleOpenAddModal', 'handleCloseAddModal', 'newProduct', 'handleInputChange',
    'handleAddProduct', 'isEditModalOpen', 'handleOpenEditModal', 'handleCloseEditModal',
    'editingProduct', 'handleEditInputChange', 'handleUpdateProduct', 'handleExportCSV',
    'lowStockItems', 'isSubmitting',
];

const serviceKeys = [
    'servicos', 'paginatedServicos', 'servicoSortConfig', 'handleServicoSort',
    'handleExcluirServico', 'servicoSearchTerm', 'setServicoSearchTerm',
    'servicoCurrentPage', 'setServicoCurrentPage', 'totalServicoPages',
    'isAddServicoModalOpen', 'handleOpenAddServicoModal', 'handleCloseAddServicoModal',
    'newServico', 'isEditServicoModalOpen', 'handleOpenEditServicoModal',
    'handleCloseEditServicoModal', 'editingServico', 'handleServicoInputChange',
    'handleAddServico', 'handleUpdateServico',
];

const salesKeys = ['salesHistory', 'handleSale'];
const clientKeys = ['clientes', 'handleUpdateCliente', 'handleDeleteCliente'];
const adminKeys = [
    'dashboardData', 'users', 'handleAddUser', 'handleDeleteUser', 'handleUpdateUser',
    'handleResetUserPassword', 'activityLog', 'handleBackup', 'handleRestore',
    'stockValueHistory', 'banners', 'handleAddBanner', 'handleUpdateBanner',
    'handleDeleteBanner', 'hasAdminAccessPermission',
];

const selectKeys = (source, keys) => keys.reduce((result, key) => {
    result[key] = source[key];
    return result;
}, {});

const useDomainContext = (context, domainName) => {
    const value = useContext(context);
    if (!value) {
        throw new Error(`${domainName} deve ser usado dentro do EstoqueProvider`);
    }
    return value;
};

export const useProductsContext = () => useDomainContext(ProductsContext, 'useProductsContext');
export const useServicesContext = () => useDomainContext(ServicesContext, 'useServicesContext');
export const useSalesContext = () => useDomainContext(SalesContext, 'useSalesContext');
export const useClientsContext = () => useDomainContext(ClientsContext, 'useClientsContext');
export const useAdminContext = () => useDomainContext(AdminContext, 'useAdminContext');

export const EstoqueProvider = ({ children, currentUser }) => {
    const data = useEstoque(currentUser);

    return (
        <ProductsContext.Provider value={selectKeys(data, productKeys)}>
            <ServicesContext.Provider value={selectKeys(data, serviceKeys)}>
                <SalesContext.Provider value={selectKeys(data, salesKeys)}>
                    <ClientsContext.Provider value={selectKeys(data, clientKeys)}>
                        <AdminContext.Provider value={selectKeys(data, adminKeys)}>
                            {children || <Outlet />}
                        </AdminContext.Provider>
                    </ClientsContext.Provider>
                </SalesContext.Provider>
            </ServicesContext.Provider>
        </ProductsContext.Provider>
    );
};
