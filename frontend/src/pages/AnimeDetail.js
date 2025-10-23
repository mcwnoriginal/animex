import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Heart, Play, Star, Calendar, Loader2, Clock } from "lucide-react";
import ReactPlayer from "react-player";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AnimeDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [anime, setAnime] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedEpisode, setSelectedEpisode] = useState(null);

  useEffect(() => {
    fetchUser();
    fetchAnimeDetails();
  }, [id]);

  useEffect(() => {
    if (user) {
      checkIfFavorite();
    }
  }, [user, id]);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`, { withCredentials: true });
      setUser(response.data);
    } catch (error) {
      navigate("/");
    }
  };

  const fetchAnimeDetails = async () => {
    try {
      const response = await axios.get(`${API}/anime/details/${id}`);
      setAnime(response.data.anime);
      setEpisodes(response.data.episodes);
    } catch (error) {
      toast.error("Erro ao carregar detalhes do anime");
    } finally {
      setLoading(false);
    }
  };

  const checkIfFavorite = async () => {
    try {
      const response = await axios.get(`${API}/favorites`, { withCredentials: true });
      setIsFavorite(response.data.some(fav => fav.anime_id === parseInt(id)));
    } catch (error) {
      console.error("Error checking favorite:", error);
    }
  };

  const toggleFavorite = async () => {
    try {
      if (isFavorite) {
        await axios.delete(`${API}/favorites/${id}`, { withCredentials: true });
        toast.success("Removido dos favoritos");
        setIsFavorite(false);
      } else {
        await axios.post(`${API}/favorites`, {
          anime_id: parseInt(id),
          anime_title: anime.title,
          anime_image: anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url
        }, { withCredentials: true });
        toast.success("❤️ Adicionado aos favoritos!");
        setIsFavorite(true);
      }
    } catch (error) {
      toast.error("Erro ao atualizar favoritos");
    }
  };

  const handleWatchEpisode = async (episodeNum) => {
    setSelectedEpisode(episodeNum);
    try {
      await axios.post(`${API}/watch-history`, {
        anime_id: parseInt(id),
        anime_title: anime.title,
        anime_image: anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url,
        episode: episodeNum
      }, { withCredentials: true });
    } catch (error) {
      console.error("Error saving watch history:", error);
    }
  };

  if (loading || !anime) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="loading-anime">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="anime-detail">
      <Header user={user} onUserUpdate={setUser} />
      
      <main className="pt-20">
        {/* Hero Banner */}
        <div className="relative h-96 overflow-hidden" data-testid="anime-banner">
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent z-10" />
          <img
            src={anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url}
            alt={anime.title}
            className="w-full h-full object-cover object-top blur-sm scale-110"
          />
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 -mt-48 relative z-20">
          <div className="flex flex-col md:flex-row gap-8">
            {/* Poster */}
            <div className="flex-shrink-0">
              <img
                src={anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url}
                alt={anime.title}
                className="w-64 rounded-2xl shadow-2xl border-4 border-background"
                data-testid="anime-poster"
              />
            </div>

            {/* Info */}
            <div className="flex-1">
              <h1 className="text-4xl font-bold mb-4" data-testid="anime-title">{anime.title}</h1>
              
              <div className="flex flex-wrap gap-3 mb-6">
                <Badge variant="secondary" data-testid="anime-score">
                  <Star className="w-4 h-4 mr-1" />
                  {anime.score || 'N/A'}
                </Badge>
                <Badge variant="outline" data-testid="anime-episodes">
                  <Play className="w-4 h-4 mr-1" />
                  {anime.episodes || '?'} Episódios
                </Badge>
                <Badge variant="outline" data-testid="anime-year">
                  <Calendar className="w-4 h-4 mr-1" />
                  {anime.year || 'N/A'}
                </Badge>
                <Badge variant="outline" data-testid="anime-status">
                  <Clock className="w-4 h-4 mr-1" />
                  {anime.status || 'N/A'}
                </Badge>
              </div>

              <div className="flex gap-4 mb-6">
                <Button
                  size="lg"
                  className="bg-primary hover:bg-primary/90"
                  onClick={() => handleWatchEpisode(1)}
                  data-testid="watch-now-btn"
                >
                  <Play className="w-5 h-5 mr-2" />
                  Assistir Agora
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={toggleFavorite}
                  className={isFavorite ? "border-primary text-primary" : ""}
                  data-testid="favorite-btn"
                >
                  <Heart className={`w-5 h-5 mr-2 ${isFavorite ? 'fill-primary' : ''}`} />
                  {isFavorite ? 'Remover' : 'Favoritar'}
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="font-bold mb-2">Gêneros</h3>
                  <div className="flex flex-wrap gap-2">
                    {anime.genres?.map(genre => (
                      <Badge key={genre.mal_id} variant="secondary" data-testid={`genre-${genre.mal_id}`}>
                        {genre.name}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-bold mb-2">Sinopse</h3>
                  <p className="text-muted-foreground leading-relaxed" data-testid="anime-synopsis">
                    {anime.synopsis || 'Sem sinopse disponível.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Video Player */}
          {selectedEpisode && (
            <div className="mt-12 bg-card p-8 rounded-2xl border border-border" data-testid="video-player">
              <h2 className="text-2xl font-bold mb-6">Episódio {selectedEpisode}</h2>
              <div className="aspect-video bg-black rounded-xl overflow-hidden">
                <div className="w-full h-full flex items-center justify-center text-white">
                  <div className="text-center">
                    <Play className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg opacity-75">Player de Vídeo - Integração com fonte externa necessária</p>
                    <p className="text-sm opacity-50 mt-2">Este é um placeholder. Conecte com serviço de streaming real.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Episodes */}
          {episodes.length > 0 && (
            <div className="mt-12" data-testid="episodes-section">
              <h2 className="text-2xl font-bold mb-6">Episódios</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {episodes.slice(0, 24).map((ep) => (
                  <Button
                    key={ep.mal_id}
                    variant={selectedEpisode === ep.mal_id ? "default" : "outline"}
                    className="h-auto py-4 flex flex-col items-center"
                    onClick={() => handleWatchEpisode(ep.mal_id)}
                    data-testid={`episode-${ep.mal_id}`}
                  >
                    <Play className="w-5 h-5 mb-2" />
                    <span className="text-xs">EP {ep.mal_id}</span>
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AnimeDetail;