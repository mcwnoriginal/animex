import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Loader2 } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SearchBar = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const handleSearch = async (searchQuery) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setShowResults(false);
      return;
    }

    setLoading(true);
    try {
      const response = await axios.get(`${API}/anime/search`, {
        params: { q: searchQuery, limit: 5 }
      });
      setResults(response.data);
      setShowResults(true);
    } catch (error) {
      toast.error("Erro ao buscar animes");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    if (value.length >= 2) {
      handleSearch(value);
    } else {
      setResults([]);
      setShowResults(false);
    }
  };

  const handleSelectAnime = (animeId) => {
    setQuery("");
    setResults([]);
    setShowResults(false);
    navigate(`/anime/${animeId}`);
  };

  return (
    <div className="relative" data-testid="search-bar">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
        <Input
          type="text"
          placeholder="Buscar animes..."
          value={query}
          onChange={handleInputChange}
          className="pl-12 pr-4 h-14 text-lg rounded-2xl bg-card border-border focus:border-primary"
          data-testid="search-input"
        />
        {loading && (
          <Loader2 className="absolute right-4 top-1/2 transform -translate-y-1/2 animate-spin w-5 h-5 text-primary" />
        )}
      </div>

      {showResults && results.length > 0 && (
        <div className="absolute w-full mt-2 bg-card border border-border rounded-2xl shadow-2xl overflow-hidden z-50" data-testid="search-results">
          {results.map((anime) => (
            <div
              key={anime.mal_id}
              className="flex items-center gap-4 p-4 hover:bg-muted/50 cursor-pointer transition-colors"
              onClick={() => handleSelectAnime(anime.mal_id)}
              data-testid={`search-result-${anime.mal_id}`}
            >
              <img
                src={anime.images?.jpg?.image_url}
                alt={anime.title}
                className="w-16 h-20 object-cover rounded-lg"
              />
              <div className="flex-1">
                <h4 className="font-semibold line-clamp-1">{anime.title}</h4>
                <p className="text-sm text-muted-foreground">
                  {anime.score ? `⭐ ${anime.score}` : 'N/A'} {anime.episodes ? `• ${anime.episodes} eps` : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchBar;