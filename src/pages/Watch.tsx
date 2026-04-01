import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';
import { Content, Episode } from '../types';
import VideoPlayer from '../components/VideoPlayer';
import { useAuth } from '../contexts/AuthContext';
import { Loader2, ArrowLeft, ChevronRight, Star, Play } from 'lucide-react';
import { normalizeContent, normalizeEpisode } from '../utils/normalization';

const Watch: React.FC = () => {
  const { id, episodeId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [content, setContent] = useState<Content | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    fetchData();
  }, [id, episodeId]);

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
      const foundContent = results.find((c: Content) => c.id?.toString() === id);
      setContent(foundContent);
      if (foundContent) addToRecentlyWatched(foundContent);

      if (foundContent?.type === 'series') {
        const episodesRes = await api.get('/episodes');
        const episodeResults = (episodesRes.data.results || []).map(normalizeEpisode);
        const seriesEpisodes = episodeResults.filter((e: Episode) => {
          const seriesIdStr = id?.toString();
          const epSeriesIdStr = e.series_id?.toString();
          const seriesName = foundContent.nome?.toLowerCase()?.trim();
          const epSeriesName = typeof e.series_id === 'string' ? e.series_id.toLowerCase().trim() : '';

          return (
            epSeriesIdStr === seriesIdStr || 
            (seriesName && epSeriesName === seriesName) ||
            (typeof e.series_id === 'object' && (e.series_id as any).id?.toString() === seriesIdStr) ||
            (typeof e.series_id === 'object' && (e.series_id as any).value?.toLowerCase()?.trim() === seriesName)
          );
        });
        setEpisodes(seriesEpisodes);

        if (episodeId) {
          const foundEpisode = seriesEpisodes.find((e: Episode) => e.id?.toString() === episodeId);
          setEpisode(foundEpisode || null);
          if (foundEpisode) setSelectedSeason(Number(foundEpisode.season));
        } else if (seriesEpisodes.length > 0) {
          // If no episodeId, default to first episode of first season
          const firstSeason = Math.min(...seriesEpisodes.map(e => Number(e.season)));
          setSelectedSeason(firstSeason);
        }
      } else if (episodeId) {
        // Fallback for direct episode access if not series type (shouldn't happen with current logic)
        const episodesRes = await api.get('/episodes');
        const episodeResults = (episodesRes.data.results || []).map(normalizeEpisode);
        const foundEpisode = episodeResults.find((e: Episode) => e.id?.toString() === episodeId);
        setEpisode(foundEpisode || null);
      }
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

  let videoUrl = episode ? episode.video_url : content?.video_url;
  let videoTitle = episode ? `${content?.nome} - ${episode.episode_name}` : content?.nome;

  const seasons = [...new Set(episodes.map(e => Number(e.season)))].sort((a, b) => a - b);
  const currentEpisodes = episodes.filter(e => Number(e.season) === selectedSeason).sort((a, b) => a.id - b.id);

  const getNextEpisode = () => {
    if (!episode || episodes.length === 0) return null;
    
    const currentSeasonEps = episodes.filter(e => Number(e.season) === Number(episode.season)).sort((a, b) => a.id - b.id);
    const currentIndex = currentSeasonEps.findIndex(e => e.id === episode.id);
    
    if (currentIndex < currentSeasonEps.length - 1) {
      return currentSeasonEps[currentIndex + 1];
    }
    
    // Check next season
    const nextSeason = seasons.find(s => s > Number(episode.season));
    if (nextSeason) {
      const nextSeasonEps = episodes.filter(e => Number(e.season) === nextSeason).sort((a, b) => a.id - b.id);
      return nextSeasonEps[0];
    }
    
    return null;
  };

  const nextEpisode = getNextEpisode();

  return (
    <div className="min-h-screen bg-bg-dark pt-20 pb-20 px-4 md:px-8">
      {/* Debug Info Toggle */}
      <button 
        onClick={() => setShowDebug(!showDebug)}
        className="fixed bottom-4 right-4 z-[100] p-2 bg-black/50 text-white rounded-full hover:bg-primary transition-colors"
        title="Debug Data"
      >
        <Star size={20} />
      </button>

      {showDebug && (
        <div className="fixed bottom-16 right-4 z-[100] bg-bg-card p-4 rounded-xl border border-white/10 shadow-2xl max-w-xs text-xs font-mono overflow-auto max-h-[60vh]">
          <div className="flex items-center justify-between mb-2 border-b border-white/10 pb-1">
            <h4 className="font-bold">Debug Info</h4>
            <button 
              onClick={() => fetchData()}
              className="px-2 py-0.5 bg-primary rounded text-[10px] font-bold hover:bg-primary/80 transition-colors"
            >
              Sincronizar
            </button>
          </div>
          <p>Série ID: {id}</p>
          <p>Episódio ID: {episodeId}</p>
          <p>Total Episódios Série: {episodes.length}</p>
          {episode && (
            <div className="mt-4 space-y-4">
              <div>
                <p className="font-bold text-primary mb-1">Episódio Normalizado:</p>
                <pre className="bg-black/50 p-2 rounded whitespace-pre-wrap break-all text-[10px]">
                  {JSON.stringify(episode, null, 2)}
                </pre>
              </div>
              <div>
                <p className="font-bold text-green-500 mb-1">Raw Baserow Data:</p>
                <pre className="bg-black/50 p-2 rounded whitespace-pre-wrap break-all text-[10px]">
                  {JSON.stringify((episode as any)._raw, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
      >
        <ArrowLeft size={20} /> Voltar
      </button>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="space-y-4">
            {videoUrl ? (
              <VideoPlayer url={videoUrl} title={videoTitle} />
            ) : (
              <div className="aspect-video bg-bg-card rounded-xl flex items-center justify-center">
                <p className="text-gray-500 italic">Vídeo não disponível no momento.</p>
              </div>
            )}

            {nextEpisode && (
              <div className="flex justify-end">
                <button
                  onClick={() => navigate(`/watch/${id}/episode/${nextEpisode.id}`)}
                  className="bg-primary/20 hover:bg-primary/30 text-primary px-6 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-2 border border-primary/30"
                >
                  Próximo Episódio <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h1 className="text-2xl md:text-4xl font-bold">{videoTitle}</h1>
            <div className="flex items-center gap-4 text-sm text-gray-400">
              <span className="px-2 py-1 bg-white/10 rounded uppercase font-bold">{content?.category}</span>
              <span>{content?.type === 'movie' ? 'Filme' : 'Série'}</span>
              {episode && <span className="text-primary font-bold">Temporada {episode.season}</span>}
            </div>
            <p className="text-gray-300 leading-relaxed max-w-4xl">
              {content?.description}
            </p>
          </div>
        </div>

        {/* Interactive Menu for Series */}
        {content?.type === 'series' && (
          <div className="bg-bg-card rounded-2xl border border-white/5 overflow-hidden flex flex-col h-fit sticky top-24 shadow-2xl">
            <div className="p-6 border-b border-white/5 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">Episódios</h2>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest bg-white/5 px-2 py-1 rounded">
                  {episodes.length} Total
                </span>
              </div>
              
              <div className="space-y-3">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Selecionar Temporada</p>
                <div className="grid grid-cols-3 gap-2">
                  {seasons.map(season => (
                    <button
                      key={season}
                      onClick={() => setSelectedSeason(season)}
                      className={`py-2 rounded-lg text-xs font-bold transition-all border ${selectedSeason === season ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20' : 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/10'}`}
                    >
                      {season}ª Temp.
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[40vh] lg:max-h-[50vh] p-4 space-y-2 custom-scrollbar bg-black/20">
              {currentEpisodes.length > 0 ? (
                currentEpisodes.map((ep, idx) => (
                  <button
                    key={ep.id}
                    onClick={() => navigate(`/watch/${id}/episode/${ep.id}`)}
                    className={`w-full flex items-center gap-4 p-3 rounded-xl transition-all group border ${episode?.id === ep.id ? 'bg-primary/10 border-primary/30 shadow-inner' : 'hover:bg-white/5 border-transparent'}`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-colors ${episode?.id === ep.id ? 'bg-primary text-white' : 'bg-white/5 text-gray-500 group-hover:text-primary'}`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <h4 className={`text-sm font-bold truncate ${episode?.id === ep.id ? 'text-primary' : 'text-gray-200 group-hover:text-white'}`}>
                        {ep.episode_name}
                      </h4>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] text-gray-500 uppercase tracking-wider">Temporada {ep.season}</span>
                        <span className="w-1 h-1 rounded-full bg-gray-700" />
                        <span className="text-[9px] text-gray-400 font-medium">Full HD</span>
                      </div>
                    </div>
                    {episode?.id === ep.id ? (
                      <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_8px_rgba(229,9,20,0.8)]" />
                    ) : (
                      <Play size={12} className="text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </button>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 space-y-3 opacity-50">
                  <Star size={32} className="text-gray-600" />
                  <p className="text-center text-gray-500 italic text-sm">Nenhum episódio encontrado.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Watch;
