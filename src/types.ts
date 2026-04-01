export interface Content {
  id: number;
  nome: string;
  description: string;
  thumbnail_url: string;
  video_url: string;
  type: 'movie' | 'series';
  category: string;
}

export interface Episode {
  id: number;
  episode_name: string;
  video_url: string;
  season: number;
  series_id: number | string;
  _raw?: any;
}

export interface User {
  id: string;
  name: string;
  email: string;
  whatsapp?: string;
  subscription: 'active' | 'expired' | 'pending';
  plan?: string;
}
