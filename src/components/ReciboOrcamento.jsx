import React from 'react';

const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const statusLabels = {
    issued: 'Aberto',
    expired: 'Expirado',
    converted: 'Convertido em venda',
};

const formatMoney = value => {
    const amount = Number(value);
    return Number.isFinite(amount) ? currencyFormatter.format(amount) : 'Valor indisponível';
};

const formatDate = value => {
    if (!value) return '—';
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('pt-BR');
};

const ReciboOrcamento = ({ quote }) => {
    if (!quote) return null;

    const items = Array.isArray(quote.items) ? quote.items : [];
    const createdAt = new Date(quote.createdAt);
    const formattedCreatedAt = Number.isNaN(createdAt.getTime())
        ? '—'
        : createdAt.toLocaleString('pt-BR');

    return (
        <div className="bg-white p-8 font-sans text-xs text-black">
            <header className="mb-6 border-b border-black pb-4 text-center">
                <h1 className="text-2xl font-bold">Boycell</h1>
                <p className="mt-1 text-sm font-semibold">ORÇAMENTO</p>
                <p className="mt-2 font-semibold">Código: {quote.quoteCode || '—'}</p>
                <p>Status: {statusLabels[quote.status] || 'Aberto'}</p>
                <p className="mt-1 text-[10px] italic">Este orçamento não é documento fiscal.</p>
            </header>

            <section className="mb-5 grid grid-cols-2 gap-2">
                <p>Emitido: {formattedCreatedAt}</p>
                <p>Válido até: {formatDate(quote.expiresAt)}</p>
                <p className="col-span-2">Cliente: {quote.customerName || '—'}</p>
                {quote.customerCpf && <p className="col-span-2">CPF/CNPJ: {quote.customerCpf}</p>}
                {quote.customerPhone && <p>Telefone: {quote.customerPhone}</p>}
                {quote.customerEmail && <p>E-mail: {quote.customerEmail}</p>}
                {quote.sellerName && <p className="col-span-2">Atendente: {quote.sellerName}</p>}
            </section>

            <table className="mb-5 w-full border-collapse">
                <thead>
                    <tr className="border-b-2 border-black">
                        <th className="p-2 text-left">Item</th>
                        <th className="p-2 text-center">Qtd.</th>
                        <th className="p-2 text-right">Vlr. unitário</th>
                        <th className="p-2 text-right">Subtotal</th>
                    </tr>
                </thead>
                <tbody>
                    {items.map((item, index) => {
                        const quantity = Number(item.quantity);
                        const unitPrice = Number(item.unitPrice);
                        const lineTotal = Number.isFinite(quantity) && Number.isFinite(unitPrice)
                            ? quantity * unitPrice
                            : null;

                        return (
                            <tr key={`${item.type}-${item.id ?? item.name}-${index}`} className="border-b border-dashed border-gray-400">
                                <td className="p-2">
                                    <span>{item.name || 'Item sem nome'}</span>
                                    {Number(item.warrantyDays) > 0 && (
                                        <span className="block text-[10px] text-gray-600">
                                            Garantia: {Number(item.warrantyDays)} dias
                                        </span>
                                    )}
                                </td>
                                <td className="p-2 text-center">{Number.isFinite(quantity) ? quantity : '—'}</td>
                                <td className="p-2 text-right">{formatMoney(item.unitPrice)}</td>
                                <td className="p-2 text-right">{lineTotal === null ? 'Valor indisponível' : formatMoney(lineTotal)}</td>
                            </tr>
                        );
                    })}
                    {items.length === 0 && (
                        <tr>
                            <td colSpan="4" className="p-4 text-center">Nenhum item informado.</td>
                        </tr>
                    )}
                </tbody>
            </table>

            <div className="ml-auto w-full max-w-xs border-t-2 border-black pt-3">
                <div className="flex justify-between font-bold text-base">
                    <span>Total:</span>
                    <span>{formatMoney(quote.total)}</span>
                </div>
            </div>

            <footer className="mt-10 border-t border-gray-400 pt-4 text-center">
                <p className="font-semibold">Este orçamento é válido até {formatDate(quote.expiresAt)}.</p>
                <p className="mt-1">Os valores e a disponibilidade dos produtos poderão ser confirmados na conversão em venda.</p>
                <p className="mt-4">Obrigado pela sua preferência!</p>
            </footer>
        </div>
    );
};

export default ReciboOrcamento;
