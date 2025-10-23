import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Play, Sparkles, TrendingUp } from "lucide-react";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
const REDIRECT_URL = `${window.location.origin}/dashboard`;

const Landing = () => {
  const navigate = useNavigate();
  const [trendingAnime, setTrendingAnime] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is already authenticated
    const checkAuth = async () => {
      try {
        const response = await axios.get(`${API}/auth/me`, {
          withCredentials: true
        });
        if (response.data) {
          navigate("/dashboard");
        }
      } catch (error) {
        // Not authenticated, stay on landing
      }
    };

    // Fetch trending anime for preview
    const fetchTrending = async () => {
      try {
        const response = await axios.get(`${API}/anime/trending`);
        setTrendingAnime(response.data.slice(0, 6));
      } catch (error) {
        console.error("Error fetching trending anime:", error);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
    fetchTrending();
  }, [navigate]);

  const handleLogin = () => {
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(REDIRECT_URL)}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-background/95">
      {/* Header */}
      <header className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold gradient-text" data-testid="logo">AnimeHub</h1>
          </div>
          <Button 
            onClick={handleLogin}
            className="bg-primary hover:bg-primary/90 text-white font-medium px-6"
            data-testid="header-login-btn"
          >
            Entrar
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section pt-32 pb-20 px-4" data-testid="hero-section">
        <div className="container mx-auto text-center max-w-4xl">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-2 mb-6">
            <TrendingUp className="w-4 h-4 text-primary" />
            <span className="text-sm text-primary font-medium">Plataforma de Streaming de Anime</span>
          </div>
          
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 leading-tight" data-testid="hero-title">
            Seu Universo de
            <span className="gradient-text"> Anime </span>
            em Um Só Lugar
          </h1>
          
          <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto" data-testid="hero-description">
            Explore uma vasta coleção de animes, assista com legendas e dublagens, e use nosso assistente virtual com comando de voz para navegar facilmente.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button 
              onClick={handleLogin}
              size="lg"
              className="bg-primary hover:bg-primary/90 text-white font-semibold px-8 py-6 text-lg"
              data-testid="hero-cta-btn"
            >
              <Play className="w-5 h-5 mr-2" />
              Começar Agora
            </Button>
            <Button 
              variant="outline"
              size="lg"
              onClick={() => document.getElementById('preview').scrollIntoView({ behavior: 'smooth' })}
              className="border-primary/30 hover:bg-primary/10 font-semibold px-8 py-6 text-lg"
              data-testid="hero-preview-btn"
            >
              Ver Prévia
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-muted/20" data-testid="features-section">
        <div className="container mx-auto max-w-6xl">
          <h2 className="text-3xl sm:text-4xl font-bold text-center mb-12">Recursos Incríveis</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-card p-8 rounded-2xl border border-border hover:border-primary/50 transition-all" data-testid="feature-library">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4">
                <Play className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold mb-3">Vasta Biblioteca</h3>
              <p className="text-muted-foreground">Acesse milhares de animes com legendas e dublagens em português.</p>
            </div>
            
            <div className="bg-card p-8 rounded-2xl border border-border hover:border-primary/50 transition-all" data-testid="feature-assistant">
              <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="text-xl font-bold mb-3">Assistente Virtual</h3>
              <p className="text-muted-foreground">Use comando de voz ou texto para buscar e navegar pelo conteúdo.</p>
            </div>
            
            <div className="bg-card p-8 rounded-2xl border border-border hover:border-primary/50 transition-all" data-testid="feature-personalized">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold mb-3">Personalizado</h3>
              <p className="text-muted-foreground">Salve favoritos e continue assistindo de onde parou.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Preview Section */}
      <section id="preview" className="py-20 px-4" data-testid="preview-section">
        <div className="container mx-auto max-w-7xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Animes em Destaque</h2>
            <p className="text-muted-foreground text-lg">Confira alguns dos animes mais populares</p>
          </div>
          
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6" data-testid="preview-loading">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-muted/50 animate-pulse rounded-xl aspect-[2/3]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6" data-testid="preview-grid">
              {trendingAnime.map((anime) => (
                <div
                  key={anime.mal_id}
                  className="anime-card group cursor-pointer"
                  data-testid={`preview-anime-${anime.mal_id}`}
                >
                  <img
                    src={anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url}
                    alt={anime.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="anime-card-overlay flex flex-col justify-end p-4">
                    <h3 className="font-bold text-sm mb-1">{anime.title}</h3>
                    <p className="text-xs text-muted-foreground">{anime.score || 'N/A'} ⭐</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          <div className="text-center mt-12">
            <Button 
              onClick={handleLogin}
              size="lg"
              className="bg-primary hover:bg-primary/90 text-white font-semibold px-8"
              data-testid="preview-cta-btn"
            >
              Ver Todos os Animes
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-muted/20 py-12 px-4 border-t border-border" data-testid="footer">
        <div className="container mx-auto text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Sparkles className="w-6 h-6 text-primary" />
            <h3 className="text-xl font-bold gradient-text">AnimeHub</h3>
          </div>
          <p className="text-muted-foreground text-sm">
            © 2025 AnimeHub. Sua plataforma favorita de anime.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;