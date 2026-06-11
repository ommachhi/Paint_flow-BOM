import React from 'react';

interface ProductImageProps {
  imageUrl?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'full';
}

export default function ProductImage({ imageUrl, name, size = 'md' }: ProductImageProps) {
  const getBackendBase = () => {
    const savedBackend = localStorage.getItem('PF_BACKEND_URL');
    if (savedBackend) {
      return savedBackend.replace('/api', '');
    }
    const viteBase = import.meta.env.VITE_API_BASE_URL as string;
    if (viteBase) {
      return viteBase.replace('/api', '');
    }
    return window.location.origin;
  };

  const BASE = getBackendBase();
  
  // Safe URL joining
  let baseClean = BASE;
  if (!baseClean.endsWith('/')) {
    baseClean += '/';
  }
  let imageClean = imageUrl || '';
  if (imageClean.startsWith('/')) {
    imageClean = imageClean.substring(1);
  }

  const src = imageUrl ? (imageUrl.startsWith('http') ? imageUrl : `${baseClean}${imageClean}`) : null;

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs rounded-lg',
    md: 'w-12 h-12 text-sm rounded-xl',
    lg: 'w-20 h-20 text-xl rounded-2xl',
    full: 'w-full h-full text-2xl rounded-none'
  };

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    (e.target as HTMLElement).style.display = 'none';
    const sibling = (e.target as HTMLElement).nextElementSibling;
    if (sibling) {
      sibling.classList.remove('hidden');
    }
  };

  return (
    <div className={`relative flex items-center justify-center overflow-hidden flex-shrink-0 ${sizeClasses[size]}`}>
      {src && (
        <img
          src={src}
          alt={name}
          className={`w-full h-full ${size === 'full' ? 'object-contain' : 'object-cover'}`}
          onError={handleImageError}
        />
      )}
      <div
        className={`paint-can-placeholder w-full h-full flex items-center justify-center font-bold bg-purple-100 text-purple-600 ${
          src ? 'hidden absolute inset-0' : ''
        }`}
      >
        {name ? name[0].toUpperCase() : 'P'}
      </div>
    </div>
  );
}
