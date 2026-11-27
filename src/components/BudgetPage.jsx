import React, { useEffect, useMemo, useState } from 'react';
import {
    ArrowLeft,
    Check,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    FileText,
    Mail,
    MessageCircle,
    Minus,
    Plus,
    Printer,
    Search,
    ShoppingCart,
    Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDebounce } from '../../useDebounce.js';
import { convertQuoteToSale, createQuote, deleteQuote, listQuotes, searchQuoteCatalog } from '../api/quotes.js';
import {
    ADMINISTRATION_ACCESS_PERMISSION_KEYS,
    hasAnyPermission,
    STOCK_ACCESS_PERMISSION_KEYS,
} from '../constants/permissions.js';
import ReciboOrcamento from './ReciboOrcamento.jsx';

const CATALOG_PAGE_SIZE = 20;
const QUOTE_PAGE_SIZE = 10;
const PAYMENT_METHODS = ['Dinheiro', 'Cartão', 'Pix'];
const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const statusLabels = {
    issued: 'Aberto',
    expired: 'Expirado',
    converted: 'Convertido em venda',
};

const formatDate = value => {
    if (!value) return '—';
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('pt-BR');
};

const formatCreatedDate = value => {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('pt-BR');
};

const buildQuoteMessage = quote => {
    const lines = quote.items.map(item => (
        `• ${item.name} — ${item.quantity} x ${currencyFormatter.format(item.unitPrice)}`
    ));
    return [
        `Orçamento ${quote.quoteCode} - Boycell`,
        '',
        ...lines,
        '',
        `Total: ${currencyFormatter.format(quote.total)}`,
        `Válido até: ${formatDate(quote.expiresAt)}`,
    ].join('\n');
};

const getWhatsAppNumber = phone => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('55') || digits.length > 11) return digits;
    return `55${digits}`;
};

const BudgetPage = ({ onLogout, currentUser }) => {
    const navigate = useNavigate();
    const canCreateQuote = hasAnyPermission(currentUser, ['createQuote']);
    const canViewAllQuotes = hasAnyPermission(currentUser, ['viewAllQuotes', 'manageQuotes']);
    const canManageQuotes = hasAnyPermission(currentUser, ['manageQuotes']);
    const canCreateSale = currentUser?.role === 'root' || currentUser?.permissions?.createSale === true;
    const canViewAdministration = hasAnyPermission(currentUser, ADMINISTRATION_ACCESS_PERMISSION_KEYS);
    const canViewStock = hasAnyPermission(currentUser, STOCK_ACCESS_PERMISSION_KEYS);

    const [customer, setCustomer] = useState({
        name: '',
        cpf: '',
        phone: '',
        email: '',
    });
    const [validityDays, setValidityDays] = useState(7);
    const [selectedItems, setSelectedItems] = useState([]);
    const [catalogType, setCatalogType] = useState('all');
    const [catalogSearch, setCatalogSearch] = useState('');
    const debouncedCatalogSearch = useDebounce(catalogSearch, 300);
    const [catalogPage, setCatalogPage] = useState(0);
    const [catalogItems, setCatalogItems] = useState([]);
    const [catalogTotal, setCatalogTotal] = useState(0);
    const [isCatalogLoading, setIsCatalogLoading] = useState(false);
    const [catalogError, setCatalogError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [actionError, setActionError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [savedQuote, setSavedQuote] = useState(null);
    const [quoteToPrint, setQuoteToPrint] = useState(null);
    const [historySearch, setHistorySearch] = useState('');
    const debouncedHistorySearch = useDebounce(historySearch, 300);
    const [historyStatus, setHistoryStatus] = useState('all');
    const [historyPage, setHistoryPage] = useState(0);
    const [quotes, setQuotes] = useState([]);
    const [quotesTotal, setQuotesTotal] = useState(0);
    const [isHistoryLoading, setIsHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState('');
    const [historyRefresh, setHistoryRefresh] = useState(0);
    const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
    const [actingQuoteId, setActingQuoteId] = useState(null);

    const subtotalCents = useMemo(() => selectedItems.reduce(
        (total, item) => total + Math.round(item.unitPrice * 100) * item.quantity,
        0,
    ), [selectedItems]);
    const catalogPages = Math.ceil(catalogTotal / CATALOG_PAGE_SIZE);
    const quotePages = Math.ceil(quotesTotal / QUOTE_PAGE_SIZE);

    useEffect(() => {
        if (!canCreateQuote) {
            setCatalogItems([]);
            setCatalogTotal(0);
            return undefined;
        }

        let isCurrent = true;
        setIsCatalogLoading(true);
        setCatalogError('');
        searchQuoteCatalog({
            search: debouncedCatalogSearch.trim(),
            type: catalogType,
            limit: CATALOG_PAGE_SIZE,
            offset: catalogPage * CATALOG_PAGE_SIZE,
        }).then(result => {
            if (!isCurrent) return;
            setCatalogItems(result.items);
            setCatalogTotal(result.total);
        }).catch(error => {
            if (!isCurrent) return;
            setCatalogError(error.message);
            setCatalogItems([]);
            setCatalogTotal(0);
        }).finally(() => {
            if (isCurrent) setIsCatalogLoading(false);
        });

        return () => { isCurrent = false; };
    }, [canCreateQuote, catalogPage, catalogType, debouncedCatalogSearch]);

    useEffect(() => {
        let isCurrent = true;
        setIsHistoryLoading(true);
        setHistoryError('');
        listQuotes({
            search: debouncedHistorySearch.trim(),
            status: historyStatus,
            limit: QUOTE_PAGE_SIZE,
            offset: historyPage * QUOTE_PAGE_SIZE,
        }).then(result => {
            if (!isCurrent) return;
            setQuotes(result.quotes);
            setQuotesTotal(result.total);
        }).catch(error => {
            if (!isCurrent) return;
            setHistoryError(error.message);
            setQuotes([]);
            setQuotesTotal(0);
        }).finally(() => {
            if (isCurrent) setIsHistoryLoading(false);
        });

        return () => { isCurrent = false; };
    }, [debouncedHistorySearch, historyPage, historyRefresh, historyStatus]);

    useEffect(() => {
        if (!quoteToPrint) return undefined;

        const finishPrinting = () => {
            document.body.classList.remove('print-mode-recibo');
            setQuoteToPrint(null);
        };
        document.body.classList.add('print-mode-recibo');
        window.addEventListener('afterprint', finishPrinting, { once: true });
        window.print();

        return () => {
            window.removeEventListener('afterprint', finishPrinting);
            document.body.classList.remove('print-mode-recibo');
        };
    }, [quoteToPrint]);

    const handleCustomerChange = event => {
        const { name, value } = event.target;
        setCustomer(current => ({ ...current, [name]: value }));
    };

    const addCatalogItem = item => {
        setActionError('');
        const existing = selectedItems.find(selected => selected.type === item.type && selected.id === item.id);
        if (existing?.quantity >= 1000) {
            setActionError('A quantidade de um item não pode ultrapassar 1.000 unidades.');
            return;
        }
        setSelectedItems(current => {
            const currentItem = current.find(selected => selected.type === item.type && selected.id === item.id);
            if (!currentItem) return [...current, { ...item, quantity: 1 }];
            if (currentItem.quantity >= 1000) return current;
            return current.map(selected => (
                selected.type === item.type && selected.id === item.id
                    ? { ...selected, quantity: selected.quantity + 1 }
                    : selected
            ));
        });
    };

    const updateQuantity = (item, quantity) => {
        const nextQuantity = Number(quantity);
        if (!Number.isSafeInteger(nextQuantity) || nextQuantity < 1 || nextQuantity > 1000) return;
        setSelectedItems(current => current.map(selected => (
            selected.type === item.type && selected.id === item.id
                ? { ...selected, quantity: nextQuantity }
                : selected
        )));
    };

    const removeItem = item => {
        setSelectedItems(current => current.filter(selected => (
            selected.type !== item.type || selected.id !== item.id
        )));
    };

    const refreshHistory = () => setHistoryRefresh(current => current + 1);

    const handleCreateQuote = async event => {
        event.preventDefault();
        setActionError('');
        setSuccessMessage('');
        if (!canCreateQuote) {
            setActionError('Você não tem permissão para criar orçamentos.');
            return;
        }
        if (selectedItems.length === 0) {
            setActionError('Adicione ao menos um produto ou serviço.');
            return;
        }

        setIsSaving(true);
        try {
            const quote = await createQuote({
                customerName: customer.name,
                customerCpf: customer.cpf,
                customerPhone: customer.phone,
                customerEmail: customer.email,
                validityDays: Number(validityDays),
                items: selectedItems.map(item => ({
                    id: item.id,
                    type: item.type,
                    quantity: item.quantity,
                    expectedUnitPrice: item.unitPrice,
                })),
            });
            setSavedQuote(quote);
            setSelectedItems([]);
            setCustomer({ name: '', cpf: '', phone: '', email: '' });
            setValidityDays(7);
            setHistoryPage(0);
            refreshHistory();
            setSuccessMessage(`Orçamento ${quote.quoteCode} salvo com sucesso.`);
        } catch (error) {
            setActionError(error.message);
            if (error.status === 409) {
                setCatalogPage(0);
            }
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteQuote = async quote => {
        if (!window.confirm(`Excluir o orçamento ${quote.quoteCode}? Esta ação não pode ser desfeita.`)) return;
        setActingQuoteId(quote.id);
        setHistoryError('');
        try {
            await deleteQuote(quote.id);
            setSuccessMessage(`Orçamento ${quote.quoteCode} excluído.`);
            if (quotes.length === 1 && historyPage > 0) {
                setHistoryPage(page => page - 1);
            } else {
                refreshHistory();
            }
        } catch (error) {
            setHistoryError(error.message);
        } finally {
            setActingQuoteId(null);
        }
    };

    const handleConvertQuote = async quote => {
        setActingQuoteId(quote.id);
        setHistoryError('');
        try {
            const result = await convertQuoteToSale(quote.id, paymentMethod);
            setSuccessMessage(`Orçamento convertido em venda ${result.receiptCode}. O estoque foi atualizado.`);
            refreshHistory();
        } catch (error) {
            setHistoryError(error.message);
            refreshHistory();
        } finally {
            setActingQuoteId(null);
        }
    };

    const shareByWhatsApp = quote => {
        const number = getWhatsAppNumber(quote.customerPhone);
        const url = `https://wa.me/${number}?text=${encodeURIComponent(buildQuoteMessage(quote))}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    const pageButtonClass = 'rounded-full p-2 text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40';

    return (
        <div className="min-h-screen bg-background text-foreground">
            <div id="recibo-printable-area" className="hidden">
                <ReciboOrcamento quote={quoteToPrint} />
            </div>
            <header className="sticky top-0 z-20 bg-gray-900 shadow-lg">
                <nav className="container mx-auto flex flex-wrap items-center justify-between gap-3 p-4">
                    <h1 className="flex items-center gap-2 text-xl font-bold text-white md:text-2xl">
                        <ClipboardList size={22} />
                        Orçamentos
                    </h1>
                    <div className="flex flex-wrap items-center gap-3">
                        {canCreateSale && (
                            <button onClick={() => navigate('/vendas')} className="inline-flex items-center gap-2 text-blue-300 hover:text-blue-200">
                                <ArrowLeft size={18} />
                                <span>Vendas</span>
                            </button>
                        )}
                        {canViewStock && (
                            <button onClick={() => navigate('/estoque')} className="text-green-300 hover:text-green-200">
                                Estoque
                            </button>
                        )}
                        {canViewAdministration && (
                            <button onClick={() => navigate('/admin')} className="text-purple-300 hover:text-purple-200">
                                Administração
                            </button>
                        )}
                        <button onClick={onLogout} className="text-red-300 hover:text-red-200">
                            Sair
                        </button>
                    </div>
                </nav>
            </header>

            <main className="container mx-auto space-y-8 px-4 py-8">
                {successMessage && (
                    <div role="status" className="flex items-center gap-2 rounded-lg border border-green-500/40 bg-green-500/10 p-3 text-green-700 dark:text-green-300">
                        <Check size={18} />
                        {successMessage}
                    </div>
                )}

                {canCreateQuote && (
                    <form onSubmit={handleCreateQuote} className="space-y-6">
                        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
                            <section className="space-y-6 rounded-2xl border border-border bg-card p-5 shadow-lg md:p-6">
                                <div>
                                    <h2 className="text-2xl font-bold">Novo orçamento</h2>
                                    <p className="mt-1 text-sm text-muted-foreground">Os preços serão confirmados pelo sistema ao salvar.</p>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <label className="sm:col-span-2">
                                        <span className="mb-1 block text-sm font-medium">Nome do cliente *</span>
                                        <input
                                            name="name"
                                            value={customer.name}
                                            onChange={handleCustomerChange}
                                            maxLength={255}
                                            autoComplete="name"
                                            required
                                            className="w-full rounded-lg border border-border bg-background p-3"
                                        />
                                    </label>
                                    <label>
                                        <span className="mb-1 block text-sm font-medium">CPF/CNPJ (opcional)</span>
                                        <input
                                            name="cpf"
                                            value={customer.cpf}
                                            onChange={handleCustomerChange}
                                            maxLength={20}
                                            autoComplete="off"
                                            className="w-full rounded-lg border border-border bg-background p-3"
                                        />
                                    </label>
                                    <label>
                                        <span className="mb-1 block text-sm font-medium">Telefone</span>
                                        <input
                                            name="phone"
                                            value={customer.phone}
                                            onChange={handleCustomerChange}
                                            maxLength={30}
                                            type="tel"
                                            autoComplete="tel"
                                            className="w-full rounded-lg border border-border bg-background p-3"
                                        />
                                    </label>
                                    <label>
                                        <span className="mb-1 block text-sm font-medium">E-mail</span>
                                        <input
                                            name="email"
                                            value={customer.email}
                                            onChange={handleCustomerChange}
                                            maxLength={255}
                                            type="email"
                                            autoComplete="email"
                                            className="w-full rounded-lg border border-border bg-background p-3"
                                        />
                                    </label>
                                    <label>
                                        <span className="mb-1 block text-sm font-medium">Validade (dias)</span>
                                        <input
                                            type="number"
                                            min="1"
                                            max="365"
                                            value={validityDays}
                                            onChange={event => setValidityDays(event.target.value)}
                                            required
                                            className="w-full rounded-lg border border-border bg-background p-3"
                                        />
                                    </label>
                                </div>

                                <div className="border-t border-border pt-5">
                                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <h3 className="text-lg font-semibold">Catálogo</h3>
                                            <p className="text-sm text-muted-foreground">A busca retorna somente nome, preço de venda e garantia.</p>
                                        </div>
                                        <div className="flex rounded-lg border border-border p-1">
                                            {[
                                                ['all', 'Todos'],
                                                ['produto', 'Produtos'],
                                                ['servico', 'Serviços'],
                                            ].map(([type, label]) => (
                                                <button
                                                    key={type}
                                                    type="button"
                                                    onClick={() => {
                                                        setCatalogType(type);
                                                        setCatalogPage(0);
                                                    }}
                                                    className={`rounded-md px-3 py-1.5 text-sm ${catalogType === type ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                                                >
                                                    {label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="relative mb-4">
                                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                            type="search"
                                            value={catalogSearch}
                                            onChange={event => {
                                                setCatalogSearch(event.target.value);
                                                setCatalogPage(0);
                                            }}
                                            maxLength={100}
                                            placeholder="Buscar produto ou serviço..."
                                            className="w-full rounded-lg border border-border bg-background py-3 pl-10 pr-3"
                                        />
                                    </div>
                                    {catalogError && <p role="alert" className="mb-3 text-sm text-red-500">{catalogError}</p>}
                                    {isCatalogLoading ? (
                                        <p className="py-8 text-center text-muted-foreground">Carregando catálogo...</p>
                                    ) : catalogItems.length === 0 ? (
                                        <p className="py-8 text-center text-muted-foreground">Nenhum item encontrado.</p>
                                    ) : (
                                        <ul className="divide-y divide-border">
                                            {catalogItems.map(item => (
                                                <li key={`${item.type}-${item.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                                    <div className="min-w-0">
                                                        <p className="truncate font-medium">{item.name}</p>
                                                        <p className="text-sm text-muted-foreground">
                                                            {item.type === 'produto' ? 'Produto' : 'Serviço'}
                                                            {item.category ? ` · ${item.category}` : ''}
                                                            {item.warrantyDays > 0 ? ` · Garantia ${item.warrantyDays} dias` : ''}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <span className="whitespace-nowrap font-semibold">{currencyFormatter.format(item.unitPrice)}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => addCatalogItem(item)}
                                                            aria-label={`Adicionar ${item.name}`}
                                                            className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700"
                                                        >
                                                            <Plus size={16} />
                                                            Adicionar
                                                        </button>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                    {catalogPages > 1 && (
                                        <div className="mt-4 flex items-center justify-between text-sm">
                                            <span>Página {catalogPage + 1} de {catalogPages}</span>
                                            <div className="flex gap-2">
                                                <button type="button" className={pageButtonClass} disabled={catalogPage === 0} onClick={() => setCatalogPage(page => page - 1)} aria-label="Página anterior">
                                                    <ChevronLeft size={20} />
                                                </button>
                                                <button type="button" className={pageButtonClass} disabled={catalogPage + 1 >= catalogPages} onClick={() => setCatalogPage(page => page + 1)} aria-label="Próxima página">
                                                    <ChevronRight size={20} />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </section>

                            <section className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-lg md:p-6">
                                <div className="flex items-center gap-2">
                                    <ShoppingCart size={21} />
                                    <h2 className="text-xl font-bold">Revisão do orçamento</h2>
                                </div>
                                {selectedItems.length === 0 ? (
                                    <p className="rounded-lg bg-muted/50 p-5 text-center text-sm text-muted-foreground">Adicione itens do catálogo para começar.</p>
                                ) : (
                                    <ul className="space-y-3">
                                        {selectedItems.map(item => (
                                            <li key={`${item.type}-${item.id}`} className="rounded-lg border border-border p-3">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <p className="font-medium">{item.name}</p>
                                                        <p className="text-sm text-muted-foreground">{currencyFormatter.format(item.unitPrice)} cada</p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeItem(item)}
                                                        className="rounded p-1 text-red-500 hover:bg-red-500/10"
                                                        aria-label={`Remover ${item.name}`}
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
                                                </div>
                                                <div className="mt-3 flex items-center justify-between gap-3">
                                                    <div className="flex items-center gap-2">
                                                        <button type="button" onClick={() => updateQuantity(item, item.quantity - 1)} disabled={item.quantity <= 1} className="rounded p-1 hover:bg-muted disabled:opacity-40" aria-label={`Diminuir quantidade de ${item.name}`}>
                                                            <Minus size={16} />
                                                        </button>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            max="1000"
                                                            value={item.quantity}
                                                            onChange={event => updateQuantity(item, event.target.value)}
                                                            aria-label={`Quantidade de ${item.name}`}
                                                            className="w-16 rounded border border-border bg-background p-1 text-center"
                                                        />
                                                        <button type="button" onClick={() => updateQuantity(item, item.quantity + 1)} disabled={item.quantity >= 1000} className="rounded p-1 hover:bg-muted disabled:opacity-40" aria-label={`Aumentar quantidade de ${item.name}`}>
                                                            <Plus size={16} />
                                                        </button>
                                                    </div>
                                                    <span className="font-semibold">
                                                        {currencyFormatter.format(Math.round(item.unitPrice * 100) * item.quantity / 100)}
                                                    </span>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <div className="border-t border-border pt-4">
                                    <div className="flex items-center justify-between text-xl font-bold">
                                        <span>Total</span>
                                        <span>{currencyFormatter.format(subtotalCents / 100)}</span>
                                    </div>
                                    <p className="mt-1 text-xs text-muted-foreground">O estoque não é alterado ao gerar o orçamento.</p>
                                </div>
                                {actionError && <p role="alert" className="text-sm text-red-500">{actionError}</p>}
                                <button
                                    type="submit"
                                    disabled={isSaving || selectedItems.length === 0}
                                    className="w-full rounded-lg bg-green-600 px-4 py-3 font-bold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isSaving ? 'Salvando...' : 'Salvar orçamento'}
                                </button>
                            </section>
                        </div>
                    </form>
                )}

                {savedQuote && (
                    <section className="rounded-2xl border border-green-500/40 bg-card p-5 shadow-lg">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-bold">Orçamento salvo: {savedQuote.quoteCode}</h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Total {currencyFormatter.format(savedQuote.total)} · válido até {formatDate(savedQuote.expiresAt)}
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <button type="button" onClick={() => setQuoteToPrint(savedQuote)} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-white hover:bg-blue-700">
                                    <Printer size={17} /> Imprimir
                                </button>
                                <button type="button" onClick={() => shareByWhatsApp(savedQuote)} className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-3 py-2 text-white hover:bg-green-700">
                                    <MessageCircle size={17} /> WhatsApp
                                </button>
                                <a
                                    href={savedQuote.customerEmail ? `mailto:${savedQuote.customerEmail}?subject=${encodeURIComponent(`Orçamento ${savedQuote.quoteCode}`)}&body=${encodeURIComponent(buildQuoteMessage(savedQuote))}` : undefined}
                                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-white ${savedQuote.customerEmail ? 'bg-gray-600 hover:bg-gray-700' : 'cursor-not-allowed bg-gray-400'}`}
                                    aria-disabled={!savedQuote.customerEmail}
                                    onClick={event => { if (!savedQuote.customerEmail) event.preventDefault(); }}
                                >
                                    <Mail size={17} /> E-mail
                                </a>
                            </div>
                        </div>
                    </section>
                )}

                <section className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-lg md:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="flex items-center gap-2 text-2xl font-bold"><FileText size={22} /> {canViewAllQuotes ? 'Orçamentos salvos' : 'Meus orçamentos'}</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {canViewAllQuotes ? 'Consulta de todos os usuários.' : 'Você pode consultar os orçamentos que criou.'}
                            </p>
                        </div>
                        {canManageQuotes && <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs font-medium text-purple-700 dark:text-purple-300">Gerenciamento habilitado</span>}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
                        <label className="relative">
                            <span className="sr-only">Buscar orçamento</span>
                            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="search"
                                value={historySearch}
                                onChange={event => { setHistorySearch(event.target.value); setHistoryPage(0); }}
                                maxLength={100}
                                placeholder="Buscar por código, cliente ou telefone..."
                                className="w-full rounded-lg border border-border bg-background py-3 pl-10 pr-3"
                            />
                        </label>
                        <select
                            value={historyStatus}
                            onChange={event => { setHistoryStatus(event.target.value); setHistoryPage(0); }}
                            aria-label="Filtrar por status"
                            className="rounded-lg border border-border bg-background p-3"
                        >
                            <option value="all">Todos os status</option>
                            <option value="issued">Abertos</option>
                            <option value="expired">Expirados</option>
                            <option value="converted">Convertidos em venda</option>
                        </select>
                    </div>

                    {historyError && <p role="alert" className="text-sm text-red-500">{historyError}</p>}
                    {isHistoryLoading ? (
                        <p className="py-8 text-center text-muted-foreground">Carregando orçamentos...</p>
                    ) : quotes.length === 0 ? (
                        <p className="py-8 text-center text-muted-foreground">Nenhum orçamento encontrado.</p>
                    ) : (
                        <div className="space-y-3">
                            {quotes.map(quote => (
                                <article key={quote.id} className="rounded-xl border border-border p-4">
                                    <div className="flex flex-wrap items-start justify-between gap-4">
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-bold">{quote.quoteCode}</h3>
                                                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${quote.status === 'converted' ? 'bg-blue-500/10 text-blue-700 dark:text-blue-300' : quote.status === 'expired' ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300' : 'bg-green-500/10 text-green-700 dark:text-green-300'}`}>
                                                    {statusLabels[quote.status] || quote.status}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-sm">{quote.customerName} · {formatCreatedDate(quote.createdAt)}</p>
                                            {canViewAllQuotes && <p className="text-sm text-muted-foreground">Vendedor: {quote.sellerName}</p>}
                                            <p className="text-sm text-muted-foreground">{quote.items.length} itens · válido até {formatDate(quote.expiresAt)}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-lg font-bold">{currencyFormatter.format(quote.total)}</p>
                                            {quote.saleId && <p className="text-xs text-muted-foreground">Venda #{quote.saleId}</p>}
                                        </div>
                                    </div>
                                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                                        <button type="button" onClick={() => setQuoteToPrint(quote)} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted">
                                            <Printer size={16} /> Imprimir
                                        </button>
                                        <button type="button" onClick={() => shareByWhatsApp(quote)} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted">
                                            <MessageCircle size={16} /> WhatsApp
                                        </button>
                                        {quote.customerEmail && (
                                            <a
                                                href={`mailto:${quote.customerEmail}?subject=${encodeURIComponent(`Orçamento ${quote.quoteCode}`)}&body=${encodeURIComponent(buildQuoteMessage(quote))}`}
                                                className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
                                            >
                                                <Mail size={16} /> E-mail
                                            </a>
                                        )}
                                        {canCreateSale && quote.status === 'issued' && (
                                            <>
                                                <select
                                                    value={paymentMethod}
                                                    onChange={event => setPaymentMethod(event.target.value)}
                                                    aria-label={`Forma de pagamento para ${quote.quoteCode}`}
                                                    className="rounded-lg border border-border bg-background px-2 py-2 text-sm"
                                                >
                                                    {PAYMENT_METHODS.map(method => <option key={method} value={method}>{method}</option>)}
                                                </select>
                                                <button
                                                    type="button"
                                                    disabled={actingQuoteId === quote.id}
                                                    onClick={() => handleConvertQuote(quote)}
                                                    className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                                >
                                                    {actingQuoteId === quote.id ? 'Processando...' : 'Converter em venda'}
                                                </button>
                                            </>
                                        )}
                                        {canManageQuotes && quote.status !== 'converted' && (
                                            <button
                                                type="button"
                                                disabled={actingQuoteId === quote.id}
                                                onClick={() => handleDeleteQuote(quote)}
                                                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-500/10 disabled:opacity-50"
                                            >
                                                <Trash2 size={16} /> Excluir
                                            </button>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                    {quotePages > 1 && (
                        <div className="flex items-center justify-between border-t border-border pt-4 text-sm">
                            <span>{quotesTotal} orçamento(s) · página {historyPage + 1} de {quotePages}</span>
                            <div className="flex gap-2">
                                <button type="button" className={pageButtonClass} disabled={historyPage === 0} onClick={() => setHistoryPage(page => page - 1)} aria-label="Orçamentos anteriores">
                                    <ChevronLeft size={20} />
                                </button>
                                <button type="button" className={pageButtonClass} disabled={historyPage + 1 >= quotePages} onClick={() => setHistoryPage(page => page + 1)} aria-label="Próximos orçamentos">
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
};

export default BudgetPage;