import React, { useState, useEffect } from 'react';
import { ArrowLeft, LogOut, PlusCircle, Search, Edit, FileDown, Printer, History, Trash2, ShoppingCart, Settings, Sun, Moon, ClipboardList, Package, AlertTriangle, Wrench } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Modal from './Modal.jsx';
import { useTheme } from './ThemeContext.jsx';
import { useProductsContext, useServicesContext } from './EstoqueContext.jsx';
import DataTable from './DataTable.jsx';
import {
  ADMINISTRATION_ACCESS_PERMISSION_KEYS,
  hasAnyPermission,
  QUOTE_ACCESS_PERMISSION_KEYS,
} from '../constants/permissions.js';

// ===================================================================
// DEFINIÇÃO DAS COLUNAS DA TABELA
// ===================================================================
const fallbackInitialColumns = [
  { id: 'imagem', label: 'Imagem', sortable: false, align: 'left', printable: false },
  { id: 'nome', label: 'Produto', sortable: true, align: 'left' },
  { id: 'categoria', label: 'Categoria', sortable: true, align: 'left' },
  { id: 'marca', label: 'Marca', sortable: true, align: 'left' },
  { id: 'fornecedor', label: 'Fornecedor', sortable: true, align: 'left' },
  { id: 'emEstoque', label: 'Em Estoque', sortable: true, align: 'left' },
  { id: 'qtdaMinima', label: 'Qtda. Mínima', sortable: true, align: 'left' },
  { id: 'tempoDeGarantia', label: 'Garantia (dias)', sortable: true, align: 'left' },
  { id: 'preco', label: 'Preço', sortable: true, align: 'left' },
  { id: 'precoFinal', label: 'Preço Final', sortable: true, align: 'left', printable: false },
  { id: 'acoes', label: 'Ações', sortable: false, align: 'right', printable: false },
];

const servicosFallbackColumns = [
  { id: 'imagem', label: 'Imagem', sortable: false, align: 'left' },
  { id: 'servico', label: 'Serviço', sortable: true, align: 'left' },
  { id: 'fornecedor', label: 'Fornecedor', sortable: true, align: 'left' },
  { id: 'marca', label: 'Marca', sortable: true, align: 'left' },
  { id: 'tipoReparo', label: 'Tipo de Reparo', sortable: true, align: 'left' },
  { id: 'tecnico', label: 'Técnico', sortable: true, align: 'left' },
  { id: 'tempoDeGarantia', label: 'Garantia (dias)', sortable: true, align: 'left' },
  { id: 'preco', label: 'Preço', sortable: true, align: 'left' },
  { id: 'precoFinal', label: 'Preço Final', sortable: true, align: 'left' },
  { id: 'acoes', label: 'Ações', sortable: false, align: 'right' },
];

// ===================================================================
// PÁGINA DE CONTROLE DE ESTOQUE
// ===================================================================
const StockControl = ({ onLogout, currentUser }) => {
  const productData = useProductsContext();
  const serviceData = useServicesContext();
  const {
    paginatedEstoque,
    sortConfig,
    handleSort,
    handleExcluirProduto,
    searchTerm,
    setSearchTerm,
    showLowStockOnly,
    setShowLowStockOnly,
    currentPage,
    setCurrentPage,
    totalPages,
    isAddModalOpen,
    handleOpenAddModal,
    handleCloseAddModal,
    newProduct,
    handleInputChange,
    handleAddProduct,
    isEditModalOpen,
    handleOpenEditModal,
    handleCloseEditModal,
    editingProduct,
    handleEditInputChange,
    handleUpdateProduct,
    handleExportCSV,
    lowStockItems,
  } = productData;
  const {
    paginatedServicos,
    servicoSortConfig,
    handleServicoSort,
    handleExcluirServico,
    servicoSearchTerm,
    setServicoSearchTerm,
    servicoCurrentPage,
    setServicoCurrentPage,
    totalServicoPages,
    isAddServicoModalOpen,
    handleOpenAddServicoModal,
    handleCloseAddServicoModal,
    newServico,
    isEditServicoModalOpen,
    handleOpenEditServicoModal,
    handleCloseEditServicoModal,
    editingServico,
    handleServicoInputChange,
    handleAddServico,
    handleUpdateServico,
  } = serviceData;

  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  // ===================================================================
  // STATE & REFS
  // ===================================================================
  // Modal States
  const [isServiceHistoryModalOpen, setIsServiceHistoryModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [activeStockTab, setActiveStockTab] = useState('products');
  
  // Data States
  const [viewingServiceHistory, setViewingServiceHistory] = useState(null);
  const [viewingHistory, setViewingHistory] = useState(null);

  // UI, Filter & Config States
  const [columns, setColumns] = useState(() => {
    try {
      const savedColumns = localStorage.getItem('boycell-columns');
      return savedColumns ? JSON.parse(savedColumns) : fallbackInitialColumns;
    } catch (error) {
      console.error("Failed to parse columns from localStorage", error);
      return fallbackInitialColumns;
    }
  });
  const [servicosColumns, setServicosColumns] = useState(() => {
    try {
      const saved = localStorage.getItem('boycell-servicos-columns');
      return saved ? JSON.parse(saved) : servicosFallbackColumns;
    } catch (error) {
      console.error("Failed to parse servicos columns from localStorage", error);
      return servicosFallbackColumns;
    }
  });

  useEffect(() => {
    localStorage.setItem('boycell-columns', JSON.stringify(columns));
  }, [columns]);
  useEffect(() => {
    localStorage.setItem('boycell-servicos-columns', JSON.stringify(servicosColumns));
  }, [servicosColumns]);
  useEffect(() => {
    const afterPrint = () => {
      document.body.classList.remove('print-mode-recibo');
      document.body.classList.remove('print-mode-compra-imediata');
    };
    window.addEventListener('afterprint', afterPrint);
    return () => window.removeEventListener('afterprint', afterPrint);
  }, []);

  // ===================================================================
  // HANDLERS & HELPER FUNCTIONS
  // ===================================================================
  const handleOpenServiceHistoryModal = (service) => {
    setViewingServiceHistory(service);
    setIsServiceHistoryModalOpen(true);
  };

  const handleCloseServiceHistoryModal = () => {
    setIsServiceHistoryModalOpen(false);
    setViewingServiceHistory(null);
  };

  const handleAddNewServico = async (e) => {
    e.preventDefault();
    if (!newServico.servico || !newServico.fornecedor || !newServico.marca || !newServico.tipoReparo || !newServico.tecnico || !newServico.preco || !newServico.precoFinal) {
      console.error('Por favor, preencha todos os campos.');
      return;
    }
    await handleAddServico(e, currentUser.name);
  };
  const handlePrintCompraImediata = () => {
    document.body.classList.add('print-mode-compra-imediata');
    window.print();
  };
  const handleOpenHistoryModal = (product) => {
    setViewingHistory(product);
    setIsHistoryModalOpen(true);
  };
  const handleCloseHistoryModal = () => {
    setIsHistoryModalOpen(false);
    setViewingHistory(null);
  };

  const handleStockTabKeyDown = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();
    const nextTab = activeStockTab === 'products' ? 'services' : 'products';
    setActiveStockTab(nextTab);
    document.getElementById(`stock-${nextTab}-tab`)?.focus();
  };

  const actionButtonClasses = "inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-muted hover:bg-accent text-accent-foreground font-medium rounded-lg transition-colors duration-200 text-sm";

  const renderProductRow = (item, currentColumns) => {
    const isLowStock = item.emEstoque <= item.qtdaMinima;
    return (
      <tr 
        key={item.id}
        className={`border-b border-border transition-colors ${isLowStock ? 'bg-destructive/10 hover:bg-destructive/20' : 'hover:bg-muted/50'}`}
      >
        {currentColumns.map(col => {
          switch (col.id) {
            case 'imagem':
              return <td key={col.id} className={`p-2 printable-hidden text-${col.align}`}><img src={item.imagem || 'https://via.placeholder.com/40'} alt={item.nome} className="w-12 h-12 object-cover rounded-md bg-gray-200 dark:bg-gray-700" /></td>;
            case 'nome':
              return <td key={col.id} className={`p-4 font-medium text-${col.align}`}>{item.nome}</td>;
            case 'emEstoque':
              return <td key={col.id} className={`p-4 font-semibold text-${col.align} ${isLowStock ? 'text-red-500 dark:text-red-400' : ''}`}>{item.emEstoque}</td>;
            case 'preco':
              return <td key={col.id} className={`p-4 text-${col.align}`}>{item.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>;
            case 'precoFinal':
              return <td key={col.id} className={`p-4 text-${col.align} ${col.printable === false ? 'printable-hidden' : ''}`}>{item.precoFinal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>;
            case 'acoes':
              return (
                <td key={col.id} className={`p-4 text-${col.align} printable-hidden`}>
                  <div className="flex items-center justify-end gap-4">
                    {currentUser.permissions?.viewProductHistory && (<button onClick={() => handleOpenHistoryModal(item)} className="text-purple-500 dark:text-purple-400 hover:text-purple-600 dark:hover:text-purple-300 transition-colors" title="Ver Histórico"><History size={18} /></button>)}
                    {currentUser.permissions?.editProduct && (<button onClick={() => handleOpenEditModal(item)} className="text-blue-500 dark:text-blue-400 hover:text-blue-600 dark:hover:text-blue-300 transition-colors" title="Editar Produto"><Edit size={18} /></button>)}
                    {currentUser.permissions?.deleteProduct && (<button onClick={() => handleExcluirProduto(item.id, currentUser.name)} className="text-red-500 dark:text-red-400 hover:text-red-600 dark:hover:text-red-300 transition-colors" title="Excluir Produto"><Trash2 size={18} /></button>)}
                  </div>
                </td>
              );
            default:
              return <td key={col.id} className={`p-4 text-${col.align} ${col.printable === false ? 'printable-hidden' : ''}`}>{item[col.id]}</td>;
          }
        })}
      </tr>
    );
  };

  const renderServiceRow = (item, currentColumns) => (
    <tr key={item.id} className="border-b border-border transition-colors hover:bg-muted/50">
        {currentColumns.map(col => {
            switch (col.id) {
                case 'imagem':
                    return <td key={col.id} className={`p-2 text-${col.align}`}><img src={item.imagem || 'https://via.placeholder.com/40'} alt={item.servico} className="w-12 h-12 object-cover rounded-md bg-muted" /></td>;
                case 'preco':
                    return <td key={col.id} className={`p-4 text-${col.align}`}>{item.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>;
                case 'precoFinal':
                    return <td key={col.id} className={`p-4 text-${col.align}`}>{item.precoFinal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>;
                case 'servico':
                    return <td key={col.id} className={`p-4 font-medium text-${col.align}`}>{item.servico}</td>;
                case 'acoes':
                    return (
                        <td key={col.id} className={`p-4 text-${col.align}`}>
                            <div className="flex items-center justify-end gap-4">
                                {currentUser.permissions?.viewServiceHistory && (<button onClick={() => handleOpenServiceHistoryModal(item)} className="text-purple-500 dark:text-purple-400 hover:text-purple-600 dark:hover:text-purple-300 transition-colors" title="Ver Histórico"><History size={18} /></button>)}
                                {currentUser.permissions?.editService && (<button onClick={() => handleOpenEditServicoModal(item)} className="text-blue-500 dark:text-blue-400 hover:text-blue-600 dark:hover:text-blue-300 transition-colors" title="Editar Serviço"><Edit size={18} /></button>)}
                                {currentUser.permissions?.deleteService && (<button onClick={() => handleExcluirServico(item.id, currentUser.name)} className="text-red-500 dark:text-red-400 hover:text-red-600 dark:hover:text-red-300 transition-colors" title="Excluir Serviço"><Trash2 size={18} /></button>)}
                            </div>
                        </td>
                    );
                default:
                    return <td key={col.id} className={`p-4 text-${col.align}`}>{item[col.id]}</td>;
            }
        })}
    </tr>
  );

  // ===================================================================
  // RENDER
  // ===================================================================
  return (
    <div className="min-h-screen font-sans leading-relaxed bg-background text-foreground">
      <div id="compra-imediata-printable" className="p-8 bg-white text-black hidden">
        <div className="flex justify-between items-start mb-8">
          <h1 className="text-3xl font-bold">COMPRA IMEDIATA</h1>
          <div className="w-48 h-24 border-2 border-dashed border-gray-400 flex items-center justify-center text-gray-500">
            <p className="text-sm">Espaço para Logo</p>
          </div>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b-2 border-black">
            <tr>
              {columns.filter(c => c.printable !== false && c.id !== 'precoFinal').map(col => (
                <th key={col.id} className="p-2 font-bold">{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lowStockItems.map(item => (
              <tr key={item.id} className="border-b border-gray-200">
                {columns.filter(c => c.printable !== false && c.id !== 'precoFinal').map(col => <td key={col.id} className="p-2">{item[col.id]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <main id="estoque-non-printable-area" className="container mx-auto px-4 py-8 md:py-16">
        {/* Cabeçalho da página com título e botões de navegação */}
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-green-600 dark:text-green-400">Gestão</p>
            <h1 className="mt-1 text-3xl md:text-4xl font-bold text-foreground">Controle de Estoque</h1>
            <p className="mt-2 text-sm text-muted-foreground">Acompanhe produtos, serviços e níveis de estoque em um só lugar.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {hasAnyPermission(currentUser, QUOTE_ACCESS_PERMISSION_KEYS) && (
              <button onClick={() => navigate('/orcamento')} className="inline-flex items-center gap-2 text-orange-500 hover:text-orange-600 dark:text-orange-400 dark:hover:text-orange-300 transition-colors" title="Gerar Orçamento">
                  <ClipboardList size={20} />
                  <span className="hidden sm:inline">Orçamento</span>
              </button>
            )}

            <button onClick={() => navigate('/vendas')} className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors" title="Página de Vendas">
              <ShoppingCart size={20} />
              <span className="hidden sm:inline">Vendas</span>
            </button>
            <a href="/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300 transition-colors" title="Ver Site">
              <ArrowLeft size={20} />
              <span className="hidden sm:inline">Ver Site</span>
            </a>
            {hasAnyPermission(currentUser, ADMINISTRATION_ACCESS_PERMISSION_KEYS) && (
              <button onClick={() => navigate('/admin')} className="inline-flex items-center gap-2 text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 transition-colors" title="Painel de Administração">
                <Settings size={20} />
                <span className="hidden sm:inline">Administração</span>
              </button>
            )}
            <button onClick={toggleTheme} className="inline-flex items-center gap-2 text-yellow-600 hover:text-yellow-700 dark:text-yellow-400 dark:hover:text-yellow-300 transition-colors" title={`Alterar para Tema ${theme === 'dark' ? 'Claro' : 'Escuro'}`}>
                {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button onClick={onLogout} className="inline-flex items-center gap-2 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors" title="Sair">
              <LogOut size={20} />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        <section aria-label="Resumo do estoque" className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <article className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10 text-green-600 dark:text-green-400">
              <Package size={23} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Produtos cadastrados</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{productData.estoque.length}</p>
            </div>
          </article>
          <article className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-600 dark:text-red-400">
              <AlertTriangle size={23} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Abaixo do mínimo</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{lowStockItems.length}</p>
            </div>
          </article>
          <article className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Wrench size={23} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Serviços cadastrados</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{serviceData.servicos.length}</p>
            </div>
          </article>
        </section>

        <section className="overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="border-b border-border px-4 pt-4 sm:px-6">
            <div role="tablist" aria-label="Categorias do estoque" aria-orientation="horizontal" className="flex gap-2">
              <button
                type="button"
                id="stock-products-tab"
                role="tab"
                aria-selected={activeStockTab === 'products'}
                aria-controls="stock-tabpanel"
                tabIndex={activeStockTab === 'products' ? 0 : -1}
                onClick={() => setActiveStockTab('products')}
                onKeyDown={handleStockTabKeyDown}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                  activeStockTab === 'products'
                    ? 'border-green-500 text-green-700 dark:text-green-400'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                <Package size={18} aria-hidden="true" />
                Produtos
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{productData.estoque.length}</span>
              </button>
              <button
                type="button"
                id="stock-services-tab"
                role="tab"
                aria-selected={activeStockTab === 'services'}
                aria-controls="stock-tabpanel"
                tabIndex={activeStockTab === 'services' ? 0 : -1}
                onClick={() => setActiveStockTab('services')}
                onKeyDown={handleStockTabKeyDown}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                  activeStockTab === 'services'
                    ? 'border-blue-500 text-blue-700 dark:text-blue-400'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                <Wrench size={18} aria-hidden="true" />
                Serviços
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{serviceData.servicos.length}</span>
              </button>
            </div>
          </div>

          <div
            id="stock-tabpanel"
            role="tabpanel"
            aria-labelledby={activeStockTab === 'products' ? 'stock-products-tab' : 'stock-services-tab'}
            className="p-4 sm:p-6"
          >
            {activeStockTab === 'products' ? (
              <>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold text-green-700 dark:text-green-400">Produtos</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Consulte quantidades, preços e dados dos produtos.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {currentUser.permissions?.addProduct && (
                      <button onClick={handleOpenAddModal} className={actionButtonClasses}>
                        <PlusCircle size={18} /> Adicionar produto
                      </button>
                    )}
                    {currentUser.permissions?.exportCsv && (
                      <button onClick={handleExportCSV} className={actionButtonClasses}>
                        <FileDown size={18} /> Exportar CSV
                      </button>
                    )}
                    <button onClick={handlePrintCompraImediata} className={actionButtonClasses}>
                      <Printer size={18} /> Imprimir lista de compra
                    </button>
                  </div>
                </div>

                <div className="no-print mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="relative w-full md:max-w-sm">
                    <Search size={19} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      aria-label="Buscar produto"
                      placeholder="Buscar produto..."
                      className="w-full rounded-lg border border-border bg-background py-2.5 pl-10 pr-3 focus:outline-none focus:ring-2 focus:ring-ring"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showLowStockOnly}
                      onChange={(e) => setShowLowStockOnly(e.target.checked)}
                      className="form-checkbox h-4 w-4 rounded border-border bg-background text-primary focus:ring-ring"
                    />
                    Mostrar apenas estoque baixo
                  </label>
                </div>

                <DataTable
                  columns={columns}
                  data={paginatedEstoque}
                  sortConfig={sortConfig}
                  onSort={handleSort}
                  renderRow={renderProductRow}
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  onColumnOrderChange={setColumns}
                  noResultsMessage="Nenhum produto encontrado."
                />
              </>
            ) : (
              <>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold text-blue-700 dark:text-blue-400">Serviços</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Consulte e gerencie os serviços oferecidos.</p>
                  </div>
                  {currentUser.permissions?.addService && (
                    <button onClick={handleOpenAddServicoModal} className={actionButtonClasses}>
                      <PlusCircle size={18} /> Adicionar serviço
                    </button>
                  )}
                </div>

                <div className="no-print mb-5">
                  <div className="relative w-full md:max-w-sm">
                    <Search size={19} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      aria-label="Buscar serviço"
                      placeholder="Buscar serviço..."
                      className="w-full rounded-lg border border-border bg-background py-2.5 pl-10 pr-3 focus:outline-none focus:ring-2 focus:ring-ring"
                      value={servicoSearchTerm}
                      onChange={(e) => setServicoSearchTerm(e.target.value)}
                    />
                  </div>
                </div>

                <DataTable
                  columns={servicosColumns}
                  data={paginatedServicos}
                  sortConfig={servicoSortConfig}
                  onSort={handleServicoSort}
                  renderRow={renderServiceRow}
                  currentPage={servicoCurrentPage}
                  totalPages={totalServicoPages}
                  onPageChange={setServicoCurrentPage}
                  onColumnOrderChange={setServicosColumns}
                  noResultsMessage="Nenhum serviço encontrado."
                />
              </>
            )}
          </div>
        </section>
      </main>

      {/* =================================================================== */}
      {/* MODALS */}
      {/* =================================================================== */}
      {/* Modal para Histórico do Produto */}
      <Modal isOpen={isHistoryModalOpen} onClose={handleCloseHistoryModal}>
        {viewingHistory && (
          <>
            <h2 className="text-2xl font-bold text-center text-purple-600 dark:text-purple-400 mb-2">Histórico de Alterações</h2>
            <p className="text-center text-lg font-semibold text-gray-900 dark:text-white mb-6">{viewingHistory.nome}</p>
            <div className="max-h-96 overflow-y-auto pr-2 space-y-4">
              {viewingHistory.historico && viewingHistory.historico.length > 0 ? (
                [...viewingHistory.historico].reverse().map((entry, index) => (
                  <div key={index} className="p-4 bg-gray-100 dark:bg-gray-800 rounded-lg border-l-4 border-purple-500">
                    <div className="flex justify-between items-center mb-1">
                      <p className="text-md font-bold text-purple-600 dark:text-purple-300">{entry.acao}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(entry.data).toLocaleString('pt-BR')}
                      </p>
                    </div>
                    <p className="text-sm text-gray-700 dark:text-gray-200 whitespace-pre-wrap">{entry.detalhes.replaceAll('; ', '\n')}</p>
                  </div>
                ))
              ) : (
                <p className="text-center text-gray-500 py-8">Nenhum histórico encontrado para este produto.</p>
              )}
            </div>
          </>
        )}
      </Modal>

      {/* Modal para Adicionar Novo Produto */}
      <Modal isOpen={isAddModalOpen} onClose={handleCloseAddModal}>
        <h2 className="text-2xl font-bold text-center text-green-600 dark:text-green-400 mb-6">Adicionar Novo Produto</h2>
        <form className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4" onSubmit={(e) => handleAddProduct(e, currentUser.name)}>
            <div className="md:col-span-2">
                <label htmlFor="add-nome" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nome do Produto</label>
                <input id="add-nome" name="nome" type="text" value={newProduct.nome} onChange={handleInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
                <label htmlFor="add-categoria" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Categoria</label>
                <input id="add-categoria" name="categoria" type="text" value={newProduct.categoria} onChange={handleInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
                <label htmlFor="add-marca" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Marca</label>
                <input id="add-marca" name="marca" type="text" value={newProduct.marca} onChange={handleInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
                <label htmlFor="add-fornecedor" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Fornecedor</label>
                <input id="add-fornecedor" name="fornecedor" type="text" value={newProduct.fornecedor} onChange={handleInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
                <label htmlFor="add-emEstoque" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Em Estoque</label>
                <input id="add-emEstoque" name="emEstoque" type="number" value={newProduct.emEstoque} onChange={handleInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
                <label htmlFor="add-qtdaMinima" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Qtda. Mínima</label>
                <input id="add-qtdaMinima" name="qtdaMinima" type="number" value={newProduct.qtdaMinima} onChange={handleInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
                <label htmlFor="add-tempoDeGarantia" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Garantia (dias)</label>
                <input id="add-tempoDeGarantia" name="tempoDeGarantia" type="number" value={newProduct.tempoDeGarantia} onChange={handleInputChange} placeholder="Ex: 30" className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
            <div className="md:col-span-2">
                <label htmlFor="add-imagem" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Imagem</label>
                <input id="add-imagem" name="imagem" type="file" accept="image/*" onChange={handleInputChange} className="mt-1 block w-full text-sm text-gray-500 dark:text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-600 file:text-white hover:file:bg-green-700 cursor-pointer" />
                {newProduct.imagem && <img src={newProduct.imagem} alt="Pré-visualização" className="mt-4 w-24 h-24 object-cover rounded-lg shadow-md" />}
            </div>
            <div className="md:col-span-2 flex items-center p-3 bg-gray-100 dark:bg-gray-800/50 rounded-lg">
                <label htmlFor="add-destaque" className="flex items-center gap-3 cursor-pointer text-sm font-medium text-gray-700 dark:text-gray-300">
                    <input id="add-destaque" name="destaque" type="checkbox" checked={newProduct.destaque} onChange={handleInputChange} className="form-checkbox h-5 w-5 text-green-500 bg-gray-200 dark:bg-gray-800 border-gray-300 dark:border-gray-700 rounded focus:ring-green-500" />
                    Mostrar produto na página inicial
                </label>
            </div>
            <hr className="md:col-span-2 border-gray-300 dark:border-gray-700 my-2" />
            <div>
                <label htmlFor="add-preco" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Preço de Custo</label>
                <input id="add-preco" name="preco" type="number" step="0.01" value={newProduct.preco} onChange={handleInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" placeholder="Ex: 50.00" />
            </div>
            <div>
                <label htmlFor="add-markup" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Markup (%)</label>
                <input id="add-markup" name="markup" type="number" step="0.01" placeholder="Ex: 25" value={newProduct.markup} onChange={handleInputChange} className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
            <div className="md:col-span-2">
                <label htmlFor="add-precoFinal" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Preço Final (Venda)</label>
                <input id="add-precoFinal" name="precoFinal" type="number" step="0.01" value={newProduct.precoFinal} onChange={handleInputChange} required disabled={!!newProduct.markup} className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 disabled:bg-gray-200 dark:disabled:bg-gray-700 disabled:cursor-not-allowed" />
            </div>
            <button type="submit" className="w-full md:col-span-2 mt-4 px-4 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors duration-300">
                Salvar Produto
            </button>
        </form>
      </Modal>

      {/* Modal para Editar Produto */}
      <Modal isOpen={isEditModalOpen} onClose={handleCloseEditModal}>
        <h2 className="text-2xl font-bold text-center text-green-600 dark:text-green-400 mb-6">Editar Produto</h2>
        {editingProduct && (
            <form className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4" onSubmit={(e) => handleUpdateProduct(e, currentUser.name)}>
                <div className="md:col-span-2">
                    <label htmlFor="edit-nome" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nome do Produto</label>
                    <input id="edit-nome" name="nome" type="text" value={editingProduct.nome} onChange={handleEditInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
                <div>
                    <label htmlFor="edit-categoria" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Categoria</label>
                    <input id="edit-categoria" name="categoria" type="text" value={editingProduct.categoria} onChange={handleEditInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
                <div>
                    <label htmlFor="edit-marca" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Marca</label>
                    <input id="edit-marca" name="marca" type="text" value={editingProduct.marca} onChange={handleEditInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
                <div>
                    <label htmlFor="edit-fornecedor" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Fornecedor</label>
                    <input id="edit-fornecedor" name="fornecedor" type="text" value={editingProduct.fornecedor} onChange={handleEditInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
                <div>
                    <label htmlFor="edit-emEstoque" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Em Estoque</label>
                    <input id="edit-emEstoque" name="emEstoque" type="number" value={editingProduct.emEstoque} onChange={handleEditInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
                <div>
                    <label htmlFor="edit-qtdaMinima" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Qtda. Mínima</label>
                    <input id="edit-qtdaMinima" name="qtdaMinima" type="number" value={editingProduct.qtdaMinima} onChange={handleEditInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
                <div>
                    <label htmlFor="edit-tempoDeGarantia" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Garantia (dias)</label>
                    <input id="edit-tempoDeGarantia" name="tempoDeGarantia" type="number" value={editingProduct.tempoDeGarantia} onChange={handleEditInputChange} placeholder="Ex: 30" className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
                <div className="md:col-span-2">
                    <label htmlFor="edit-imagem" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Imagem</label>
                    <input id="edit-imagem" name="imagem" type="file" accept="image/*" onChange={handleEditInputChange} className="mt-1 block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-600 file:text-white hover:file:bg-green-700 cursor-pointer" />
                    {editingProduct.imagem && <img src={editingProduct.imagem} alt="Pré-visualização" className="mt-4 w-24 h-24 object-cover rounded-lg shadow-md" />}
                </div>
                <div className="md:col-span-2 flex items-center p-3 bg-gray-100 dark:bg-gray-800/50 rounded-lg">
                    <label htmlFor="edit-destaque" className="flex items-center gap-3 cursor-pointer text-sm font-medium text-gray-700 dark:text-gray-300">
                        <input id="edit-destaque" name="destaque" type="checkbox" checked={editingProduct.destaque} onChange={handleEditInputChange} className="form-checkbox h-5 w-5 text-green-500 bg-gray-200 dark:bg-gray-800 border-gray-300 dark:border-gray-700 rounded focus:ring-green-500" />
                        Mostrar produto na página inicial
                    </label>
                </div>
                <hr className="md:col-span-2 border-gray-300 dark:border-gray-700 my-2" />
                <div>
                    <label htmlFor="edit-preco" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Preço de Custo</label>
                    <input id="edit-preco" name="preco" type="number" step="0.01" value={editingProduct.preco} onChange={handleEditInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" placeholder="Ex: 50.00" />
                </div>
                <div>
                    <label htmlFor="edit-markup" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Markup (%)</label>
                    <input id="edit-markup" name="markup" type="number" step="0.01" placeholder="Ex: 25" value={editingProduct.markup} onChange={handleEditInputChange} className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
                <div className="md:col-span-2">
                    <label htmlFor="edit-precoFinal" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Preço Final (Venda)</label>
                    <input id="edit-precoFinal" name="precoFinal" type="number" step="0.01" value={editingProduct.precoFinal} onChange={handleEditInputChange} required disabled={!!editingProduct.markup} className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 disabled:bg-gray-200 dark:disabled:bg-gray-700 disabled:cursor-not-allowed" />
                </div>
                <button type="submit" className="w-full md:col-span-2 mt-4 px-4 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors duration-300">
                    Salvar Alterações
                </button>
            </form>
        )}
      </Modal>

      {/* Modal para Adicionar Novo Serviço */}
      <Modal isOpen={isAddServicoModalOpen} onClose={handleCloseAddServicoModal}>
        <h2 className="text-2xl font-bold text-center text-blue-600 dark:text-blue-400 mb-6">Adicionar Novo Serviço</h2>
        <form className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4" onSubmit={handleAddNewServico}>
          <div className="md:col-span-2">
            <label htmlFor="servico-add-servico" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nome do Serviço</label>
            <input id="servico-add-servico" name="servico" type="text" value={newServico.servico} onChange={handleServicoInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label htmlFor="servico-add-fornecedor" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Fornecedor (Peças)</label>
            <input id="servico-add-fornecedor" name="fornecedor" type="text" value={newServico.fornecedor} onChange={handleServicoInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label htmlFor="servico-add-marca" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Marca do Aparelho</label>
            <input id="servico-add-marca" name="marca" type="text" value={newServico.marca} onChange={handleServicoInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label htmlFor="servico-add-tipoReparo" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tipo de Reparo</label>
            <input id="servico-add-tipoReparo" name="tipoReparo" type="text" value={newServico.tipoReparo} onChange={handleServicoInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label htmlFor="servico-add-tecnico" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Técnico Responsável</label>
            <input id="servico-add-tecnico" name="tecnico" type="text" value={newServico.tecnico} onChange={handleServicoInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label htmlFor="servico-add-garantia" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Garantia (dias)</label>
            <input id="servico-add-garantia" name="tempoDeGarantia" type="number" value={newServico.tempoDeGarantia} onChange={handleServicoInputChange} placeholder="Ex: 90" className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="servico-add-imagem" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Imagem</label>
            <input id="servico-add-imagem" name="imagem" type="file" accept="image/*" onChange={handleServicoInputChange} className="mt-1 block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer" />
            {newServico.imagem && <img src={newServico.imagem} alt="Pré-visualização" className="mt-4 w-24 h-24 object-cover rounded-lg shadow-md" />}
          </div>
          <div className="md:col-span-2 flex items-center p-3 bg-gray-100 dark:bg-gray-800/50 rounded-lg">
            <label htmlFor="servico-destaque" className="flex items-center gap-3 cursor-pointer text-sm font-medium text-gray-700 dark:text-gray-300">
              <input id="servico-destaque" name="destaque" type="checkbox" checked={newServico.destaque} onChange={handleServicoInputChange} className="form-checkbox h-5 w-5 text-blue-500 bg-gray-200 dark:bg-gray-800 border-gray-300 dark:border-gray-700 rounded focus:ring-blue-500" />
              Mostrar serviço na página inicial
            </label>
          </div>
          <hr className="md:col-span-2 border-gray-300 dark:border-gray-700 my-2" />
          <div>
            <label htmlFor="servico-add-preco" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Preço de Custo</label>
            <input id="servico-add-preco" name="preco" type="number" step="0.01" value={newServico.preco} onChange={handleServicoInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Ex: 300.00" />
          </div>
          <div>
            <label htmlFor="servico-add-markup" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Markup (%)</label>
            <input id="servico-add-markup" name="markup" type="number" step="0.01" placeholder="Ex: 100" value={newServico.markup} onChange={handleServicoInputChange} className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="servico-add-precoFinal" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Preço Final (Cobrado)</label>
            <input id="servico-add-precoFinal" name="precoFinal" type="number" step="0.01" value={newServico.precoFinal} onChange={handleServicoInputChange} required disabled={!!newServico.markup} className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-200 dark:disabled:bg-gray-700 disabled:cursor-not-allowed" />
          </div>
          <button type="submit" className="w-full md:col-span-2 mt-4 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-300">
            Salvar Serviço
          </button>
        </form>
      </Modal>

      {/* Modal para Editar Serviço */}
      <Modal isOpen={isEditServicoModalOpen} onClose={handleCloseEditServicoModal}>
        <h2 className="text-2xl font-bold text-center text-blue-600 dark:text-blue-400 mb-6">Editar Serviço</h2>
        {editingServico && ( // Ensure editingServico is not null
          <form className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4" onSubmit={(e) => handleUpdateServico(e, currentUser.name)}>
            <div className="md:col-span-2">
              <label htmlFor="servico-edit-servico" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nome do Serviço</label>
              <input id="servico-edit-servico" name="servico" type="text" value={editingServico.servico} onChange={handleServicoInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label htmlFor="servico-edit-fornecedor" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Fornecedor (Peças)</label>
              <input id="servico-edit-fornecedor" name="fornecedor" type="text" value={editingServico.fornecedor} onChange={handleServicoInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label htmlFor="servico-edit-marca" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Marca do Aparelho</label>
              <input id="servico-edit-marca" name="marca" type="text" value={editingServico.marca} onChange={handleServicoInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label htmlFor="servico-edit-tipoReparo" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tipo de Reparo</label>
              <input id="servico-edit-tipoReparo" name="tipoReparo" type="text" value={editingServico.tipoReparo} onChange={handleServicoInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label htmlFor="servico-edit-tecnico" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Técnico Responsável</label>
              <input id="servico-edit-tecnico" name="tecnico" type="text" value={editingServico.tecnico} onChange={handleServicoInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label htmlFor="servico-edit-garantia" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Garantia (dias)</label>
              <input id="servico-edit-garantia" name="tempoDeGarantia" type="number" value={editingServico.tempoDeGarantia} onChange={handleServicoInputChange} placeholder="Ex: 90" className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="servico-edit-imagem" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Imagem</label>
              <input id="servico-edit-imagem" name="imagem" type="file" accept="image/*" onChange={handleServicoInputChange} className="mt-1 block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer" />
              {editingServico.imagem && <img src={editingServico.imagem} alt="Pré-visualização" className="mt-4 w-24 h-24 object-cover rounded-lg shadow-md" />}
            </div>
            <div className="md:col-span-2 flex items-center p-3 bg-gray-100 dark:bg-gray-800/50 rounded-lg">
              <label htmlFor="servico-edit-destaque" className="flex items-center gap-3 cursor-pointer text-sm font-medium text-gray-700 dark:text-gray-300">
                <input id="servico-edit-destaque" name="destaque" type="checkbox" checked={editingServico.destaque} onChange={handleServicoInputChange} className="form-checkbox h-5 w-5 text-blue-500 bg-gray-200 dark:bg-gray-800 border-gray-300 dark:border-gray-700 rounded focus:ring-blue-500" />
                Mostrar serviço na página inicial
              </label>
            </div>
            <hr className="md:col-span-2 border-gray-300 dark:border-gray-700 my-2" />
            <div>
              <label htmlFor="servico-edit-preco" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Preço de Custo</label>
              <input id="servico-edit-preco" name="preco" type="number" step="0.01" value={editingServico.preco} onChange={handleServicoInputChange} required className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Ex: 300.00" />
            </div>
            <div>
              <label htmlFor="servico-edit-markup" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Markup (%)</label>
              <input id="servico-edit-markup" name="markup" type="number" step="0.01" placeholder="Ex: 100" value={editingServico.markup} onChange={handleServicoInputChange} className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="servico-edit-precoFinal" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Preço Final (Cobrado)</label>
              <input id="servico-edit-precoFinal" name="precoFinal" type="number" step="0.01" value={editingServico.precoFinal} onChange={handleServicoInputChange} required disabled={!!editingServico.markup} className="mt-1 block w-full p-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-200 dark:disabled:bg-gray-700 disabled:cursor-not-allowed" />
            </div>
            <button type="submit" className="w-full md:col-span-2 mt-4 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-300">
              Salvar Alterações
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default StockControl;
