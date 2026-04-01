import { Content, Episode } from '../types';

export const normalizeContent = (item: any): Content => {
  return {
    id: item.id,
    nome: item.nome || item.Nome || item.title || item.Title || item.Name || 'Sem Nome',
    description: item.sinopse || item.Sinopse || item.description || item.Descrição || item.Descricao || item.Description || '',
    thumbnail_url: item.thumbnail_url || item.Thumbnail || item.Capa || item.Imagem || item.image || item.Image || item.thumbnail || '',
    video_url: item.video_url || item.URL || item.Link || item.Video || item.video || item.url || '',
    type: (() => {
      let rawType = item.type || item.Tipo || 'movie';
      if (typeof rawType === 'object' && rawType !== null) {
        rawType = rawType.value || rawType.name || 'movie';
      }
      const t = String(rawType).toLowerCase();
      if (t.includes('filme') || t.includes('movie')) return 'movie';
      if (t.includes('serie') || t.includes('série') || t.includes('series')) return 'series';
      return 'movie';
    })() as 'movie' | 'series',
    category: (() => {
      let cat = item.category || item.Categoria || 'Geral';
      if (typeof cat === 'object' && cat !== null) {
        cat = cat.value || cat.name || 'Geral';
      }
      return String(cat);
    })()
  };
};

export const normalizeEpisode = (item: any): Episode => {
  // Try to find the series link/name
  // We check common Baserow column names for linking episodes to series
  let series_id = item.series_id || 
                  item['ID da Série'] || 
                  item.series || 
                  item.Serie || 
                  item['Série'] || 
                  item.Nome || 
                  item.nome || 
                  '';
  
  // Handle Baserow Link fields (which are arrays of objects)
  if (Array.isArray(series_id) && series_id.length > 0) {
    const first = series_id[0];
    // We prefer the ID for exact matching, but keep the value as fallback
    series_id = first.id || first.value || series_id;
  } else if (typeof series_id === 'object' && series_id !== null) {
    // Handle single object if not in array
    series_id = (series_id as any).id || (series_id as any).value || series_id;
  }

  const season = Number(item.season || item.Temporada || item.temporada || 1);
  const episodeNum = item.episode || item['Episódio'] || item.Episodio || item.episodio || '';
  
  // Determine a better episode name if it's missing or just the series name
  let epName = item.episode_name || item['Nome do Episódio'] || item.title || item.Title || '';
  
  // If we don't have a specific episode name, or it's identical to the series link, 
  // use the episode number to create a name
  if (!epName || epName === series_id || epName === item.Nome || epName === item.nome) {
    epName = episodeNum ? `Episódio ${episodeNum}` : 'Episódio Sem Nome';
  }

  return {
    id: item.id,
    episode_name: epName,
    video_url: item.video_url || item.URL || item.Link || item.Video || item.video || item.url || '',
    season: season,
    series_id: series_id,
    _raw: item // Keep raw data for debugging
  };
};
