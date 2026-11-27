import { useEffect } from 'react';
import { createSale, listSales } from '../api/sales.js';

export const useSales = ({
    currentUser,
    salesHistory,
    setSalesHistory,
    updateStockAfterSale,
    upsertClientFromSale,
}) => {
    useEffect(() => {
        const fetchSalesHistory = async () => {
            try {
                if (!localStorage.getItem('boycell-token') || currentUser?.permissions?.viewSalesHistory !== true) {
                    setSalesHistory([]);
                    return;
                }
                setSalesHistory(await listSales());
            } catch (error) {
                console.error('Erro ao buscar histórico de vendas da API:', error);
                console.error('Não foi possível carregar o histórico de vendas.');
                setSalesHistory([]);
            }
        };

        if (currentUser) {
            fetchSalesHistory();
        } else {
            setSalesHistory([]);
        }
    }, [currentUser, setSalesHistory]);

    const handleSale = async (saleDetails) => {
        try {
            const data = await createSale(saleDetails);
            setSalesHistory(previous => [data, ...previous]);
            updateStockAfterSale(data.items);
            upsertClientFromSale(data);
            return data;
        } catch (error) {
            console.error(error.message);
            return null;
        }
    };

    return { salesHistory, handleSale };
};
