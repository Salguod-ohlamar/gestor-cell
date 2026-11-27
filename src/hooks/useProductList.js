import { useEffect, useMemo, useState } from 'react';

const ITEMS_PER_PAGE = 5;

export const useProductList = (products) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'nome', direction: 'ascending' });
    const [currentPage, setCurrentPage] = useState(1);
    const [showLowStockOnly, setShowLowStockOnly] = useState(false);

    const handleSort = (key) => {
        const direction = sortConfig.key === key && sortConfig.direction === 'ascending'
            ? 'descending'
            : 'ascending';
        setSortConfig({ key, direction });
    };

    const filteredEstoque = useMemo(() =>
        products.filter(item => {
            const searchMatch = (item.nome || '').toLowerCase().includes(searchTerm.toLowerCase());
            const stockMatch = !showLowStockOnly || Number(item.emEstoque) <= Number(item.qtdaMinima);
            return searchMatch && stockMatch;
        }), [products, searchTerm, showLowStockOnly]);

    const sortedEstoque = useMemo(() => {
        const sortableItems = [...filteredEstoque];
        if (sortConfig.key) {
            sortableItems.sort((a, b) => {
                let valA = a[sortConfig.key];
                let valB = b[sortConfig.key];

                if (['preco', 'precoFinal', 'emEstoque', 'qtdaMinima'].includes(sortConfig.key)) {
                    valA = Number(valA) || 0;
                    valB = Number(valB) || 0;
                } else {
                    valA = String(valA || '');
                    valB = String(valB || '');
                }

                if (valA < valB) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (valA > valB) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return sortableItems;
    }, [filteredEstoque, sortConfig]);

    const totalPages = Math.ceil(sortedEstoque.length / ITEMS_PER_PAGE);
    const paginatedEstoque = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return sortedEstoque.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [sortedEstoque, currentPage]);

    const lowStockItems = useMemo(() =>
        products.filter(item => Number(item.emEstoque) <= Number(item.qtdaMinima))
            .sort((a, b) => (a.nome || '').localeCompare(b.nome || ''))
    , [products]);

    useEffect(() => {
        if (currentPage > totalPages && totalPages > 0) {
            setCurrentPage(1);
        }
    }, [currentPage, totalPages]);

    return {
        searchTerm,
        setSearchTerm,
        sortConfig,
        handleSort,
        currentPage,
        setCurrentPage,
        showLowStockOnly,
        setShowLowStockOnly,
        sortedEstoque,
        paginatedEstoque,
        totalPages,
        lowStockItems,
    };
};
