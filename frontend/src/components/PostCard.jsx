import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { postApi } from '../services/api';
import Avatar from './Avatar';
import CommentSection from './CommentSection';

const formatTime = (value) =>
  new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

const PostCard = ({ post, onUpdated }) => {
  const { isAuthenticated } = useAuth();
  const { pushToast } = useToast();
  const [showComments, setShowComments] = useState(false);
  const [showLikers, setShowLikers] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);

  const handleLike = async () => {
    if (!isAuthenticated) {
      pushToast('Log in to like posts', 'info');
      return;
    }

    const previous = post;
    const optimistic = {
      ...post,
      likedByMe: !post.likedByMe,
      likeCount: post.likedByMe ? post.likeCount - 1 : post.likeCount + 1
    };
    onUpdated(optimistic);
    setLikeBusy(true);
    try {
      const res = await postApi.toggleLike(post.id);
      onUpdated(res.data.data.post);
    } catch (err) {
      onUpdated(previous);
      pushToast(err.friendlyMessage || 'Could not update like', 'error');
    } finally {
      setLikeBusy(false);
    }
  };

  return (
    <article className="card post-card">
      <header className="post-head">
        <Avatar username={post.username} />
        <div>
          <h3>{post.username}</h3>
          <time dateTime={post.createdAt}>{formatTime(post.createdAt)}</time>
        </div>
      </header>

      {post.text ? <p className="post-text">{post.text}</p> : null}

      {post.imageUrl ? (
        <img className="post-image" src={post.imageUrl} alt={`Post by ${post.username}`} />
      ) : null}

      <div className="post-meta">
        <button type="button" className="text-btn" onClick={() => setShowLikers((v) => !v)}>
          {post.likeCount} {post.likeCount === 1 ? 'like' : 'likes'}
        </button>
        <span>
          {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
        </span>
      </div>

      {showLikers && (
        <ul className="liker-list">
          {post.likes?.length ? (
            post.likes.map((like) => (
              <li key={like.userId}>{like.username}</li>
            ))
          ) : (
            <li>No likes yet</li>
          )}
        </ul>
      )}

      <div className="post-actions">
        <button
          type="button"
          className={`btn ${post.likedByMe ? 'btn-like-on' : 'btn-ghost'}`}
          onClick={handleLike}
          disabled={likeBusy}
          aria-pressed={post.likedByMe}
        >
          {post.likedByMe ? 'Liked' : 'Like'}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setShowComments((v) => !v)}
          aria-expanded={showComments}
        >
          {showComments ? 'Hide comments' : 'Comments'}
        </button>
        {!isAuthenticated && (
          <Link to="/login" className="muted small-link">
            Log in to interact
          </Link>
        )}
      </div>

      {showComments && <CommentSection post={post} onUpdated={onUpdated} />}
    </article>
  );
};

export default PostCard;
