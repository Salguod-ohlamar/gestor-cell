import { useMemo, useState } from 'react';

const ITEMS_PER_PAGE = 5;

export const useServiceList = (services) => {
    const [servicoSearchTerm, setServicoSearchTerm] = useState('');
    const [servicoSortConfig, setServicoSortConfig] = useState({ key: 'servico', direction: 'ascending' });
    const [servicoCurrentPage, setServicoCurrentPage] = useState(1);

    const handleServicoSort = (key) => {
        const direction = servicoSortConfig.key === key && servicoSortConfig.direction === 'ascending'
            ? 'descending'
            : 'ascending';
        setServicoSortConfig({ key, direction });
    };

    const filteredServicos = useMemo(() =>
        services.filter(item =>
            (item.servico || '').toLowerCase().includes(servicoSearchTerm.toLowerCase())
        ), [services, servicoSearchTerm]);

    const sortedServicos = useMemo(() => {
        const sortableItems = [...filteredServicos];
        if (servicoSortConfig.key) {
            sortableItems.sort((a, b) => {
                let valA = a[servicoSortConfig.key];
                let valB = b[servicoSortConfig.key];

                if (['preco', 'precoFinal'].includes(servicoSortConfig.key)) {
                    valA = Number(valA) || 0;
                    valB = Number(valB) || 0;
                } else {
                    valA = String(valA || '');
                    valB = String(valB || '');
                }

                if (valA < valB) return servicoSortConfig.direction === 'ascending' ? -1 : 1;
                if (valA > valB) return servicoSortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return sortableItems;
    }, [filteredServicos, servicoSortConfig]);

    const totalServicoPages = Math.ceil(sortedServicos.length / ITEMS_PER_PAGE);
    const paginatedServicos = useMemo(() => {
        const startIndex = (servicoCurrentPage - 1) * ITEMS_PER_PAGE;
        return sortedServicos.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [sortedServicos, servicoCurrentPage]);

    return {
        servicoSearchTerm,
        setServicoSearchTerm,
        servicoSortConfig,
        handleServicoSort,
        servicoCurrentPage,
        setServicoCurrentPage,
        totalServicoPages,
        paginatedServicos,
    };
};
