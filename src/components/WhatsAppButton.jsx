import React from 'react';
import { Zap } from 'lucide-react';

const WhatsAppButton = ({ phoneNumber, message }) => {
  const url = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="safe-area-fixed-action fixed z-50 flex items-center justify-center rounded-full bg-green-500 p-4 text-white shadow-lg transition-transform hover:scale-110 hover:bg-green-600 sm:p-5"
      aria-label="Fale conosco no WhatsApp"
      title="Fale conosco no WhatsApp"
    >
      <Zap className="h-6 w-6 sm:h-[30px] sm:w-[30px]" />
    </a>
  );
};

export default WhatsAppButton;