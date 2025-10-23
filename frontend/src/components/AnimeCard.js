import React from "react";
import { useNavigate } from "react-router-dom";
import { Star } from "lucide-react";

const AnimeCard = ({ anime }) => {
  const navigate = useNavigate();

  return (
    <div
      className="anime-card group cursor-pointer"
      onClick={() => navigate(`/anime/${anime.mal_id}`)}
      data-testid={`anime-card-${anime.mal_id}`}
    >
      <img
        src={anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url}
        alt={anime.title}
        className="w-full h-full object-cover rounded-xl"
      />
      <div className="anime-card-overlay flex flex-col justify-end p-4">
        <h3 className="font-bold text-sm mb-1 line-clamp-2" data-testid="anime-title">{anime.title}</h3>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1" data-testid="anime-score">
            <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
            {anime.score || 'N/A'}
          </span>
          {anime.episodes && (
            <span data-testid="anime-episodes">• {anime.episodes} eps</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default AnimeCard;