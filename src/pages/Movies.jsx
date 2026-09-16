import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useMovieGenres, useInfiniteDiscoverMovies } from '../hooks/useMovies';
import { useInfiniteSearchMovies } from '../hooks/useSearchMovies';
// INFINITE SCROLL: Import the new IntersectionObserver hook.
// WHAT IS DONE: Added to auto-fetch the next page when the bottom sentinel scrolls into view.
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import MovieGrid from '../components/movie/MovieGrid';
import MovieSkeleton from '../components/movie/MovieSkeleton';
import ErrorMessage from '../components/common/ErrorMessage';

export default function Movies() {
  const [searchParams, setSearchParams] = useSearchParams();

  const queryParam = searchParams.get('q') || '';
  const genreParam = searchParams.get('genre') || '';
  const yearParam = searchParams.get('year') || '';
  const sortParam = searchParams.get('sort') || 'popularity.desc';
  // INFINITE SCROLL: Removed the ?page URL param.
  // WHAT IS DONE: pageParam was deleted because React Query's useInfiniteQuery now owns
  // pagination internally via pageParam. URL keeps only q/genre/year/sort so links stay
  // shareable and changing filters auto-resets the infinite list to page 1.

  const [searchInput, setSearchInput] = useState(queryParam);

  const { data: genresData } = useMovieGenres();

  const isSearching = queryParam.trim().length > 0;

  // INFINITE SCROLL: Switched from useQuery (single page) to useInfiniteQuery hooks.
  // WHAT IS DONE: Both hooks reuse the same TMDB services (searchMovies/discoverMovies)
  // but accumulate pages in data.pages. Old single-page hooks are kept in the codebase
  // untouched; this page now uses the infinite variants.
  const searchQuery = useInfiniteSearchMovies(queryParam);
  const discoverQuery = useInfiniteDiscoverMovies({
    genre: genreParam,
    year: yearParam,
    sort: sortParam,
  });

  const activeQuery = isSearching ? searchQuery : discoverQuery;
  // INFINITE SCROLL: Destructure infinite-query fields instead of single-page data.
  // WHAT IS DONE: fetchNextPage/hasNextPage/isFetchingNextPage replace the old
  // handlePageChange + <Pagination/>. refetch is kept for the error retry button.
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = activeQuery;

  // INFINITE SCROLL: Flatten all fetched pages into one movie list.
  // WHAT IS DONE: data.pages is an array of TMDB responses; flatMap merges their
  // results so <MovieGrid/> receives a single growing array. A Map dedupes by id
  // in case TMDB overlaps items across pages.
  const movies = useMemo(() => {
    const all = data?.pages?.flatMap((p) => p.results ?? []) ?? [];
    return Array.from(new Map(all.map((m) => [m.id, m])).values());
  }, [data]);   

  // INFINITE SCROLL: Total result count for the footer status line.
  // WHAT IS DONE: Added to show "Showing X of Y movies" since the old
  // "Page 1 of 500" label from Pagination no longer exists.
  const totalResults = data?.pages?.[0]?.total_results ?? 0;

  // INFINITE SCROLL: Auto-load trigger via IntersectionObserver.
  // WHAT IS DONE: Added sentinel ref; when the bottom sentinel div enters the
  // viewport (600px early), the hook calls fetchNextPage() if more pages exist
  // and no fetch is already running.
  const sentinelRef = useInfiniteScroll({ fetchNextPage, hasNextPage, isFetchingNextPage });

  // INFINITE SCROLL: Scroll to top when filters/search change.
  // WHAT IS DONE: Added because the old handlePageChange scrolled on every page click.
  // Now scrolling only happens on filter/search change (pages append below, so no scroll
  // on next-page fetch). Query keys already reset pages automatically.
  const filterKey = `${queryParam}|${genreParam}|${yearParam}|${sortParam}`;
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [filterKey]);

  const updateParams = (newParams) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(newParams).forEach(([key, val]) => {
      if (val) {
        next.set(key, val);
      } else {
        next.delete(key);
      }
    });
    // INFINITE SCROLL: Ensure stale ?page never lingers in the URL.
    // WHAT IS DONE: Added cleanup so old bookmarked ?page=3 links don't affect the
    // infinite list; pagination state now lives only in React Query.
    next.delete('page');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParams({ q: searchInput.trim() });
  };

  const handleClearSearch = () => {
    setSearchInput('');
    updateParams({ q: '' });
  };

  const handleGenreChange = (e) => {
    updateParams({ genre: e.target.value });
  };

  const handleSortChange = (e) => {
    updateParams({ sort: e.target.value });
  };

  const handleYearChange = (e) => {
    updateParams({ year: e.target.value });
  };

  // INFINITE SCROLL: Removed handlePageChange + <Pagination/>.
  // WHAT IS DONE: Deleted the click-to-change-page handler (which set ?page and
  // scrolled to top) because next pages now append automatically via fetchNextPage.

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => currentYear - i);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-4xl font-heading font-extrabold text-white tracking-tight">
          Explore <span className="text-gold-gradient">Movies</span>
        </h1>
        <p className="text-sm text-cinema-muted">
          Search the full catalog or discover hidden gems by genre, year, and more.
        </p>
      </div>

      {/* Controls Container */}
      <div className="bg-cinema-panel/60 border border-cinema-border rounded-2xl p-4 sm:p-6 space-y-4">
        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative flex items-center">
          <Search className="absolute left-4 w-5 h-5 text-cinema-muted" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search movies by title..."
            className="w-full pl-12 pr-28 py-3 bg-cinema-dark text-white placeholder-cinema-muted rounded-xl border border-cinema-border focus:border-gold-500/50 focus:ring-1 focus:ring-gold-500/30 focus:outline-none text-sm transition-all"
          />
          <div className="absolute right-2 flex items-center gap-2">
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="px-2.5 py-1 text-xs font-medium text-cinema-muted hover:text-white transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="px-4 py-1.5 bg-gold-500 hover:bg-gold-400 text-cinema-black font-bold rounded-lg text-xs transition-all duration-200 shadow-sm cursor-pointer"
            >
              Search
            </button>
          </div>
        </form>

        {/* Filters Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-cinema-border/60">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-1.5 text-xs font-medium text-cinema-muted mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-gold-500" /> Filters:
            </div>

            <select
              value={genreParam}
              onChange={handleGenreChange}
              disabled={isSearching}
              className="bg-cinema-dark border border-cinema-border text-slate-200 text-xs rounded-lg px-3 py-2 focus:border-gold-500/50 focus:outline-none disabled:opacity-30 cursor-pointer"
            >
              <option value="">All Genres</option>
              {genresData?.genres?.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>

            <select
              value={yearParam}
              onChange={handleYearChange}
              disabled={isSearching}
              className="bg-cinema-dark border border-cinema-border text-slate-200 text-xs rounded-lg px-3 py-2 focus:border-gold-500/50 focus:outline-none disabled:opacity-30 cursor-pointer"
            >
              <option value="">All Years</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <select
              value={sortParam}
              onChange={handleSortChange}
              disabled={isSearching}
              className="bg-cinema-dark border border-cinema-border text-slate-200 text-xs rounded-lg px-3 py-2 focus:border-gold-500/50 focus:outline-none disabled:opacity-30 cursor-pointer"
            >
              <option value="popularity.desc">Most Popular</option>
              <option value="vote_average.desc">Highest Rated</option>
              <option value="primary_release_date.desc">Newest First</option>
              <option value="revenue.desc">Top Box Office</option>
            </select>
          </div>

          {(genreParam || yearParam || queryParam || sortParam !== 'popularity.desc') && (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-xs text-cinema-muted hover:text-gold-400 transition-colors py-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Active Search Banner */}
      {isSearching && (
        <div className="flex items-center justify-between bg-gold-500/8 border border-gold-500/20 px-4 py-2.5 rounded-xl text-xs text-gold-300">
          <span>
            Showing results for "<strong className="text-white">{queryParam}</strong>"
          </span>
          <button onClick={handleClearSearch} className="underline hover:text-white cursor-pointer">
            Back to Discover
          </button>
        </div>
      )}

      {isError && <ErrorMessage message={error?.message} onRetry={refetch} />}

      <MovieGrid
        movies={movies}
        isLoading={isLoading}
        emptyMessage={
          isSearching
            ? `No movies found for "${queryParam}". Try a different keyword.`
            : 'No movies match your filter criteria.'
        }
      />

      {/* INFINITE SCROLL: Bottom status + auto-load sentinel replacing <Pagination/>.
          WHAT IS DONE: Replaced the "Page X of Y + numbered buttons" block with:
          1) a count line ("Showing X of Y"),
          2) an empty sentinel div observed by useInfiniteScroll to auto-fetch,
          3) a skeleton row while the next page loads,
          4) a manual "Load more" fallback button + an end-of-list message. */}
      {!isLoading && !isError && movies.length > 0 && (
        <div className="py-8 border-t border-cinema-border space-y-6">
          <p className="text-xs text-cinema-muted font-mono text-center">
            Showing <span className="text-slate-100 font-bold">{movies.length}</span> of{' '}
            <span className="text-slate-100 font-bold">{totalResults}</span> movies
          </p>

          {/* Sentinel element watched by the IntersectionObserver */}
          <div ref={sentinelRef} className="h-2" />

          {isFetchingNextPage && <MovieSkeleton count={5} />}

          {!isFetchingNextPage && hasNextPage && (
            <div className="text-center">
              <button
                onClick={() => fetchNextPage()}
                className="px-6 py-2.5 bg-cinema-panel hover:bg-cinema-surface text-slate-200 text-xs font-semibold rounded-xl border border-cinema-border hover:border-gold-500/30 transition-colors cursor-pointer"
              >
                Load more
              </button>
            </div>
          )}

          {!hasNextPage && (
            <p className="text-xs text-cinema-muted text-center italic">
              You&apos;ve reached the end — all {movies.length} movies loaded.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
