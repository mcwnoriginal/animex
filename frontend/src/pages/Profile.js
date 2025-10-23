import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import Header from "@/components/Header";
import AnimeCard from "@/components/AnimeCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Heart, Clock, Loader2 } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [watchHistory, setWatchHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchFavorites();
      fetchWatchHistory();
    }
  }, [user]);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`, {
        withCredentials: true
      });
      setUser(response.data);
    } catch (error) {
      console.error("Not authenticated:", error);
      navigate("/");
    }
  };

  const fetchFavorites = async () => {
    try {
      const response = await axios.get(`${API}/favorites`, {
        withCredentials: true
      });
      setFavorites(response.data);
    } catch (error) {
      console.error("Error fetching favorites:", error);
      toast.error("Erro ao carregar favoritos");
    }
  };

  const fetchWatchHistory = async () => {
    try {
      const response = await axios.get(`${API}/watch-history`, {
        withCredentials: true
      });
      setWatchHistory(response.data);
    } catch (error) {
      console.error("Error fetching watch history:", error);
      toast.error("Erro ao carregar histórico");
    } finally {
      setLoading(false);
    }
  };

  if (!user || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="loading-profile">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="profile-page">
      <Header user={user} onUserUpdate={setUser} />
      
      <main className="container mx-auto px-4 pt-24 pb-20">
        {/* Profile Header */}
        <section className="mb-12" data-testid="profile-header">
          <div className="flex items-center gap-6">
            <img
              src={user.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&size=128&background=FF6B6B&color=fff`}
              alt={user.name}
              className="w-24 h-24 rounded-full border-4 border-primary"
              data-testid="profile-picture"
            />
            <div>
              <h1 className="text-3xl font-bold mb-2" data-testid="profile-name">{user.name}</h1>
              <p className="text-muted-foreground" data-testid="profile-email">{user.email}</p>
            </div>
          </div>
        </section>

        {/* Tabs */}
        <Tabs defaultValue="favorites" className="w-full" data-testid="profile-tabs">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="favorites" data-testid="favorites-tab">
              <Heart className="w-4 h-4 mr-2" />
              Favoritos
            </TabsTrigger>
            <TabsTrigger value="history" data-testid="history-tab">
              <Clock className="w-4 h-4 mr-2" />
              Histórico
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="favorites" className="mt-8" data-testid="favorites-content">
            {favorites.length === 0 ? (
              <div className="text-center py-20" data-testid="no-favorites">
                <Heart className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <p className="text-lg text-muted-foreground">Nenhum anime favoritado ainda</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6" data-testid="favorites-grid">
                {favorites.map((fav) => (
                  <div
                    key={fav.anime_id}
                    className="anime-card group cursor-pointer"
                    onClick={() => navigate(`/anime/${fav.anime_id}`)}
                    data-testid={`favorite-anime-${fav.anime_id}`}
                  >
                    <img
                      src={fav.anime_image}
                      alt={fav.anime_title}
                      className="w-full h-full object-cover rounded-xl"
                    />
                    <div className="anime-card-overlay flex flex-col justify-end p-4">
                      <h3 className="font-bold text-sm">{fav.anime_title}</h3>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="history" className="mt-8" data-testid="history-content">
            {watchHistory.length === 0 ? (
              <div className="text-center py-20" data-testid="no-history">
                <Clock className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <p className="text-lg text-muted-foreground">Nenhum histórico de visualização</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6" data-testid="history-grid">
                {watchHistory.map((watch) => (
                  <div
                    key={watch.anime_id}
                    className="anime-card group cursor-pointer"
                    onClick={() => navigate(`/anime/${watch.anime_id}`)}
                    data-testid={`history-anime-${watch.anime_id}`}
                  >
                    <img
                      src={watch.anime_image}
                      alt={watch.anime_title}
                      className="w-full h-full object-cover rounded-xl"
                    />
                    <div className="anime-card-overlay flex flex-col justify-end p-4">
                      <h3 className="font-bold text-sm mb-1">{watch.anime_title}</h3>
                      <p className="text-xs text-muted-foreground">Episódio {watch.episode}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Profile;