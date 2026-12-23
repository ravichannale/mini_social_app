import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { postApi } from '../services/api';
import Avatar from './Avatar';

const formatTime = (value) =>
  new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

const CommentSection = ({ post, onUpdated }) => {
  const { isAuthenticated } = useAuth();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!text.trim()) {
      setError('Comment cannot be empty.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await postApi.comment(post.id, text.trim());
      onUpdated(res.data.data.post);
      setText('');
    } catch (err) {
      setError(err.friendlyMessage || 'Could not add comment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="comments">
      {(post.comments || []).map((comment) => (
        <article key={comment._id || `${comment.username}-${comment.createdAt}`} className="comment">
          <Avatar username={comment.username} size={28} />
          <div>
            <p>
              <strong>{comment.username}</strong>
              <time dateTime={comment.createdAt}>{formatTime(comment.createdAt)}</time>
            </p>
            <p>{comment.text}</p>
          </div>
        </article>
      ))}

      {isAuthenticated ? (
        <form className="comment-form" onSubmit={handleSubmit}>
          <label htmlFor={`comment-${post.id}`} className="sr-only">
            Write a comment
          </label>
          <input
            id={`comment-${post.id}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a comment…"
            maxLength={500}
          />
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Posting…' : 'Comment'}
          </button>
        </form>
      ) : (
        <p className="muted">
          <Link to="/login">Log in</Link> to comment.
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

export default CommentSection;
