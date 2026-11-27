import { useEffect, useState } from 'react';
import { createService, deleteService, listInternalServices, updateService } from '../api/services.js';
import { useServiceList } from './useServiceList.js';
import { readCompressedImage } from '../utils/readCompressedImage.js';

const emptyService = () => ({
    servico: '', fornecedor: '', marca: '', tipoReparo: '', tecnico: '',
    preco: '', precoFinal: '', imagem: '', markup: '', destaque: true,
    tempoDeGarantia: '',
});

export const useServices = (logAdminActivity, currentUser) => {
    const [servicos, setServicos] = useState([]);
    const [loadingServicos, setLoadingServicos] = useState(true);
    const serviceList = useServiceList(servicos);
    const [isAddServicoModalOpen, setIsAddServicoModalOpen] = useState(false);
    const [isEditServicoModalOpen, setIsEditServicoModalOpen] = useState(false);
    const [editingServico, setEditingServico] = useState(null);
    const [newServico, setNewServico] = useState(emptyService);

    useEffect(() => {
        const fetchServices = async () => {
            try {
                setLoadingServicos(true);
                const data = await listInternalServices();
                setServicos(data.map(service => ({
                    ...service,
                    preco: parseFloat(String(service.preco).replace(',', '.')) || 0,
                    precoFinal: parseFloat(String(service.precoFinal).replace(',', '.')) || 0,
                })));
            } catch (error) {
                console.error('Erro ao buscar serviços da API:', error);
                console.log('Info: Não foi possível carregar os serviços. Isso pode ocorrer se não houver serviços cadastrados ou por um erro de conexão.');
            } finally {
                setLoadingServicos(false);
            }
        };
        if (currentUser?.role !== 'root' && currentUser?.permissions?.viewServices !== true) {
            setServicos([]);
            setLoadingServicos(false);
            return;
        }

        fetchServices();
    }, [currentUser?.permissions?.viewServices, currentUser?.role]);

    const handleOpenAddServicoModal = () => setIsAddServicoModalOpen(true);
    const handleCloseAddServicoModal = () => {
        setIsAddServicoModalOpen(false);
        setNewServico(emptyService());
    };

    const handleOpenEditServicoModal = (service) => {
        setEditingServico({
            ...service,
            markup: service.markup || '',
            destaque: service.destaque ?? false,
            tempoDeGarantia: service.tempoDeGarantia || '',
        });
        setIsEditServicoModalOpen(true);
    };

    const handleCloseEditServicoModal = () => {
        setIsEditServicoModalOpen(false);
        setEditingServico(null);
    };

    const handleServicoInputChange = (event) => {
        const { name, value, type, files, checked } = event.target;
        const setter = isEditServicoModalOpen ? setEditingServico : setNewServico;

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
            if (['preco', 'markup'].includes(name)) {
                const preco = parseFloat(updated.preco);
                const markup = parseFloat(updated.markup);
                if (!isNaN(preco) && !isNaN(markup) && markup >= 0) {
                    updated.precoFinal = Math.round((preco * (1 + markup / 100)) * 100) / 100;
                }
            }
            return updated;
        });
    };

    const handleAddServico = async (event, adminName) => {
        event.preventDefault();
        if (!newServico.servico || !newServico.fornecedor || !newServico.marca || !newServico.tipoReparo || !newServico.tecnico || !newServico.preco || !newServico.precoFinal) {
            console.error('Por favor, preencha todos os campos.');
            return;
        }

        try {
            const data = await createService({
                ...newServico,
                preco: parseFloat(newServico.preco),
                precoFinal: parseFloat(newServico.precoFinal),
                tempoDeGarantia: parseInt(newServico.tempoDeGarantia, 10) || 0,
            });
            setServicos(previous => [...previous, data]);
            logAdminActivity(adminName, 'Criação de Serviço', `Serviço "${data.servico}" foi criado.`);
            console.log('Serviço adicionado com sucesso!');
            handleCloseAddServicoModal();
        } catch (error) {
            console.error(error.message);
        }
    };

    const handleUpdateServico = async (event, adminName) => {
        event.preventDefault();
        if (!editingServico) return;

        const oldService = servicos.find(service => service.id === editingServico.id);
        if (!oldService) return;

        const history = [...(oldService.historico || [])];
        const changes = [];
        const labels = {
            servico: 'Serviço', fornecedor: 'Fornecedor', marca: 'Marca',
            tipoReparo: 'Tipo de Reparo', tecnico: 'Técnico', tempoDeGarantia: 'Garantia (dias)',
            preco: 'Preço', precoFinal: 'Preço Final', destaque: 'Destaque',
        };

        Object.keys(labels).forEach(key => {
            const oldValue = oldService[key];
            const newValue = editingServico[key];
            if (String(oldValue ?? '') !== String(newValue ?? '')) {
                const displayOld = key === 'destaque' ? (oldValue ? 'Sim' : 'Não') : (oldValue ?? 'N/A');
                const displayNew = key === 'destaque' ? (newValue ? 'Sim' : 'Não') : (newValue ?? 'N/A');
                changes.push(`${labels[key]} alterado de "${displayOld}" para "${displayNew}"`);
            }
        });

        if (changes.length > 0) {
            history.push({ data: new Date(), acao: 'Serviço Atualizado', detalhes: changes.join('; ') });
            logAdminActivity(adminName, 'Atualização de Serviço', `Serviço "${oldService.servico}" atualizado: ${changes.join('; ')}.`);
        }

        try {
            const data = await updateService(editingServico.id, {
                ...editingServico,
                tempoDeGarantia: parseInt(editingServico.tempoDeGarantia, 10) || 0,
                preco: parseFloat(editingServico.preco),
                precoFinal: parseFloat(editingServico.precoFinal),
                historico: history,
            });
            setServicos(current => current.map(service => service.id === editingServico.id ? data : service));
            console.log('Serviço atualizado com sucesso!');
            handleCloseEditServicoModal();
        } catch (error) {
            console.error(error.message);
        }
    };

    const handleExcluirServico = async (id, adminName) => {
        const serviceToDelete = servicos.find(service => service.id === id);
        if (!serviceToDelete) return;

        if (window.confirm('Tem certeza que deseja excluir este serviço?')) {
            try {
                const data = await deleteService(id);
                setServicos(current => current.filter(service => service.id !== id));
                logAdminActivity(adminName, 'Exclusão de Serviço', `Serviço "${serviceToDelete.servico}" (ID: ${id}) foi excluído.`);
                console.log(data.message);
            } catch (error) {
                console.error(error.message);
            }
        }
    };

    return {
        servicos,
        ...serviceList,
        isAddServicoModalOpen,
        isEditServicoModalOpen,
        editingServico,
        newServico,
        handleOpenAddServicoModal,
        handleCloseAddServicoModal,
        handleOpenEditServicoModal,
        handleCloseEditServicoModal,
        handleServicoInputChange,
        handleAddServico,
        handleUpdateServico,
        handleExcluirServico,
    };
};
