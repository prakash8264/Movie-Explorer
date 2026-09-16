import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { searchMovies } from '../services/tmdb/movies';

export function useSearchMovies(query, page = 1) {
  return useQuery({
    queryKey: ['movies', 'search', query, page],
    queryFn: () => searchMovies(query, page),
    enabled: !!query && query.trim().length > 0,
    keepPreviousData: true,
  });
}

// INFINITE SCROLL: Infinite version of search query using useInfiniteQuery.
// WHAT IS DONE: Same searchMovies service is reused, but page is driven by
// React Query's pageParam. queryKey omits page so typing a new query auto-resets
// pages. getNextPageParam reads TMDB's page/total_pages (capped at 500) to stop
// when there are no more result pages.
export function useInfiniteSearchMovies(query) {
  return useInfiniteQuery({
    queryKey: ['movies', 'search', 'infinite', query],
    queryFn: ({ pageParam = 1 }) => searchMovies(query, pageParam),
    initialPageParam: 1,
    enabled: !!query && query.trim().length > 0,
    getNextPageParam: (lastPage) => {
      const currentPage = lastPage?.page ?? 1;
      const totalPages = Math.min(lastPage?.total_pages ?? 1, 500);
      return currentPage < totalPages ? currentPage + 1 : undefined;
    },
  });
}
