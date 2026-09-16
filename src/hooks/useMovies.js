import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import {
  getTrendingMovies,
  getPopularMovies,
  getTopRatedMovies,
  getUpcomingMovies,
  getMovieGenres,
  discoverMovies,
} from '../services/tmdb/movies';

// Custom Hook for Trending Movies
export function useTrendingMovies(timeWindow = 'day') {
  return useQuery({
    queryKey: ['movies', 'trending', timeWindow],
    queryFn: () => getTrendingMovies(timeWindow),
  });
}

// Custom Hook for Popular Movies
export function usePopularMovies(page = 1) {
  return useQuery({
    queryKey: ['movies', 'popular', page],
    queryFn: () => getPopularMovies(page),
    keepPreviousData: true,
  });
}

// Custom Hook for Top Rated Movies
export function useTopRatedMovies(page = 1) {
  return useQuery({
    queryKey: ['movies', 'top-rated', page],
    queryFn: () => getTopRatedMovies(page),
    keepPreviousData: true,
  });
}

// Custom Hook for Upcoming Movies
export function useUpcomingMovies(page = 1) {
  return useQuery({
    queryKey: ['movies', 'upcoming', page],
    queryFn: () => getUpcomingMovies(page),
    keepPreviousData: true,
  });
}

// Custom Hook for Genres List
export function useMovieGenres() {
  return useQuery({
    queryKey: ['genres'],
    queryFn: getMovieGenres,
    staleTime: 1000 * 60 * 60 * 24, // Genres change rarely, 24 hour stale time
  });
}

// Custom Hook for Discovering Movies with Filters
export function useDiscoverMovies({ genre, year, sort, page = 1 }) {
  return useQuery({
    queryKey: ['movies', 'discover', { genre, year, sort, page }],
    queryFn: () => discoverMovies({ genre, year, sort, page }),
  });
}

// INFINITE SCROLL: Infinite version of discover query using useInfiniteQuery.
// WHAT IS DONE: Same discoverMovies service is reused, but page is driven by
// React Query's pageParam instead of a URL ?page param. queryKey omits page so
// changing filters auto-resets pages. getNextPageParam reads TMDB's
// page/total_pages (capped at 500 like Pagination) to decide if more pages exist.
export function useInfiniteDiscoverMovies({ genre, year, sort }) {
  return useInfiniteQuery({
    queryKey: ['movies', 'discover', 'infinite', { genre, year, sort }],
    queryFn: ({ pageParam = 1 }) => discoverMovies({ genre, year, sort, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const currentPage = lastPage?.page ?? 1;
      const totalPages = Math.min(lastPage?.total_pages ?? 1, 500);
      return currentPage < totalPages ? currentPage + 1 : undefined;
    },
  });
}
