// Mock data for Spotify clone

export const mockSongs = [
  {
    id: '1',
    title: 'Noite de Fado',
    artist: 'Mariana Silva',
    album: 'Alma Portuguesa',
    duration: 215,
    coverArt: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop',
    audioUrl: '',
    liked: false,
    addedDate: '2024-01-15'
  },
  {
    id: '2',
    title: 'Lisboa ao Amanhecer',
    artist: 'João Santos',
    album: 'Memórias da Cidade',
    duration: 198,
    coverArt: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
    audioUrl: '',
    liked: true,
    addedDate: '2024-02-20'
  },
  {
    id: '3',
    title: 'Coração Errante',
    artist: 'Mariana Silva',
    album: 'Alma Portuguesa',
    duration: 243,
    coverArt: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop',
    audioUrl: '',
    liked: false,
    addedDate: '2024-03-10'
  },
  {
    id: '4',
    title: 'Verão no Algarve',
    artist: 'Carlos Rodrigues',
    album: 'Viagens',
    duration: 187,
    coverArt: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=300&h=300&fit=crop',
    audioUrl: '',
    liked: true,
    addedDate: '2024-01-25'
  },
  {
    id: '5',
    title: 'Saudade',
    artist: 'João Santos',
    album: 'Sentimentos',
    duration: 220,
    coverArt: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=300&h=300&fit=crop',
    audioUrl: '',
    liked: false,
    addedDate: '2024-02-14'
  }
];

export const mockPlaylists = [
  {
    id: 'pl1',
    name: 'Os Meus Favoritos',
    description: 'As minhas melhores escolhas',
    coverArt: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop',
    songs: ['1', '2', '4'],
    createdDate: '2024-01-01'
  },
  {
    id: 'pl2',
    name: 'Treino Intenso',
    description: 'Músicas com energia',
    coverArt: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
    songs: ['3', '5'],
    createdDate: '2024-02-01'
  },
  {
    id: 'pl3',
    name: 'Momentos Calmos',
    description: 'Para relaxar',
    coverArt: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=300&h=300&fit=crop',
    songs: ['2', '3'],
    createdDate: '2024-03-01'
  }
];

export const mockArtists = [
  {
    id: 'ar1',
    name: 'Mariana Silva',
    coverArt: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
    songs: ['1', '3']
  },
  {
    id: 'ar2',
    name: 'João Santos',
    coverArt: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop',
    songs: ['2', '5']
  },
  {
    id: 'ar3',
    name: 'Carlos Rodrigues',
    coverArt: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=300&h=300&fit=crop',
    songs: ['4']
  }
];

export const mockAlbums = [
  {
    id: 'alb1',
    name: 'Alma Portuguesa',
    artist: 'Mariana Silva',
    coverArt: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop',
    songs: ['1', '3'],
    releaseDate: '2024-01-01'
  },
  {
    id: 'alb2',
    name: 'Memórias da Cidade',
    artist: 'João Santos',
    coverArt: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
    songs: ['2'],
    releaseDate: '2024-02-01'
  },
  {
    id: 'alb3',
    name: 'Viagens',
    artist: 'Carlos Rodrigues',
    coverArt: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=300&h=300&fit=crop',
    songs: ['4'],
    releaseDate: '2024-03-01'
  },
  {
    id: 'alb4',
    name: 'Sentimentos',
    artist: 'João Santos',
    coverArt: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=300&h=300&fit=crop',
    songs: ['5'],
    releaseDate: '2024-02-15'
  }
];