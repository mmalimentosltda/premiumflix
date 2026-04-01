import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { Content, Episode } from '../types';
import { Loader2, Play, ChevronRight, Star, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { normalizeContent, normalizeEpisode } from '../utils/normalization';

const EPISODES_PER_PAGE = 12;

const SeriesDetails: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [series, setSeries] = useState<Content | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [showDebug, setShowDebug] = useState(false);
  const [visibleCount, setVisibleCount] = useState(EPISODES_PER_PAGE);
  
  const observer = useRef<IntersectionObserver | null>(null);
  const lastElementRef = useCallback((node: HTMLDivElement | null) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        setVisibleCount(prev => prev + EPISODES_PER_PAGE);
      }
    });
    
    if (node) observer.current.observe(node);
  }, [loading]);

  useEffect(() => {
    fetchData();
  }, [id]);

  useEffect(() => {
    setVisibleCount(EPISODES_PER_PAGE);
  }, [selectedSeason]);

  const addToRecentlyWatched = (item: Content) => {
    const saved = localStorage.getItem('recentlyWatched');
    let prev: Content[] = [];
    if (saved) {
      try {
        prev = JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing recently watched:', e);
      }
    }
    const filtered = prev.filter(i => i.id !== item.id);
    const updated = [item, ...filtered].slice(0, 15);
    localStorage.setItem('recentlyWatched', JSON.stringify(updated));
  };

  const fetchData = async () => {
    try {
      const contentRes = await api.get('/content');
      const results = (contentRes.data.results || []).map(normalizeContent);
      const foundSeries = results.find((c: Content) => c.id?.toString() === id);
      setSeries(foundSeries);

      const episodesRes = await api.get('/episodes');
      const episodeResults = (episodesRes.data.results || []).map(normalizeEpisode);
      
      console.log('Series ID:', id);
      console.log('Series Name:', foundSeries?.nome);
      console.log('All Episodes:', episodeResults);

      // Filter episodes by series ID or title match as per prompt
      const filteredEpisodes = episodeResults.filter((e: Episode) => {
        const seriesIdStr = id?.toString();
        const epSeriesIdStr = e.series_id?.toString();
        const seriesName = foundSeries?.nome?.toLowerCase()?.trim();
        const epSeriesName = typeof e.series_id === 'string' ? e.series_id.toLowerCase().trim() : '';

        return (
          epSeriesIdStr === seriesIdStr || 
          (seriesName && epSeriesName === seriesName) ||
          (typeof e.series_id === 'object' && (e.series_id as any).id?.toString() === seriesIdStr) ||
          (typeof e.series_id === 'object' && (e.series_id as any).value?.toLowerCase()?.trim() === seriesName)
        );
      });
      
      console.log('Filtered Episodes:', filteredEpisodes);
      setEpisodes(filteredEpisodes);
      
      const seasons = [...new Set(filteredEpisodes.map((e: Episode) => e.season))];
      if (seasons.length > 0) setSelectedSeason(Math.min(...seasons.map(s => Number(s))));
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-bg-dark">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  if (!series) return <div className="p-20 text-center">Série não encontrada.</div>;

  const seasons = [...new Set(episodes.map(e => Number(e.season)))].sort((a: number, b: number) => a - b);
  const allCurrentSeasonEpisodes = episodes.filter(e => Number(e.season) === selectedSeason).sort((a, b) => a.id - b.id);
  const currentEpisodes = allCurrentSeasonEpisodes.slice(0, visibleCount);
  const hasMore = visibleCount < allCurrentSeasonEpisodes.length;

  return (
    <div className="min-h-screen bg-bg-dark pb-20">
      {/* Debug Info Toggle */}
      <button 
        onClick={() => setShowDebug(!showDebug)}
        className="fixed bottom-4 right-4 z-[100] p-2 bg-black/50 text-white rounded-full hover:bg-primary transition-colors"
        title="Debug Episodes"
      >
        <Star size={20} />
      </button>

      {showDebug && (
        <div className="fixed bottom-16 right-4 z-[100] bg-bg-card p-4 rounded-xl border border-white/10 shadow-2xl max-w-xs text-xs font-mono overflow-auto max-h-[60vh]">
          <h4 className="font-bold mb-2 border-b border-white/10 pb-1">Debug Episodes</h4>
          <p>Total Episódios: {episodes.length}</p>
          <p>Série ID: {id}</p>
          <p>Série Nome: {series.nome}</p>
          {episodes.length > 0 ? (
            <div className="mt-4 space-y-4">
              <div>
                <p className="font-bold text-primary mb-1">Amostra Normalizada:</p>
                <pre className="bg-black/50 p-2 rounded whitespace-pre-wrap break-all text-[10px]">
                  {JSON.stringify(episodes[0], null, 2)}
                </pre>
              </div>
              <div>
                <p className="font-bold text-green-500 mb-1">Raw Baserow Data:</p>
                <pre className="bg-black/50 p-2 rounded whitespace-pre-wrap break-all text-[10px]">
                  {JSON.stringify((episodes[0] as any)._raw, null, 2)}
                </pre>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-red-500">Nenhum episódio vinculado a esta série foi encontrado.</p>
          )}
          <p className="mt-2 text-gray-400 italic">Ver console do navegador para dados brutos.</p>
        </div>
      )}

      <div className="relative h-[70vh] overflow-hidden">
        <img 
          src={series.thumbnail_url || 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?auto=format&fit=crop&q=80&w=1920'} 
          alt={series.nome}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bg-dark via-bg-dark/40 to-transparent" />
        
        <div className="absolute bottom-0 left-0 p-8 md:p-16 space-y-6 max-w-4xl">
          <div className="flex items-center gap-4 text-sm font-bold text-primary">
            <span className="flex items-center gap-1"><Star size={16} fill="currentColor" /> 9.8</span>
            <span className="flex items-center gap-1"><Clock size={16} /> 2024</span>
            <span className="px-2 py-0.5 border border-primary rounded uppercase">{series.category}</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter uppercase italic">{series.nome}</h1>
          <p className="text-gray-300 text-sm md:text-lg max-w-2xl leading-relaxed">{series.description}</p>
          
          <div className="flex flex-wrap gap-4 pt-4">
            <button 
              onClick={() => {
                if (series) addToRecentlyWatched(series);
                if (episodes.length > 0) {
                  const firstSeason = Math.min(...episodes.map(e => Number(e.season)));
                  const firstEp = episodes.filter(e => Number(e.season) === firstSeason).sort((a, b) => a.id - b.id)[0];
                  if (firstEp) navigate(`/watch/${series.id}/episode/${firstEp.id}`);
                }
              }}
              className="bg-primary text-white px-10 py-4 rounded-full font-black uppercase tracking-widest flex items-center gap-3 hover:bg-primary-hover transition-all shadow-xl shadow-primary/30 hover:scale-105 active:scale-95"
            >
              <Play fill="white" size={20} /> Assistir Agora
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 md:px-16 mt-12 space-y-12">
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-white/10 pb-8">
            <div className="space-y-1">
              <h2 className="text-3xl font-black uppercase tracking-tighter">Episódios</h2>
              <p className="text-gray-500 text-sm">Navegue pelas temporadas e episódios disponíveis.</p>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="bg-white/5 p-1 rounded-2xl flex gap-1 overflow-x-auto hide-scrollbar">
                {seasons.map(season => (
                  <button
                    key={season}
                    onClick={() => setSelectedSeason(season)}
                    className={`px-6 py-2 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${selectedSeason === season ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                  >
                    {season}ª Temporada
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {currentEpisodes.map((episode, idx) => (
              <motion.div 
                key={episode.id}
                whileHover={{ y: -8 }}
                onClick={() => navigate(`/watch/${series.id}/episode/${episode.id}`)}
                className="bg-bg-card rounded-2xl overflow-hidden cursor-pointer group border border-white/5 hover:border-primary/50 transition-all shadow-lg"
              >
                <div className="relative aspect-video overflow-hidden">
                  <img 
                    src={series.thumbnail_url || 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?auto=format&fit=crop&q=80&w=800'} 
                    alt={episode.episode_name}
                    className="w-full h-full object-cover opacity-70 group-hover:opacity-100 group-hover:scale-110 transition-all duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all transform scale-50 group-hover:scale-100 duration-300">
                    <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center shadow-2xl">
                      <Play fill="white" size={24} />
                    </div>
                  </div>
                  <div className="absolute bottom-3 right-3 bg-black/80 px-2 py-1 rounded text-[10px] font-bold font-mono border border-white/10">
                    45 MIN
                  </div>
                </div>
                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-primary font-black uppercase tracking-widest">Episódio {idx + 1}</span>
                    <ChevronRight size={16} className="text-gray-600 group-hover:text-primary transition-colors" />
                  </div>
                  <h3 className="font-bold text-white group-hover:text-primary transition-colors line-clamp-1">{episode.episode_name}</h3>
                  <p className="text-xs text-gray-500 line-clamp-2">Assista agora ao episódio {idx + 1} da {selectedSeason}ª temporada de {series.nome}.</p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Infinite Scroll Sentinel */}
          {hasMore && (
            <div ref={lastElementRef} className="flex justify-center py-8">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SeriesDetails;
