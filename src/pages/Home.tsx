import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Content, Episode } from '../types';
import Banner from '../components/Banner';
import MovieCard from '../components/MovieCard';
import VideoPlayer from '../components/VideoPlayer';
import { Loader2, X, Info, Play, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { normalizeContent, normalizeEpisode } from '../utils/normalization';

const EPISODES_PER_PAGE = 12;
const ITEMS_PER_PAGE = 18;

const Home: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [content, setContent] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [selectedContent, setSelectedContent] = useState<Content | null>(null);
  const [modalEpisodes, setModalEpisodes] = useState<Episode[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [recentlyWatched, setRecentlyWatched] = useState<Content[]>([]);

  const observer = useRef<IntersectionObserver | null>(null);
  const lastElementRef = useCallback((node: HTMLDivElement | null) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        setVisibleCount(prev => prev + ITEMS_PER_PAGE);
      }
    });
    
    if (node) observer.current.observe(node);
  }, [loading]);

  useEffect(() => {
    fetchData();
    // Load recently watched from localStorage
    const saved = localStorage.getItem('recentlyWatched');
    if (saved) {
      try {
        setRecentlyWatched(JSON.parse(saved));
      } catch (e) {
        console.error('Error parsing recently watched:', e);
      }
    }
  }, []);

  const addToRecentlyWatched = (item: Content) => {
    setRecentlyWatched(prev => {
      const filtered = prev.filter(i => i.id !== item.id);
      const updated = [item, ...filtered].slice(0, 15);
      localStorage.setItem('recentlyWatched', JSON.stringify(updated));
      return updated;
    });
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    setSelectedGenre(null);
    setSearchQuery('');
    setVisibleCount(ITEMS_PER_PAGE);
  }, [location.pathname]);

  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
  }, [selectedGenre, searchQuery]);

  const fetchData = async () => {
    try {
      setError(null);
      const contentRes = await api.get('/content');
      
      console.log('Raw Content Data:', contentRes.data);
      
      const normalizedContent = (contentRes.data.results || []).map(normalizeContent);

      setContent(normalizedContent);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || err.message || 'Erro ao conectar com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  const openQuickView = async (item: Content) => {
    setSelectedContent(item);
    addToRecentlyWatched(item);
    if (item.type === 'series') {
      setModalLoading(true);
      try {
        const res = await api.get('/episodes');
        const episodeResults = (res.data.results || []).map(normalizeEpisode);
        const filtered = episodeResults.filter((e: Episode) => {
          const seriesIdStr = item.id?.toString();
          const epSeriesIdStr = e.series_id?.toString();
          const seriesName = item.nome?.toLowerCase()?.trim();
          const epSeriesName = typeof e.series_id === 'string' ? e.series_id.toLowerCase().trim() : '';

          return (
            epSeriesIdStr === seriesIdStr || 
            (seriesName && epSeriesName === seriesName) ||
            (typeof e.series_id === 'object' && (e.series_id as any).id?.toString() === seriesIdStr) ||
            (typeof e.series_id === 'object' && (e.series_id as any).value?.toLowerCase()?.trim() === seriesName)
          );
        });
        setModalEpisodes(filtered);
      } catch (err) {
        console.error('Error fetching modal episodes:', err);
      } finally {
        setModalLoading(false);
      }
    } else {
      setModalEpisodes([]);
    }
  };

  const closeQuickView = () => {
    setSelectedContent(null);
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  const isMoviesPage = location.pathname.startsWith('/movies');
  const isSeriesPage = location.pathname.startsWith('/series');
  const isMyListPage = location.pathname.startsWith('/mylist');

  const filteredContent = isMoviesPage 
    ? content.filter(c => c.type === 'movie')
    : isSeriesPage 
    ? content.filter(c => c.type === 'series')
    : isMyListPage
    ? content.filter(c => {
        // Simple mock for my list since we don't have a backend for it yet
        return false; 
      })
    : content;

  const finalContent = filteredContent.filter(c => {
    const matchesGenre = selectedGenre ? c.category === selectedGenre : true;
    const matchesSearch = searchQuery 
      ? c.nome?.toLowerCase().includes(searchQuery.toLowerCase()) || 
        c.description?.toLowerCase().includes(searchQuery.toLowerCase())
      : true;
    return matchesGenre && matchesSearch;
  });

  const featured = filteredContent[0];

  // Group content by category for Netflix-style rows (only for Home page)
  const shouldShowRows = location.pathname === '/' && !searchQuery && !selectedGenre;
  const contentByCategory = shouldShowRows ? finalContent.reduce((acc, item) => {
    // For series, we always group under "Séries" as requested
    const categoryName = item.type === 'series' ? 'Séries' : (item.category || 'Geral');
    if (!acc[categoryName]) acc[categoryName] = [];
    acc[categoryName].push(item);
    return acc;
  }, {} as Record<string, Content[]>) : {};

  return (
    <div className="pb-20">
      {/* Debug Info Toggle */}
      <button 
        onClick={() => setShowDebug(!showDebug)}
        className="fixed bottom-4 right-4 z-[100] p-2 bg-black/50 text-white rounded-full hover:bg-primary transition-colors"
        title="Debug Data"
      >
        <Info size={20} />
      </button>

      {showDebug && (
        <div className="fixed bottom-16 right-4 z-[100] bg-bg-card p-4 rounded-xl border border-white/10 shadow-2xl max-w-xs text-xs font-mono overflow-auto max-h-[60vh]">
          <h4 className="font-bold mb-2 border-b border-white/10 pb-1">Debug Info</h4>
          <p>Total Conteúdo: {content.length}</p>
          {content.length > 0 && (
            <div className="mt-4">
              <p className="font-bold text-primary mb-1">Amostra do 1º Item:</p>
              <pre className="bg-black/50 p-2 rounded whitespace-pre-wrap break-all">
                {JSON.stringify(content[0], null, 2)}
              </pre>
            </div>
          )}
          <p className="mt-2 text-gray-400 italic">Ver console do navegador para dados brutos do Baserow.</p>
        </div>
      )}

      {(location.pathname === '/' && !searchQuery) && featured && <Banner content={featured} onPlay={() => openQuickView(featured)} />}

      <div className={`px-4 md:px-8 relative z-10 space-y-12 ${location.pathname === '/' && !searchQuery ? '-mt-20' : 'pt-24'}`}>
        {/* Header for dedicated pages */}
        {(isMoviesPage || isSeriesPage || isMyListPage) && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <h1 className="text-3xl md:text-4xl font-black italic tracking-tighter uppercase">
              {isMoviesPage ? 'Filmes' : isSeriesPage ? 'Séries' : 'Minha Lista'}
            </h1>
            
            <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
              {/* Search within page */}
              <div className="relative flex-1 sm:w-64">
                <input 
                  type="text" 
                  placeholder={`Buscar em ${isMoviesPage ? 'filmes' : 'séries'}...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg py-2 px-4 pl-10 text-sm focus:outline-none focus:border-primary transition-all"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 p-4 rounded-xl text-red-500 text-sm flex items-center gap-3">
            <Info size={20} />
            <div>
              <p className="font-bold">Erro ao carregar dados:</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        {/* Main Navigation Filters */}
        <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
          <button 
            onClick={() => {
              setSelectedGenre(null);
              navigate('/');
            }}
            className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all whitespace-nowrap ${location.pathname === '/' && !selectedGenre ? 'bg-primary text-white' : 'bg-white/10 text-gray-400 hover:bg-white/20'}`}
          >
            Todos
          </button>
          <button 
            onClick={() => navigate('/movies')}
            className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all whitespace-nowrap ${isMoviesPage ? 'bg-primary text-white' : 'bg-white/10 text-gray-400 hover:bg-white/20'}`}
          >
            Filmes
          </button>
          <button 
            onClick={() => navigate('/series')}
            className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all whitespace-nowrap ${isSeriesPage ? 'bg-primary text-white' : 'bg-white/10 text-gray-400 hover:bg-white/20'}`}
          >
            Séries
          </button>
        </div>

        {/* Dynamic Category Rows (Home Page) */}
        {shouldShowRows ? (
          <div className="space-y-12">
            {/* Recently Watched Section */}
            {recentlyWatched.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl md:text-2xl font-bold border-l-4 border-primary pl-4 uppercase tracking-tighter italic">Continuar Assistindo</h2>
                  <button 
                    onClick={() => {
                      setRecentlyWatched([]);
                      localStorage.removeItem('recentlyWatched');
                    }}
                    className="text-[10px] font-bold text-gray-500 hover:text-primary uppercase tracking-widest"
                  >
                    Limpar Histórico
                  </button>
                </div>
                <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
                  {recentlyWatched.map(item => (
                    <MovieCard key={`recent-${item.id}`} content={item} onClick={openQuickView} />
                  ))}
                </div>
              </section>
            )}

            {Object.keys(contentByCategory).length > 0 ? (
              Object.keys(contentByCategory).map(category => (
              <section key={category} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl md:text-2xl font-bold border-l-4 border-primary pl-4 uppercase tracking-tighter italic">{category}</h2>
                  <button 
                    onClick={() => {
                      if (category === 'Séries') navigate('/series');
                      else if (category === 'Filmes') navigate('/movies');
                      else setSelectedGenre(category);
                    }}
                    className="text-xs font-bold text-primary hover:underline uppercase tracking-widest"
                  >
                    Ver Tudo
                  </button>
                </div>
                <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
                  {contentByCategory[category].slice(0, 15).map(item => (
                    <MovieCard key={item.id} content={item} onClick={openQuickView} />
                  ))}
                </div>
              </section>
            ))
            ) : !loading && content.length > 0 && (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <p className="text-xl text-gray-500 italic">Nenhum conteúdo encontrado nesta categoria.</p>
              </div>
            )}
          </div>
        ) : (
          /* Grid View (Movies, Series, or Search results) */
          <section className="space-y-8">
            {(searchQuery || selectedGenre) && (
              <p className="text-gray-400 text-sm">
                Exibindo: <span className="text-white font-bold">"{searchQuery || selectedGenre}"</span> ({finalContent.length} encontrados)
              </p>
            )}
            
            {finalContent.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
                {finalContent.slice(0, visibleCount).map((item, idx) => (
                  <div key={item.id} ref={idx === Math.min(finalContent.length, visibleCount) - 1 ? lastElementRef : null}>
                    <MovieCard content={item} onClick={openQuickView} variant="grid" />
                  </div>
                ))}
              </div>
            ) : !loading && (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <p className="text-xl text-gray-500 italic">Nenhum conteúdo encontrado.</p>
                <button 
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedGenre(null);
                  }}
                  className="text-primary font-bold hover:underline"
                >
                  Limpar filtros
                </button>
              </div>
            )}

            {/* Infinite Scroll Indicator */}
            {visibleCount < finalContent.length && (
              <div className="flex justify-center py-10">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
              </div>
            )}
          </section>
        )}

        {content.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <p className="text-xl text-gray-500 italic">Nenhum conteúdo encontrado no Baserow.</p>
            <p className="text-gray-600 text-sm">Verifique se a tabela 5297 possui registros e se o token está correto.</p>
          </div>
        )}

        {/* Fallback if no categories are found or selected */}
        {Object.keys(contentByCategory).length === 0 && finalContent.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold border-l-4 border-primary pl-4">Recomendados</h2>
            <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
              {finalContent.map(item => (
                <div key={item.id} onClick={() => openQuickView(item)}>
                  <MovieCard content={item} />
                </div>
              ))}
            </div>
          </section>
        )}

        {location.pathname === '/' && !selectedGenre && (
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold border-l-4 border-primary pl-4">Adicionados Recentemente</h2>
            <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
              {content.slice().reverse().slice(0, 10).map(c => (
                <div key={c.id} onClick={() => openQuickView(c)}>
                  <MovieCard content={c} />
                </div>
              ))}
            </div>
          </section>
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
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-5xl bg-bg-card rounded-2xl overflow-hidden shadow-2xl border border-white/10"
            >
              <button 
                onClick={closeQuickView}
                className="absolute top-4 right-4 z-50 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
              >
                <X size={24} />
              </button>

              <div className="grid grid-cols-1 lg:grid-cols-3">
                <div className="lg:col-span-2 aspect-video">
                  {selectedContent.video_url ? (
                    <VideoPlayer url={selectedContent.video_url} title={selectedContent.nome} />
                  ) : (
                    <div className="w-full h-full bg-bg-dark flex items-center justify-center">
                      <p className="text-gray-500 italic">Vídeo não disponível.</p>
                    </div>
                  )}
                </div>
                <div className="p-6 md:p-8 space-y-6 overflow-y-auto max-h-[50vh] lg:max-h-full">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-primary text-[10px] font-bold uppercase rounded">
                        {selectedContent.type === 'movie' ? 'Filme' : 'Série'}
                      </span>
                      <span className="text-xs text-gray-400 uppercase font-bold">{selectedContent.category}</span>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-black">{selectedContent.nome}</h2>
                  </div>
                  
                  <p className="text-gray-300 text-sm leading-relaxed">
                    {selectedContent.description}
                  </p>

                  <div className="flex flex-col gap-3">
                    <button 
                      onClick={() => {
                        closeQuickView();
                        navigate(selectedContent.type === 'movie' ? `/watch/${selectedContent.id}` : `/series/${selectedContent.id}`);
                      }}
                      className="w-full py-3 bg-white text-black font-bold rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
                    >
                      <Info size={18} /> Ver Detalhes Completos
                    </button>
                  </div>

                  {selectedContent.type === 'series' && (
                    <div className="pt-4 border-t border-white/5 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400">Episódios Disponíveis</h3>
                        <button 
                          onClick={() => setShowDebug(!showDebug)}
                          className="text-[10px] text-gray-500 hover:text-primary transition-colors flex items-center gap-1"
                        >
                          <Info size={10} /> Debug
                        </button>
                      </div>

                      {showDebug && (
                        <div className="bg-black/40 p-3 rounded-lg border border-white/5 text-[10px] font-mono space-y-3 overflow-auto max-h-48">
                          <div className="flex items-center justify-between border-b border-white/10 pb-1">
                            <span className="font-bold text-primary">Debug Mode</span>
                            <button 
                              onClick={() => openQuickView(selectedContent)}
                              className="bg-primary/20 text-primary px-1.5 py-0.5 rounded hover:bg-primary/30"
                            >
                              Sincronizar
                            </button>
                          </div>
                          <p>Série ID: {selectedContent.id}</p>
                          <p>Série Nome: {selectedContent.nome}</p>
                          <p>Total Encontrado: {modalEpisodes.length}</p>
                          {modalEpisodes.length > 0 && (
                            <div className="space-y-2">
                              <div>
                                <p className="text-primary font-bold">Amostra Normalizada:</p>
                                <pre className="bg-black/50 p-1 rounded whitespace-pre-wrap break-all">
                                  {JSON.stringify(modalEpisodes[0], null, 2)}
                                </pre>
                              </div>
                              <div>
                                <p className="text-green-500 font-bold">Raw Baserow Data:</p>
                                <pre className="bg-black/50 p-1 rounded whitespace-pre-wrap break-all">
                                  {JSON.stringify((modalEpisodes[0] as any)._raw, null, 2)}
                                </pre>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {modalLoading ? (
                        <div className="flex justify-center py-4">
                          <Loader2 className="animate-spin text-primary" size={24} />
                        </div>
                      ) : modalEpisodes.length > 0 ? (
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                          {modalEpisodes.slice(0, 5).map((ep, idx) => (
                            <button 
                              key={ep.id}
                              onClick={() => {
                                closeQuickView();
                                navigate(`/watch/${selectedContent.id}/episode/${ep.id}`);
                              }}
                              className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors text-left group"
                            >
                              <div className="w-6 h-6 rounded bg-black/40 flex items-center justify-center text-[10px] font-bold text-gray-500 group-hover:text-primary">
                                {idx + 1}
                              </div>
                              <span className="text-xs font-medium truncate flex-1">{ep.episode_name}</span>
                              <Play size={12} className="text-gray-600 group-hover:text-primary" />
                            </button>
                          ))}
                          {modalEpisodes.length > 5 && (
                            <button 
                              onClick={() => {
                                closeQuickView();
                                navigate(`/series/${selectedContent.id}`);
                              }}
                              className="text-[10px] text-primary font-bold hover:underline w-full text-center py-2"
                            >
                              Ver todos os {modalEpisodes.length} episódios
                            </button>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-600 italic">Nenhum episódio encontrado para esta série.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Home;
