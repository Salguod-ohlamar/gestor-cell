import { useEffect, useState } from 'react';
import { deleteClient, listClients, updateClient } from '../api/clients.js';

export const useClients = ({ currentUser, setSalesHistory, logAdminActivity }) => {
    const [clientes, setClientes] = useState([]);

    useEffect(() => {
        const fetchClients = async () => {
            try {
                if (
                    !localStorage.getItem('boycell-token')
                    || (currentUser?.permissions?.viewClients !== true
                        && currentUser?.permissions?.manageClients !== true)
                ) {
                    setClientes([]);
                    return;
                }
                setClientes(await listClients());
            } catch (error) {
                console.error('Erro ao buscar clientes da API:', error);
                console.log('Info: Não foi possível carregar os clientes. Isso pode ocorrer se não houver clientes cadastrados ou por um erro de conexão.');
                setClientes([]);
            }
        };

        if (currentUser) {
            fetchClients();
        } else {
            setClientes([]);
        }
    }, [currentUser]);

    const upsertClientFromSale = (sale) => {
        setClientes(current => {
            const existing = current.find(client => client.id === sale.clienteId);
            const client = {
                id: sale.clienteId,
                name: sale.customer,
                cpf: sale.customerCpf,
                phone: sale.customerPhone,
                email: sale.customerEmail,
                lastPurchase: sale.date,
            };
            return existing
                ? current.map(item => item.id === sale.clienteId ? { ...item, ...client } : item)
                : [...current, client];
        });
    };

    const handleUpdateCliente = async (clienteId, updatedData, adminName) => {
        try {
            const data = await updateClient(clienteId, updatedData);
            setClientes(current => current.map(client => client.id === clienteId ? data : client));
            logAdminActivity(adminName, 'Atualização de Cliente', `Dados do cliente "${data.name}" foram atualizados.`);
            console.log('Cliente atualizado com sucesso!');
            return true;
        } catch (error) {
            console.error(error.message);
            return false;
        }
    };

    const handleDeleteCliente = async (clienteId, adminName) => {
        const clientToDelete = clientes.find(client => client.id === clienteId);
        if (!clientToDelete) return;

        if (window.confirm('vc perdera os dados do cliente e todo o historico pertencente a ele, será irrecuperavel!!! tem certeza?')) {
            try {
                const data = await deleteClient(clienteId);
                setClientes(current => current.filter(client => client.id !== clienteId));
                if (clientToDelete.cpf) {
                    setSalesHistory(current => current.filter(sale => sale.customerCpf !== clientToDelete.cpf));
                }
                logAdminActivity(adminName, 'Exclusão de Cliente', `Cliente "${clientToDelete.name}" (CPF: ${clientToDelete.cpf}) foi excluído.`);
                console.log(data.message);
            } catch (error) {
                console.error(error.message);
            }
        }
    };

    return {
        clientes,
        upsertClientFromSale,
        handleUpdateCliente,
        handleDeleteCliente,
    };
};
