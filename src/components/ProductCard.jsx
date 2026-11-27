import React from 'react';
import Button from './Button.jsx';

const ProductCard = ({ product, onDetailsClick, onComprarClick }) => (
  <article className="min-w-0 snap-start rounded-2xl bg-gray-100 p-5 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-green-500/20 group flex flex-col dark:bg-gray-900">
    <button
      type="button"
      onClick={() => onDetailsClick(product)}
      aria-label={`Ver detalhes de ${product.name}`}
      className="text-left"
    >
      {product.image ? (
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="mb-4 h-56 w-full rounded-xl bg-gray-200 object-cover transition-transform duration-300 group-hover:scale-[1.02] dark:bg-gray-800"
        />
      ) : (
        <div className="mb-4 flex h-56 w-full items-center justify-center rounded-xl bg-gray-200 text-sm text-gray-500 dark:bg-gray-800 dark:text-gray-400">
          Imagem não cadastrada
        </div>
      )}
      <h3 className="min-h-14 text-lg font-semibold text-gray-900 dark:text-white">{product.name}</h3>
    </button>
    <div className="mt-auto border-t border-gray-200 pt-4 dark:border-gray-800">
      <p className="mb-4 text-xl font-bold text-green-600 dark:text-green-400">
        {product.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          onClick={() => onDetailsClick(product)}
        >
          Detalhes
        </Button>
        <Button size="sm" className="w-full" onClick={() => onComprarClick(product)}>
          Comprar
        </Button>
      </div>
    </div>
  </article>
);

export default ProductCard;