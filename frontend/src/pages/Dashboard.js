import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import Header from "@/components/Header";
import AnimeCard from "@/components/AnimeCard";
import SearchBar from "@/components/SearchBar";
import AIAssistant from "@/components/AIAssistant";
import { Loader2 } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [trendingAnime, setTrendingAnime] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingAuth, setProcessingAuth] = useState(false);

  useEffect(() => {
    // Process session_id from URL fragment
    const processSessionId = async () => {
      const hash = window.location.hash;
      if (hash.includes("session_id=")) {
        setProcessingAuth(true);
        const params = new URLSearchParams(hash.substring(1));
        const sessionId = params.get("session_id");
        
        if (sessionId) {
          try {
            await axios.post(
              `${API}/auth/callback`,
              {},
              {
                headers: { "X-Session-ID": sessionId },
                withCredentials: true
              }
            );
            
            // Clean URL
            window.history.replaceState(null, "", "/dashboard");
            
            // Fetch user data
            await fetchUser();
            toast.success("✌️ Login realizado com sucesso!");
          } catch (error) {
            console.error("Auth error:", error);
            toast.error("Erro ao fazer login. Tente novamente.");
            navigate("/");
          } finally {
            setProcessingAuth(false);
          }
        }
      } else {
        // Check existing session
        await fetchUser();
      }
    };

    processSessionId();
  }, []);

  useEffect(() => {
    if (user) {
      fetchTrendingAnime();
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

  const fetchTrendingAnime = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/anime/trending`);
      setTrendingAnime(response.data);
    } catch (error) {
      console.error("Error fetching anime:", error);
      toast.error("Erro ao carregar animes");
    } finally {
      setLoading(false);
    }
  };

  if (processingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="processing-auth">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-lg text-muted-foreground">Processando login...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="loading-user">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="dashboard">
      <Header user={user} onUserUpdate={setUser} />
      
      <main className="container mx-auto px-4 pt-24 pb-20">
        {/* Search Section */}
        <section className="mb-12" data-testid="search-section">
          <div className="max-w-2xl mx-auto">
            <h1 className="text-3xl sm:text-4xl font-bold text-center mb-6" data-testid="welcome-heading">
              Bem-vindo, <span className="gradient-text">{user.name.split(' ')[0]}</span>!
            </h1>
            <SearchBar />
          </div>
        </section>

        {/* Trending Anime Section */}
        <section data-testid="trending-section">
          <h2 className="text-2xl font-bold mb-6">Animes em Alta</h2>
          
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6" data-testid="loading-grid">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="bg-muted/50 animate-pulse rounded-xl aspect-[2/3]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6" data-testid="anime-grid">
              {trendingAnime.map((anime) => (
                <AnimeCard key={anime.mal_id} anime={anime} />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* AI Assistant */}
      <AIAssistant />
    </div>
  );
};

export default Dashboard;