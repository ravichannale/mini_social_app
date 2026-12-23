import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { postApi } from '../services/api';
import Avatar from './Avatar';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_BYTES = 2 * 1024 * 1024;

const CreatePost = ({ onCreated, autoFocus = false }) => {
  const { user, isAuthenticated } = useAuth();
  const { pushToast } = useToast();
  const fileRef = useRef(null);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const resetImage = () => {
    setFile(null);
    setPreview('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const onSelectImage = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError('Please choose a JPEG, PNG, GIF, or WebP image.');
      resetImage();
      return;
    }
    if (selected.size > MAX_BYTES) {
      setError('Image must be 2 MB or smaller.');
      resetImage();
      return;
    }

    setError('');
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!text.trim() && !file) {
      setError('Add some text, an image, or both before publishing.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const formData = new FormData();
      if (text.trim()) formData.append('text', text.trim());
      if (file) formData.append('image', file);
      const res = await postApi.create(formData);
      onCreated(res.data.data.post);
      setText('');
      resetImage();
      pushToast('Your post is live', 'success');
    } catch (err) {
      setError(err.friendlyMessage || 'Could not publish this post.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <section className="card composer composer-locked">
        <h2>Share something</h2>
        <p>
          <Link to="/login">Log in</Link> or <Link to="/signup">create an account</Link> to
          publish posts, like, and comment.
        </p>
      </section>
    );
  }

  return (
    <section className="card composer" id="create-post">
      <div className="composer-head">
        <Avatar username={user.username} />
        <div>
          <h2>Create Post</h2>
          <p className="muted">Post as @{user.username}</p>
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        <label htmlFor="post-text" className="sr-only">
          What&apos;s on your mind?
        </label>
        <textarea
          id="post-text"
          autoFocus={autoFocus}
          placeholder="What's on your mind?"
          value={text}
          maxLength={2000}
          onChange={(e) => setText(e.target.value)}
        />
        {preview && (
          <div className="image-preview">
            <img src={preview} alt="Selected post preview" />
            <button type="button" className="btn btn-ghost" onClick={resetImage}>
              Remove image
            </button>
          </div>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="composer-actions">
          <label className="btn btn-ghost file-btn">
            Add image
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={onSelectImage}
              hidden
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Publishing…' : 'Publish Post'}
          </button>
        </div>
      </form>
    </section>
  );
};

export default CreatePost;
