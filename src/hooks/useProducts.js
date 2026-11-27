import { useEffect, useState } from 'react';
import Papa from 'papaparse';
import { createProduct, deleteProduct, listInternalProducts, updateProduct } from '../api/products.js';
import { useProductList } from './useProductList.js';
import { readCompressedImage } from '../utils/readCompressedImage.js';

const emptyProduct = () => ({
    nome: '', categoria: '', marca: '', fornecedor: '', emEstoque: '',
    qtdaMinima: '', preco: '', markup: '', precoFinal: '', imagem: '',
    destaque: true, tempoDeGarantia: '',
});

export const useProducts = (logAdminActivity, currentUser) => {
    const [estoque, setEstoque] = useState([]);
    const [loadingEstoque, setLoadingEstoque] = useState(true);
    const productList = useProductList(estoque);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [newProduct, setNewProduct] = useState(emptyProduct);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                setLoadingEstoque(true);
                const data = await listInternalProducts();
                setEstoque(data.map(product => ({
                    ...product,
                    preco: parseFloat(String(product.preco).replace(',', '.')) || 0,
                    precoFinal: parseFloat(String(product.precoFinal).replace(',', '.')) || 0,
                    emEstoque: parseInt(product.emEstoque, 10) || 0,
                    qtdaMinima: parseInt(product.qtdaMinima, 10) || 0,
                })));
            } catch (error) {
                console.error('Erro ao buscar produtos da API:', error);
                console.log('Info: Não foi possível carregar os produtos. Isso pode ocorrer se não houver produtos cadastrados ou por um erro de conexão.');
            } finally {
                setLoadingEstoque(false);
            }
        };

        if (currentUser?.role !== 'root' && currentUser?.permissions?.viewProducts !== true) {
            setEstoque([]);
            setLoadingEstoque(false);
            return;
        }

        fetchProducts();
    }, [currentUser?.permissions?.viewProducts, currentUser?.role]);

    const handleOpenAddModal = () => setIsAddModalOpen(true);
    const handleCloseAddModal = () => {
        setIsAddModalOpen(false);
        setNewProduct(emptyProduct());
    };

    const handleOpenEditModal = (product) => {
        setEditingProduct({
            ...product,
            markup: product.markup || '',
            imagem: product.imagem || '',
            historico: product.historico || [],
            categoria: product.categoria || '',
            destaque: product.destaque ?? false,
            tempoDeGarantia: product.tempoDeGarantia || '',
        });
        setIsEditModalOpen(true);
    };

    const handleCloseEditModal = () => {
        setIsEditModalOpen(false);
        setEditingProduct(null);
    };

    const updateProductForm = (setter, event) => {
        const { name, value, type, checked, files } = event.target;
        if (type === 'file' && files && files[0]) {
            readCompressedImage(files[0], { maxSizeMB: 1, maxWidthOrHeight: 1024, useWebWorker: true })
                .then(imagem => setter(previous => ({ ...previous, imagem })))
                .catch(error => {
                    console.error('Erro ao comprimir imagem:', error);
                    console.error('Falha ao processar a imagem. Tente uma imagem menor ou de outro formato.');
                });
            return;
        }

        setter(previous => {
            const updated = { ...previous, [name]: type === 'checkbox' ? checked : value };
            if (name === 'precoFinal') updated.markup = '';

            if (['preco', 'markup', 'incluirIcms'].includes(name)) {
                const preco = parseFloat(updated.preco);
                const markup = parseFloat(updated.markup);

                if (!isNaN(preco) && !isNaN(markup) && markup >= 0) {
                    let precoFinal = preco * (1 + markup / 100);
                    if (updated.incluirIcms) precoFinal *= 1.18;
                    updated.precoFinal = Math.round(precoFinal * 100) / 100;
                } else if (name === 'incluirIcms') {
                    const precoFinalValue = parseFloat(updated.precoFinal);
                    if (!isNaN(precoFinalValue)) {
                        updated.precoFinal = Math.round((checked ? precoFinalValue * 1.18 : precoFinalValue / 1.18) * 100) / 100;
                    }
                }
            }
            return updated;
        });
    };

    const handleInputChange = (event) => updateProductForm(setNewProduct, event);
    const handleEditInputChange = (event) => updateProductForm(setEditingProduct, event);

    const handleAddProduct = async (event, adminName) => {
        event.preventDefault();
        if (!newProduct.nome || !newProduct.categoria || !newProduct.marca || !newProduct.fornecedor || !newProduct.emEstoque || !newProduct.qtdaMinima || !newProduct.preco || !newProduct.precoFinal) {
            console.error('Por favor, preencha todos os campos obrigatórios.');
            return;
        }

        setIsSubmitting(true);
        try {
            const data = await createProduct({
                ...newProduct,
                emEstoque: parseInt(newProduct.emEstoque, 10),
                qtdaMinima: parseInt(newProduct.qtdaMinima, 10),
                preco: parseFloat(newProduct.preco),
                precoFinal: parseFloat(newProduct.precoFinal),
                tempoDeGarantia: parseInt(newProduct.tempoDeGarantia, 10) || 0,
            });
            setEstoque(previous => [...previous, data]);
            logAdminActivity(adminName, 'Criação de Produto', `Produto "${data.nome}" foi criado.`);
            console.log('Produto adicionado com sucesso!');
            handleCloseAddModal();
        } catch (error) {
            console.error(error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdateProduct = async (event, adminName) => {
        event.preventDefault();
        if (!editingProduct) return;

        const oldItem = estoque.find(item => item.id === editingProduct.id);
        if (!oldItem) return;

        const history = [...(oldItem.historico || [])];
        const changes = [];
        const labels = {
            nome: 'Nome', marca: 'Marca', categoria: 'Categoria', destaque: 'Destaque na Home',
            fornecedor: 'Fornecedor', emEstoque: 'Estoque', qtdaMinima: 'Qtda. Mínima',
            preco: 'Preço', tempoDeGarantia: 'Garantia (dias)', precoFinal: 'Preço Final',
        };

        Object.keys(labels).forEach(key => {
            const oldValue = oldItem[key];
            const newValue = editingProduct[key];
            if (String(oldValue ?? '') !== String(newValue ?? '')) {
                const displayOld = key === 'destaque' ? (oldValue ? 'Sim' : 'Não') : (oldValue ?? 'N/A');
                const displayNew = key === 'destaque' ? (newValue ? 'Sim' : 'Não') : (newValue ?? 'N/A');
                changes.push(`${labels[key]} alterado de "${displayOld}" para "${displayNew}"`);
            }
        });

        if (changes.length > 0) {
            history.push({ data: new Date(), acao: 'Produto Atualizado', detalhes: changes.join('; ') });
            logAdminActivity(adminName, 'Atualização de Produto', `Produto "${oldItem.nome}" atualizado: ${changes.join('; ')}.`);
        }

        try {
            const data = await updateProduct(editingProduct.id, {
                ...editingProduct,
                emEstoque: parseInt(editingProduct.emEstoque, 10),
                qtdaMinima: parseInt(editingProduct.qtdaMinima, 10),
                preco: parseFloat(editingProduct.preco),
                precoFinal: parseFloat(editingProduct.precoFinal),
                tempoDeGarantia: parseInt(editingProduct.tempoDeGarantia, 10) || 0,
                historico: history,
            });
            setEstoque(current => current.map(item => item.id === editingProduct.id ? data : item));
            console.log('Produto atualizado com sucesso!');
            handleCloseEditModal();
        } catch (error) {
            console.error(error.message);
        }
    };

    const handleExcluirProduto = async (idProduto, adminName) => {
        const productToDelete = estoque.find(item => item.id === idProduto);
        if (!productToDelete) return;

        if (window.confirm('Tem certeza que deseja excluir este produto?')) {
            try {
                const data = await deleteProduct(idProduto);
                setEstoque(current => current.filter(item => item.id !== idProduto));
                logAdminActivity(adminName, 'Exclusão de Produto', `Produto "${productToDelete.nome}" (ID: ${idProduto}) foi excluído.`);
                console.log(data.message);
            } catch (error) {
                console.error(error.message);
            }
        }
    };

    const updateStockAfterSale = (items) => {
        setEstoque(current => {
            const next = [...current];
            items.forEach(item => {
                if (item.type !== 'produto') return;
                const index = next.findIndex(product => product.id === item.id);
                if (index !== -1) {
                    next[index] = {
                        ...next[index],
                        emEstoque: (Number(next[index].emEstoque) || 0) - item.quantity,
                    };
                }
            });
            return next;
        });
    };

    return {
        estoque,
        ...productList,
        isAddModalOpen,
        isEditModalOpen,
        editingProduct,
        newProduct,
        isSubmitting,
        handleOpenAddModal,
        handleCloseAddModal,
        handleOpenEditModal,
        handleCloseEditModal,
        handleInputChange,
        handleEditInputChange,
        handleAddProduct,
        handleUpdateProduct,
        handleExcluirProduto,
        updateStockAfterSale,
        handleExportCSV: () => {
            if (productList.sortedEstoque.length === 0) {
                console.warn('Não há dados para exportar.');
                return;
            }
            const csvData = productList.sortedEstoque.map(item => ({
                'Produto': item.nome,
                'Marca': item.marca,
                'Categoria': item.categoria,
                'Fornecedor': item.fornecedor,
                'Em Estoque': item.emEstoque,
                'Qtda. Mínima': item.qtdaMinima,
                'Preço': item.preco,
                'Markup (%)': item.markup,
                'Preço Final': item.precoFinal,
            }));
            const blob = new Blob([`\uFEFF${Papa.unparse(csvData)}`], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'estoque_boycell.csv';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        },
    };
};
