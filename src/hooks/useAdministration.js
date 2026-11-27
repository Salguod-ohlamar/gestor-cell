import { useEffect, useMemo, useState } from 'react';
import { createUser, deleteUser, listUsers, resetUserPassword, updateUser } from '../api/users.js';
import { createBanner, deleteBanner, listBanners, updateBanner } from '../api/banners.js';
import { PERMISSION_GROUPS } from '../constants/permissions.js';

export const useAdministration = ({
    currentUser,
    estoque,
    servicos,
    salesHistory,
    clientes,
    activityLog,
    logAdminActivity,
}) => {
    const [users, setUsers] = useState([]);
    const [banners, setBanners] = useState([]);
    const [stockValueHistory, setStockValueHistory] = useState(() => {
        try {
            const savedHistory = localStorage.getItem('boycell-stockValueHistory');
            return savedHistory ? JSON.parse(savedHistory) : [];
        } catch (error) {
            console.error('Erro ao carregar o histórico de valor do localStorage:', error);
            return [];
        }
    });

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                setUsers(await listUsers());
            } catch (error) {
                console.error('Erro ao buscar usuários da API:', error);
                console.error('Não foi possível carregar os usuários.');
            }
        };

        if (currentUser && localStorage.getItem('boycell-token') && currentUser.permissions?.manageUsers) {
            fetchUsers();
        }
    }, [currentUser]);

    useEffect(() => {
        const fetchBanners = async () => {
            if (currentUser && ['admin', 'root'].includes(currentUser.role)) {
                try {
                    setBanners(await listBanners());
                } catch (error) {
                    console.error('Erro ao buscar banners para o admin:', error);
                    console.error('Não foi possível carregar os banners.');
                }
            }
        };
        fetchBanners();
    }, [currentUser]);

    useEffect(() => {
        const newTotalValue = estoque.reduce((total, item) => {
            const cost = parseFloat(String(item.preco).replace(',', '.')) || 0;
            return total + cost * (item.emEstoque || 0);
        }, 0);

        setStockValueHistory(previous => {
            const lastEntry = previous[previous.length - 1];
            if (!lastEntry || lastEntry.value !== newTotalValue) {
                return [...previous, { date: new Date().toISOString(), value: newTotalValue }].slice(-60);
            }
            return previous;
        });
    }, [estoque]);

    useEffect(() => {
        if (stockValueHistory.length > 0) {
            localStorage.setItem('boycell-stockValueHistory', JSON.stringify(stockValueHistory));
        }
    }, [stockValueHistory]);

    const dashboardData = useMemo(() => {
        const valorTotal = estoque.reduce((total, item) => {
            const cost = parseFloat(String(item.preco).replace(',', '.')) || 0;
            return total + cost * (item.emEstoque || 0);
        }, 0);
        const sortedByStock = [...estoque].sort((a, b) => (a.emEstoque || 0) - (b.emEstoque || 0));
        const maisEstoque = [...sortedByStock].reverse().slice(0, 5);
        const menosEstoque = sortedByStock.slice(0, 5);
        const totalItems = estoque.reduce((total, item) => total + (item.emEstoque || 0), 0);
        const supplierDistribution = {};
        const categoryDistribution = {};
        const paymentMethodDistribution = {};
        const productSales = {};
        const serviceSales = {};

        estoque.forEach(item => {
            const supplier = item.fornecedor || 'Não especificado';
            const category = item.categoria || 'Não especificado';
            supplierDistribution[supplier] = supplierDistribution[supplier] || { name: supplier, value: 0 };
            categoryDistribution[category] = categoryDistribution[category] || { name: category, value: 0 };
            supplierDistribution[supplier].value += 1;
            categoryDistribution[category].value += 1;
        });

        const totalVendas = salesHistory.reduce((total, sale) => total + Number(sale.total || 0), 0);
        salesHistory.forEach(sale => {
            const method = sale.paymentMethod || 'Não definido';
            paymentMethodDistribution[method] = paymentMethodDistribution[method] || { name: method, value: 0 };
            paymentMethodDistribution[method].value += 1;
            sale.items.forEach(item => {
                const salesByType = item.type === 'produto' ? productSales : item.type === 'servico' ? serviceSales : null;
                if (!salesByType) return;
                if (!salesByType[item.id]) {
                    salesByType[item.id] = {
                        id: item.id,
                        name: item.type === 'produto' ? item.nome : item.servico,
                        quantitySold: 0,
                    };
                }
                salesByType[item.id].quantitySold += item.quantity;
            });
        });

        const topSelling = sales => Object.values(sales)
            .sort((a, b) => b.quantitySold - a.quantitySold)
            .slice(0, 10);

        return {
            valorTotal,
            totalItems,
            maisEstoque,
            menosEstoque,
            totalProdutos: estoque.length,
            fornecedorDistribution: Object.values(supplierDistribution),
            categoriaDistribution: Object.values(categoryDistribution),
            totalVendas,
            numeroVendas: salesHistory.length,
            paymentMethodDistribution: Object.values(paymentMethodDistribution),
            topSellingProducts: topSelling(productSales),
            topSellingServices: topSelling(serviceSales),
        };
    }, [estoque, salesHistory]);

    const handleAddUser = async (newUser, adminName) => {
        try {
            if (!localStorage.getItem('boycell-token')) {
                console.error('Não autorizado. Faça login novamente.');
                return false;
            }
            const data = await createUser(newUser);
            setUsers(previous => [...previous, data]);
            logAdminActivity(adminName, 'Criação de Usuário', `Vendedor "${data.name}" (${data.email}) foi criado.`);
            console.log('Vendedor adicionado com sucesso!');
            return true;
        } catch (error) {
            console.error(error.message);
            return false;
        }
    };

    const handleDeleteUser = async (userId, adminName, actingUser) => {
        const userToDelete = users.find(user => user.id === userId);
        if (!userToDelete) return;
        if (userToDelete.role === 'root') {
            console.error('O usuário root não pode ser excluído.');
            return;
        }
        if (userToDelete.role === 'admin' && actingUser.role !== 'root') {
            console.error('Apenas o usuário root pode excluir um administrador.');
            return;
        }

        if (window.confirm(`Tem certeza que deseja excluir o usuário "${userToDelete.name}"?`)) {
            try {
                const data = await deleteUser(userId);
                setUsers(current => current.filter(user => user.id !== userId));
                logAdminActivity(adminName, 'Exclusão de Usuário', `Usuário "${userToDelete.name}" (${userToDelete.email}) foi excluído.`);
                console.log(data.message);
            } catch (error) {
                console.error(error.message);
            }
        }
    };

    const handleUpdateUser = async (userId, updatedData, adminName, actingUser) => {
        try {
            const body = { ...updatedData };
            if (!body.password) delete body.password;
            const data = await updateUser(userId, body);
            setUsers(current => current.map(user => user.id === userId ? data : user));

            const oldUser = users.find(user => user.id === userId);
            const changes = [];
            if (oldUser.name !== data.name) changes.push(`Nome alterado de "${oldUser.name}" para "${data.name}"`);
            if (oldUser.email !== data.email) changes.push(`Email alterado de "${oldUser.email}" para "${data.email}"`);
            if (updatedData.password) changes.push('Senha foi alterada');
            if (actingUser.role === 'root' && JSON.stringify(oldUser.permissions) !== JSON.stringify(data.permissions)) {
                changes.push('Permissões foram alteradas');
            }
            if (changes.length > 0) {
                logAdminActivity(adminName, 'Atualização de Usuário', `Dados do usuário "${oldUser.name}" atualizados: ${changes.join('; ')}.`);
            }
            console.log('Usuário atualizado com sucesso!');
            return true;
        } catch (error) {
            console.error(error.message);
            return false;
        }
    };

    const handleResetUserPassword = async (userId, adminName, actingUser) => {
        const userToReset = users.find(user => user.id === userId);
        if (!userToReset) {
            console.error('Usuário não encontrado.');
            return;
        }
        if (userToReset.role === 'root') {
            console.error('Não é possível resetar a senha do usuário root.');
            return;
        }
        if (userToReset.role === 'admin' && actingUser.role !== 'root') {
            console.error('Apenas o usuário root pode resetar a senha de um administrador.');
            return;
        }

        if (window.confirm(`Tem certeza que deseja resetar a senha de "${userToReset.name}"? Uma nova senha será gerada.`)) {
            try {
                const { newPassword } = await resetUserPassword(userId);
                logAdminActivity(adminName, 'Reset de Senha', `A senha do usuário "${userToReset.name}" foi resetada.`);
                console.log(`Senha de ${userToReset.name} resetada para: "${newPassword}"`);
            } catch (error) {
                console.error(error.message);
            }
        }
    };

    const handleAddBanner = async (newBannerData, adminName) => {
        try {
            const data = await createBanner(newBannerData);
            setBanners(previous => [...previous, data].sort((a, b) => a.sort_order - b.sort_order));
            logAdminActivity(adminName, 'Criação de Banner', `Banner "${data.title || 'Novo'}" foi criado.`);
            console.log('Banner adicionado com sucesso!');
            return true;
        } catch (error) {
            console.error(error.message);
            return false;
        }
    };

    const handleUpdateBanner = async (bannerId, bannerData, adminName) => {
        try {
            const data = await updateBanner(bannerId, bannerData);
            setBanners(previous => previous.map(banner => banner.id === bannerId ? data : banner).sort((a, b) => a.sort_order - b.sort_order));
            logAdminActivity(adminName, 'Atualização de Banner', `Banner "${data.title || 'ID: ' + bannerId}" foi atualizado.`);
            console.log('Banner atualizado com sucesso!');
            return true;
        } catch (error) {
            console.error(error.message);
            return false;
        }
    };

    const handleDeleteBanner = async (bannerId, adminName) => {
        if (!window.confirm('Tem certeza que deseja excluir este banner?')) return;
        try {
            const data = await deleteBanner(bannerId);
            setBanners(previous => previous.filter(banner => banner.id !== bannerId));
            logAdminActivity(adminName, 'Exclusão de Banner', `Banner com ID ${bannerId} foi excluído.`);
            console.log(data.message);
        } catch (error) {
            console.error(error.message);
        }
    };

    const handleBackup = () => {
        try {
            const backupData = {
                estoque,
                servicos,
                users,
                salesHistory,
                clientes,
                activityLog,
                stockValueHistory: JSON.parse(localStorage.getItem('boycell-stockValueHistory') || '[]'),
                columns: JSON.parse(localStorage.getItem('boycell-columns') || 'null'),
                servicosColumns: JSON.parse(localStorage.getItem('boycell-servicos-columns') || 'null'),
                chartsConfig: JSON.parse(localStorage.getItem('boycell-chartsConfig') || 'null'),
            };
            const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `backup-boycell-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            console.log('Backup realizado com sucesso!');
        } catch (error) {
            console.error('Erro ao criar backup:', error);
            console.error('Ocorreu um erro ao criar o backup.');
        }
    };

    const handleRestore = (fileContent) => {
        try {
            const restoredData = JSON.parse(fileContent);
            Object.keys(restoredData).forEach(key => {
                localStorage.setItem(`boycell-${key}`, JSON.stringify(restoredData[key]));
            });
            console.log('Dados restaurados localmente! A aplicação será recarregada.');
            setTimeout(() => window.location.reload(), 2000);
        } catch (error) {
            console.error('Erro ao restaurar backup:', error);
            console.error('Arquivo de backup inválido ou corrompido.');
        }
    };

    const hasAdminAccessPermission = useMemo(() => {
        if (!currentUser) return false;
        if (currentUser.role === 'root' || currentUser.role === 'admin') return true;
        if (!currentUser.permissions) return false;

        const adminAccessPermissions = [
            ...Object.keys(PERMISSION_GROUPS.admin.permissions),
            ...Object.keys(PERMISSION_GROUPS.root.permissions),
            ...Object.keys(PERMISSION_GROUPS.siteContent.permissions),
            'manageClients',
        ];
        return adminAccessPermissions.some(permission => !!currentUser.permissions[permission]);
    }, [currentUser]);

    return {
        dashboardData,
        users,
        handleAddUser,
        handleDeleteUser,
        handleUpdateUser,
        handleResetUserPassword,
        activityLog,
        handleBackup,
        handleRestore,
        stockValueHistory,
        banners,
        handleAddBanner,
        handleUpdateBanner,
        handleDeleteBanner,
        hasAdminAccessPermission,
    };
};
