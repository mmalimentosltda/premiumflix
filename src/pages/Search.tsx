import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Content } from '../types';
import MovieCard from '../components/MovieCard';
import VideoPlayer from '../components/VideoPlayer';
import { Search as SearchIcon, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { normalizeContent } from '../utils/normalization';

const Search: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Content[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedContent, setSelectedContent] = useState<Content | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get('q');
    if (q) {
      setQuery(q);
      handleSearch(q);
    }
  }, [location.search]);

  const handleSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    try {
      const response = await api.get('/content');
      const allContent = (response.data.results || []).map(normalizeContent);
      const filtered = allContent.filter((c: Content) => 
        c.nome?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.video_url?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setResults(filtered);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  const openQuickView = (content: Content) => {
    setSelectedContent(content);
  };

  const closeQuickView = () => {
    setSelectedContent(null);
  };

  return (
    <div className="min-h-screen bg-bg-dark pt-24 pb-20 px-4 md:px-8">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="flex flex-col items-center gap-6">
          <h1 className="text-3xl md:text-5xl font-black text-center">O que você quer assistir hoje?</h1>
          <form onSubmit={onSearchSubmit} className="w-full max-w-2xl relative">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input 
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Busque por filmes, séries, gêneros ou links..."
              className="w-full bg-bg-card border border-white/10 rounded-full py-4 pl-12 pr-12 text-lg focus:outline-none focus:border-primary transition-all"
            />
            {query && (
              <button 
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
              >
                <X size={20} />
              </button>
            )}
          </form>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
          </div>
        ) : results.length > 0 ? (
          <div className="space-y-8">
            <h2 className="text-xl font-bold text-gray-400">Resultados para "{query}"</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
              {results.map((item) => (
                <MovieCard key={item.id} content={item} onClick={openQuickView} />
              ))}
            </div>
          </div>
        ) : query && !loading ? (
          <div className="text-center py-20 space-y-4">
            <p className="text-xl text-gray-500 italic">Nenhum resultado encontrado para "{query}".</p>
            <p className="text-gray-600">Tente buscar por termos diferentes ou navegue pelas categorias.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-12">
            <div className="bg-bg-card p-8 rounded-2xl border border-white/5 space-y-4">
              <h3 className="text-xl font-bold text-primary">Lançamentos</h3>
              <p className="text-gray-400 text-sm">Confira os últimos filmes adicionados à plataforma diretamente do Baserow.</p>
            </div>
            <div className="bg-bg-card p-8 rounded-2xl border border-white/5 space-y-4">
              <h3 className="text-xl font-bold text-primary">Séries Premium</h3>
              <p className="text-gray-400 text-sm">Maratone as melhores séries com episódios organizados por temporadas.</p>
            </div>
          </div>
        )}
      </div>

      {/* Quick View Modal */}
      <AnimatePresence>
        {selectedContent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeQuickView}
              className="absolute inset-0 bg-black/90 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-5xl bg-bg-card rounded-2xl overflow-hidden shadow-2xl border border-white/10"
            >
              <button 
                onClick={closeQuickView}
                className="absolute top-4 right-4 z-20 p-2 bg-black/50 hover:bg-primary rounded-full transition-colors"
              >
                <X size={24} />
              </button>

              <div className="grid grid-cols-1 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <VideoPlayer url={selectedContent.video_url} title={selectedContent.nome} />
                </div>
                <div className="p-6 md:p-8 space-y-6 overflow-y-auto max-h-[40vh] lg:max-h-none">
                  <div>
                    <h2 className="text-2xl md:text-3xl font-black mb-2">{selectedContent.nome}</h2>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="px-2 py-1 bg-primary/20 text-primary rounded font-bold uppercase tracking-wider text-[10px]">
                        {selectedContent.category}
                      </span>
                      <span className="text-gray-400">{selectedContent.type === 'movie' ? 'Filme' : 'Série'}</span>
                    </div>
                  </div>
                  
                  <p className="text-gray-400 text-sm leading-relaxed">
                    {selectedContent.description || 'Nenhuma descrição disponível para este conteúdo.'}
                  </p>

                  <div className="pt-4">
                    <button 
                      onClick={() => navigate(selectedContent.type === 'movie' ? `/watch/${selectedContent.id}` : `/series/${selectedContent.id}`)}
                      className="w-full py-3 bg-white text-black font-bold rounded-lg hover:bg-primary hover:text-white transition-all"
                    >
                      Ver Detalhes Completos
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Search;
