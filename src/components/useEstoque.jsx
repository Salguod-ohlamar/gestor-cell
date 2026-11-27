import { useState } from 'react';
import { useActivityLog } from '../hooks/useActivityLog.js';
import { useAdministration } from '../hooks/useAdministration.js';
import { useClients } from '../hooks/useClients.js';
import { useProducts } from '../hooks/useProducts.js';
import { useSales } from '../hooks/useSales.js';
import { useServices } from '../hooks/useServices.js';

export const useEstoque = (currentUser) => {
    const { activityLog, logAdminActivity } = useActivityLog();
    const products = useProducts(logAdminActivity, currentUser);
    const services = useServices(logAdminActivity, currentUser);
    const [salesHistory, setSalesHistory] = useState([]);
    const clients = useClients({ currentUser, setSalesHistory, logAdminActivity });
    const sales = useSales({
        currentUser,
        salesHistory,
        setSalesHistory,
        updateStockAfterSale: products.updateStockAfterSale,
        upsertClientFromSale: clients.upsertClientFromSale,
    });
    const administration = useAdministration({
        currentUser,
        estoque: products.estoque,
        servicos: services.servicos,
        salesHistory,
        clientes: clients.clientes,
        activityLog,
        logAdminActivity,
    });

    return {
        ...products,
        ...services,
        ...sales,
        ...clients,
        ...administration,
    };
};
