import React from "react";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { MusicProvider } from "./context/MusicContext";
import Sidebar from "./components/Sidebar";
import AudioPlayer from "./components/AudioPlayer";
import Home from "./pages/Home";
import Search from "./pages/Search";
import Library from "./pages/Library";
import PlaylistDetail from "./pages/PlaylistDetail";
import AlbumDetail from "./pages/AlbumDetail";
import ArtistDetail from "./pages/ArtistDetail";
import LikedSongs from "./pages/LikedSongs";
import { Toaster } from "./components/ui/sonner";

function App() {
  return (
    <MusicProvider>
      <div className="App h-screen flex flex-col bg-black">
        <BrowserRouter basename={process.env.PUBLIC_URL || ''}>
          <div className="flex flex-1 overflow-hidden">
            <Sidebar />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/search" element={<Search />} />
              <Route path="/library" element={<Library />} />
              <Route path="/playlist/:id" element={<PlaylistDetail />} />
              <Route path="/album/:id" element={<AlbumDetail />} />
              <Route path="/artist/:id" element={<ArtistDetail />} />
              <Route path="/liked" element={<LikedSongs />} />
            </Routes>
          </div>
          <AudioPlayer />
        </BrowserRouter>
        <Toaster />
      </div>
    </MusicProvider>
  );
}

export default App;