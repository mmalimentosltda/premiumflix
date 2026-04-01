import React from 'react';
import { Play } from 'lucide-react';
import { Content } from '../types';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';

interface MovieCardProps {
  content: Content;
  onClick?: (content: Content) => void;
  variant?: 'row' | 'grid';
}

const MovieCard: React.FC<MovieCardProps> = ({ content, onClick, variant = 'row' }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    if (onClick) {
      onClick(content);
    } else {
      navigate(content.type === 'movie' ? `/watch/${content.id}` : `/series/${content.id}`);
    }
  };

  return (
    <div className={`flex flex-col gap-2 ${variant === 'row' ? 'flex-shrink-0 w-64 md:w-80' : 'w-full'}`}>
      <motion.div 
        whileHover={{ scale: 1.05 }}
        onClick={handleClick}
        className="relative aspect-video rounded-md overflow-hidden cursor-pointer group shadow-lg"
      >
        <img 
          src={content.thumbnail_url || 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?auto=format&fit=crop&q=80&w=800'} 
          alt={content.nome}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/60 transition-colors flex flex-col justify-end p-4 opacity-0 group-hover:opacity-100">
          <div className="flex items-center justify-center mb-4">
            <div className="w-10 h-10 rounded-full border-2 border-white flex items-center justify-center">
              <Play fill="white" size={20} />
            </div>
          </div>
          <h3 className="text-sm font-bold truncate">{content.nome}</h3>
          <span className="text-[10px] text-gray-400 uppercase">{content.category}</span>
        </div>
      </motion.div>
      <div className="px-1">
        <h3 className="text-sm font-bold truncate text-white group-hover:text-primary transition-colors">{content.nome}</h3>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-gray-500 uppercase font-bold">{content.category}</span>
          <span className="text-[10px] px-1 bg-white/10 text-gray-400 rounded">{content.type === 'movie' ? 'Filme' : 'Série'}</span>
        </div>
      </div>
    </div>
  );
};

export default MovieCard;
