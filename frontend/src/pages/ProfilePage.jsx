import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import { postApi } from '../services/api';

const ProfilePage = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    postApi
      .list({ search: user.username, limit: 20 })
      .then((res) => {
        if (!cancelled) {
          setPosts(res.data.data.posts.filter((p) => p.username === user.username));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user.username]);

  const upsertPost = (updated) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  return (
    <div className="feed-layout">
      <section className="card profile-hero">
        <Avatar username={user.username} size={72} />
        <div>
          <h1>{user.username}</h1>
          <p className="muted">{user.email}</p>
        </div>
      </section>
      <h2 className="section-title">Your posts</h2>
      {loading && <p>Loading your posts…</p>}
      {!loading && posts.length === 0 && (
        <div className="card empty-state">
          <p>You have not published anything yet.</p>
        </div>
      )}
      {posts.map((post) => (
        <PostCard key={post.id} post={post} onUpdated={upsertPost} />
      ))}
    </div>
  );
};

export default ProfilePage;
