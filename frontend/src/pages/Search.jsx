import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search as SearchIcon } from 'lucide-react';
import { useMusicContext } from '../context/MusicContext';
import TrackList from '../components/TrackList';
import { Input } from '../components/ui/input';

const Search = () => {
  const navigate = useNavigate();
  const { songs, playlists, albums, artists, getCoverUrl } = useMusicContext();
  const [query, setQuery] = useState('');

  const filteredSongs = songs.filter(
    (song) =>
      song.title.toLowerCase().includes(query.toLowerCase()) ||
      song.artist.toLowerCase().includes(query.toLowerCase()) ||
      song.album.toLowerCase().includes(query.toLowerCase())
  );

  const filteredPlaylists = playlists.filter((pl) =>
    pl.name.toLowerCase().includes(query.toLowerCase())
  );

  const filteredAlbums = albums.filter(
    (album) =>
      album.name.toLowerCase().includes(query.toLowerCase()) ||
      album.artist.toLowerCase().includes(query.toLowerCase())
  );

  const filteredArtists = artists.filter((artist) =>
    artist.name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="flex-1 bg-gradient-to-b from-zinc-800 to-black text-white overflow-y-auto pb-32">
      <div className="p-8">
        <div className="relative mb-8">
          <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 w-5 h-5" />
          <Input
            type="text"
            placeholder="O que quer ouvir?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-12 bg-white text-black placeholder:text-zinc-600 h-12 rounded-full border-none"
          />
        </div>

        {query ? (
          <>
            {/* Songs */}
            {filteredSongs.length > 0 && (
              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Músicas</h2>
                <TrackList tracks={filteredSongs} />
              </div>
            )}

            {/* Playlists */}
            {filteredPlaylists.length > 0 && (
              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Listas de Reprodução</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                  {filteredPlaylists.map((playlist) => (
                    <div
                      key={playlist.id}
                      className="bg-zinc-900/40 hover:bg-zinc-800 p-4 rounded-lg transition-all cursor-pointer"
                      onClick={() => navigate(`/playlist/${playlist.id}`)}
                    >
                      <img
                        src={getCoverUrl(playlist.coverArt)}
                        alt={playlist.name}
                        className="w-full aspect-square object-cover rounded-md mb-4"
                      />
                      <h3 className="font-semibold truncate">{playlist.name}</h3>
                      <p className="text-sm text-zinc-400 truncate">{playlist.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Albums */}
            {filteredAlbums.length > 0 && (
              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Álbuns</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                  {filteredAlbums.map((album) => (
                    <div
                      key={album.id}
                      className="bg-zinc-900/40 hover:bg-zinc-800 p-4 rounded-lg transition-all cursor-pointer"
                      onClick={() => navigate(`/album/${album.id}`)}
                    >
                      <img
                        src={getCoverUrl(album.coverArt)}
                        alt={album.name}
                        className="w-full aspect-square object-cover rounded-md mb-4"
                      />
                      <h3 className="font-semibold truncate">{album.name}</h3>
                      <p className="text-sm text-zinc-400 truncate">{album.artist}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Artists */}
            {filteredArtists.length > 0 && (
              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Artistas</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                  {filteredArtists.map((artist) => (
                    <div
                      key={artist.id}
                      className="bg-zinc-900/40 hover:bg-zinc-800 p-4 rounded-lg transition-all cursor-pointer"
                      onClick={() => navigate(`/artist/${artist.id}`)}
                    >
                      <img
                        src={getCoverUrl(artist.coverArt)}
                        alt={artist.name}
                        className="w-full aspect-square object-cover rounded-full mb-4"
                      />
                      <h3 className="font-semibold truncate">{artist.name}</h3>
                      <p className="text-sm text-zinc-400">Artista</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {filteredSongs.length === 0 &&
              filteredPlaylists.length === 0 &&
              filteredAlbums.length === 0 &&
              filteredArtists.length === 0 && (
                <div className="text-center text-zinc-400 mt-12">
                  <p className="text-xl">Sem resultados para "{query}"</p>
                </div>
              )}
          </>
        ) : (
          <div className="text-center text-zinc-400 mt-12">
            <SearchIcon className="w-16 h-16 mx-auto mb-4" />
            <p className="text-xl">Comece a escrever para pesquisar</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;