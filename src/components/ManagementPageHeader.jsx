import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ClipboardList, Home, LogOut, Menu, Moon, Package, Settings, ShoppingCart, Sun, Users, X } from 'lucide-react';
import { useTheme } from './ThemeContext.jsx';
import {
    ADMINISTRATION_ACCESS_PERMISSION_KEYS,
    CLIENT_ACCESS_PERMISSION_KEYS,
    hasAnyPermission,
    QUOTE_ACCESS_PERMISSION_KEYS,
    STOCK_ACCESS_PERMISSION_KEYS,
} from '../constants/permissions.js';

const ManagementPageHeader = ({
    title,
    description,
    currentUser,
    onLogout,
    showThemeToggle = true,
}) => {
    const location = useLocation();
    const { theme, toggleTheme } = useTheme();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const pages = [
        { path: '/', label: 'Site', icon: Home, visible: true },
        { path: '/vendas', label: 'Vendas', icon: ShoppingCart, visible: true },
        { path: '/estoque', label: 'Estoque', icon: Package, visible: hasAnyPermission(currentUser, STOCK_ACCESS_PERMISSION_KEYS) },
        { path: '/orcamento', label: 'Orçamentos', icon: ClipboardList, visible: hasAnyPermission(currentUser, QUOTE_ACCESS_PERMISSION_KEYS) },
        { path: '/clientes', label: 'Clientes', icon: Users, visible: hasAnyPermission(currentUser, CLIENT_ACCESS_PERMISSION_KEYS) },
        { path: '/admin', label: 'Administração', icon: Settings, visible: hasAnyPermission(currentUser, ADMINISTRATION_ACCESS_PERMISSION_KEYS) },
    ];

    return (
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 shadow-sm backdrop-blur">
            <div className="mx-auto flex max-w-7xl flex-col gap-3 px-3 py-3 sm:px-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-center justify-between gap-3">
                    <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-700 dark:text-green-400">Boycell · Gestão</p>
                    <h1 className="truncate text-xl font-bold text-foreground md:text-2xl">{title}</h1>
                    {description && <p className="hidden text-sm text-muted-foreground sm:block">{description}</p>}
                    </div>
                    <button
                        type="button"
                        aria-label={isMobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
                        aria-expanded={isMobileMenuOpen}
                        aria-controls="management-mobile-navigation"
                        onClick={() => setIsMobileMenuOpen(open => !open)}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-muted lg:hidden"
                    >
                        {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>

                <div className="hidden items-center gap-1 lg:flex">
                    <nav aria-label="Navegação principal" className="flex flex-wrap items-center gap-1">
                        {pages.filter(page => page.visible).map(({ path, label, icon: Icon }) => {
                            const isActive = location.pathname === path;
                            return (
                                <Link
                                    key={path}
                                    to={path}
                                    title={label}
                                    aria-label={label}
                                    aria-current={isActive ? 'page' : undefined}
                                    className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                                        isActive
                                            ? 'bg-primary text-primary-foreground shadow-sm'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                    }`}
                                >
                                    <Icon size={17} aria-hidden="true" />
                                    <span>{label}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    {showThemeToggle && (
                        <button
                            type="button"
                            onClick={toggleTheme}
                            aria-label={`Alterar para tema ${theme === 'dark' ? 'claro' : 'escuro'}`}
                            title={`Alterar para tema ${theme === 'dark' ? 'claro' : 'escuro'}`}
                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onLogout}
                        aria-label="Sair"
                        title="Sair"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
                    >
                        <LogOut size={18} />
                    </button>
                </div>
                {isMobileMenuOpen && (
                    <nav
                        id="management-mobile-navigation"
                        aria-label="Navegação principal"
                        className="grid grid-cols-2 gap-2 border-t border-border pt-3 lg:hidden"
                    >
                        {pages.filter(page => page.visible).map(({ path, label, icon: Icon }) => {
                            const isActive = location.pathname === path;
                            return (
                                <Link
                                    key={path}
                                    to={path}
                                    aria-current={isActive ? 'page' : undefined}
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className={`flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                        isActive
                                            ? 'bg-primary text-primary-foreground shadow-sm'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                    }`}
                                >
                                    <Icon size={18} aria-hidden="true" />
                                    {label}
                                </Link>
                            );
                        })}
                        {showThemeToggle && (
                            <button
                                type="button"
                                onClick={toggleTheme}
                                className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                                Tema {theme === 'dark' ? 'claro' : 'escuro'}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onLogout}
                            className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
                        >
                            <LogOut size={18} />
                            Sair
                        </button>
                    </nav>
                )}
            </div>
        </header>
    );
};

export default ManagementPageHeader;
