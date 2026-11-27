import React, { useEffect, useState } from 'react';
import { getPublicHomepageSettings, updateHomepageSettings } from '../api/homepageSettings.js';
import { DialogDescription, DialogTitle } from '@/components/ui/dialog';

const HomepageDisplaySettings = () => {
    const [productsPerCategory, setProductsPerCategory] = useState('4');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        let isCurrent = true;
        getPublicHomepageSettings()
            .then(settings => {
                if (isCurrent) setProductsPerCategory(String(settings.productsPerCategory));
            })
            .catch(error => {
                if (isCurrent) setErrorMessage(error.message);
            })
            .finally(() => {
                if (isCurrent) setIsLoading(false);
            });

        return () => { isCurrent = false; };
    }, []);

    const handleSubmit = async event => {
        event.preventDefault();
        setErrorMessage('');
        setSuccessMessage('');
        setIsSaving(true);
        try {
            const settings = await updateHomepageSettings(Number(productsPerCategory));
            setProductsPerCategory(String(settings.productsPerCategory));
            setSuccessMessage('Quantidade atualizada com sucesso.');
        } catch (error) {
            setErrorMessage(error.message);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <section className="space-y-5">
            <div>
                <DialogTitle className="text-2xl font-bold text-green-600 dark:text-green-400">
                    Exibição de produtos na página inicial
                </DialogTitle>
                <DialogDescription className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                    Ajuste quantos cards aparecem por vez em cada categoria. Os demais ficam acessíveis pela rolagem horizontal.
                </DialogDescription>
            </div>

            {isLoading ? (
                <p role="status" className="text-sm text-gray-600 dark:text-gray-300">Carregando configuração...</p>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    <label className="block max-w-sm">
                        <span className="mb-1 block text-sm font-medium">Cards visíveis por categoria (1 a 8)</span>
                        <input
                            type="number"
                            min="1"
                            max="8"
                            step="1"
                            required
                            value={productsPerCategory}
                            onChange={event => setProductsPerCategory(event.target.value)}
                            className="w-full rounded-lg border border-gray-300 bg-white p-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </label>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        Em telas menores, a quantidade se adapta para manter os cards legíveis.
                    </p>
                    {errorMessage && <p role="alert" className="text-sm text-red-500">{errorMessage}</p>}
                    {successMessage && <p role="status" className="text-sm text-green-600 dark:text-green-400">{successMessage}</p>}
                    <button
                        type="submit"
                        disabled={isSaving}
                        className="rounded-lg bg-green-600 px-4 py-2 font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isSaving ? 'Salvando...' : 'Salvar configuração'}
                    </button>
                </form>
            )}
        </section>
    );
};

export default HomepageDisplaySettings;
