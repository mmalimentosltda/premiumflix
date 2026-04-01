import React from 'react';
import { Play, Info } from 'lucide-react';
import { Content } from '../types';
import { useNavigate } from 'react-router-dom';

interface BannerProps {
  content: Content;
  onPlay?: () => void;
}

const Banner: React.FC<BannerProps> = ({ content, onPlay }) => {
  const navigate = useNavigate();

  const handlePlay = () => {
    if (onPlay) {
      onPlay();
    } else {
      navigate(content.type === 'movie' ? `/watch/${content.id}` : `/series/${content.id}`);
    }
  };

  return (
    <div className="relative w-full h-[70vh] md:h-[85vh] overflow-hidden">
      <div className="absolute inset-0">
        <img 
          src={content.thumbnail_url || 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?auto=format&fit=crop&q=80&w=1920'} 
          alt={content.nome}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-bg-dark via-bg-dark/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg-dark via-transparent to-transparent" />
      </div>

      <div className="absolute bottom-0 left-0 p-8 md:p-16 max-w-2xl space-y-6">
        <div className="space-y-2">
          <span className="px-2 py-1 bg-primary text-xs font-bold uppercase rounded">
            {content.type === 'movie' ? 'Filme' : 'Série'}
          </span>
          <h1 className="text-4xl md:text-6xl font-black">{content.nome}</h1>
          <p className="text-gray-300 text-sm md:text-lg line-clamp-3">
            {content.description}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={handlePlay}
            className="flex items-center gap-2 px-8 py-3 bg-white text-black font-bold rounded hover:bg-gray-200 transition-colors"
          >
            <Play fill="black" /> Assistir
          </button>
          <button 
            onClick={() => navigate(content.type === 'movie' ? `/watch/${content.id}` : `/series/${content.id}`)}
            className="flex items-center gap-2 px-8 py-3 bg-gray-500/50 text-white font-bold rounded hover:bg-gray-500/70 transition-colors backdrop-blur-md"
          >
            <Info /> Mais Informações
          </button>
        </div>
      </div>
    </div>
  );
};

export default Banner;
