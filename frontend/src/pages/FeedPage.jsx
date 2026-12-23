import { useCallback, useEffect, useState } from 'react';
import CreatePost from '../components/CreatePost';
import FeedSkeleton from '../components/FeedSkeleton';
import PostCard from '../components/PostCard';
import useDebounce from '../hooks/useDebounce';
import { postApi } from '../services/api';

const FeedPage = ({ focusComposer = false }) => {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const fetchPage = useCallback(async (nextPage, replace) => {
    if (replace) setLoading(true);
    else setLoadingMore(true);
    setError('');
    try {
      const res = await postApi.list({
        page: nextPage,
        limit: 5,
        search: debouncedSearch || undefined
      });
      const incoming = res.data.data.posts;
      setHasMore(res.data.data.pagination.hasMore);
      setPage(nextPage);
      setPosts((prev) => {
        if (replace) return incoming;
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...incoming.filter((p) => !seen.has(p.id))];
      });
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load the feed.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    fetchPage(1, true);
  }, [fetchPage]);

  const upsertPost = (updated) => {
    setPosts((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      if (!exists) return [updated, ...prev];
      return prev.map((p) => (p.id === updated.id ? updated : p));
    });
  };

  return (
    <div className="feed-layout">
      <section className="page-header">
        <div>
          <p className="eyebrow">Community</p>
          <h1>Social</h1>
        </div>
        <form
          className="search-bar"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
          }}
        >
          <label htmlFor="feed-search" className="sr-only">
            Search posts and usernames
          </label>
          <input
            id="feed-search"
            type="search"
            placeholder="Search posts or usernames"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
      </section>

      <CreatePost onCreated={upsertPost} autoFocus={focusComposer} />

      <section>
        <h2 className="section-title">All Posts</h2>
        {loading && <FeedSkeleton />}
        {!loading && error && (
          <div className="card empty-state" role="alert">
            <p>{error}</p>
            <button type="button" className="btn btn-primary" onClick={() => fetchPage(1, true)}>
              Try again
            </button>
          </div>
        )}
        {!loading && !error && posts.length === 0 && (
          <div className="card empty-state">
            <h3>No posts yet</h3>
            <p>Be the first to share a thought or photo with Mini Social.</p>
          </div>
        )}
        <div className="post-list">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onUpdated={upsertPost} />
          ))}
        </div>
        {hasMore && !loading && (
          <div className="load-more">
            <button
              type="button"
              className="btn btn-primary"
              disabled={loadingMore}
              onClick={() => fetchPage(page + 1, false)}
            >
              {loadingMore ? 'Loading…' : 'Load More'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

export default FeedPage;
