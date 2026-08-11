import React, { useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Film } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getImageUrl,
  getMovieDetails,
  getMovieCredits,
  getMovieVideos,
} from '../../services/tmdb/movies';
import MovieRating from './MovieRating';
import FavoriteButton from './FavoriteButton';

export default function MovieCard({ movie }) {
  const queryClient = useQueryClient();
  const cardRef = useRef(null);
  const hasPrefetched = useRef(false);

  const doPrefetch = useCallback(async () => {
    if (!movie?.id || hasPrefetched.current) return;

    const movieIdStr = String(movie.id);

    // Check if already cached
    const cached = queryClient.getQueryData(['movie', movieIdStr]);
    if (cached) {
      console.log(`⚡ [Cache Hit] "${movie.title}" (ID: ${movie.id}) already in cache`);
      hasPrefetched.current = true;
      return;
    }

    hasPrefetched.current = true;
    console.log(`🚀 [Prefetching] Hovering on "${movie.title}" (ID: ${movie.id})`);

    try {
      await Promise.all([
        queryClient.prefetchQuery({
          queryKey: ['movie', movieIdStr],
          queryFn: () => getMovieDetails(movie.id),
          staleTime: 1000 * 60 * 5,
        }),
        queryClient.prefetchQuery({
          queryKey: ['movie', movieIdStr, 'credits'],
          queryFn: () => getMovieCredits(movie.id),
          staleTime: 1000 * 60 * 5,
        }),
        queryClient.prefetchQuery({
          queryKey: ['movie', movieIdStr, 'videos'],
          queryFn: () => getMovieVideos(movie.id),
          staleTime: 1000 * 60 * 5,
        }),
      ]);
      console.log(`✅ [Prefetch Done] "${movie.title}" — details, credits & videos cached`);
    } catch (err) {
      console.error(`❌ [Prefetch Failed] "${movie.title}":`, err);
      hasPrefetched.current = false; // allow retry
    }
  }, [movie, queryClient]);

  // Native DOM event listener as a bulletproof fallback
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    el.addEventListener('mouseover', doPrefetch, { once: true });
    el.addEventListener('pointerenter', doPrefetch, { once: true });

    return () => {
      el.removeEventListener('mouseover', doPrefetch);
      el.removeEventListener('pointerenter', doPrefetch);
    };
  }, [doPrefetch]);

  if (!movie) return null;

  const posterUrl = getImageUrl(movie.poster_path, 'w500');
  const releaseYear = movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A';

  return (
    <div
      ref={cardRef}
      onMouseOver={doPrefetch}
      className="group relative bg-slate-800/40 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 rounded-xl overflow-hidden transition-all duration-300 flex flex-col h-full hover:shadow-xl hover:shadow-sky-500/5 hover:-translate-y-1 cursor-pointer"
    >
      {/* Poster Image Container */}
      <Link
        to={`/movies/${movie.id}`}
        className="relative aspect-[2/3] w-full overflow-hidden bg-slate-900 block"
      >
        {posterUrl ? (
          <img
            src={posterUrl}
            alt={movie.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 pointer-events-none"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 p-4 text-center pointer-events-none">
            <Film className="w-10 h-10 mb-2 opacity-50" />
            <span className="text-xs">No Poster Available</span>
          </div>
        )}

        {/* Top Floating Favorite Button */}
        <div className="absolute top-2.5 right-2.5 z-10">
          <FavoriteButton movie={movie} />
        </div>
      </Link>

      {/* Card Content */}
      <div className="p-3.5 flex flex-col justify-between flex-grow gap-2">
        <Link to={`/movies/${movie.id}`} className="block group-hover:text-sky-400 transition-colors">
          <h3 className="font-semibold text-sm text-slate-100 line-clamp-1 leading-snug" title={movie.title}>
            {movie.title}
          </h3>
        </Link>

        <div className="flex items-center justify-between mt-auto pt-1">
          <span className="text-xs font-mono text-slate-400">{releaseYear}</span>
          <MovieRating rating={movie.vote_average} size="sm" />
        </div>
      </div>
    </div>
  );
}
