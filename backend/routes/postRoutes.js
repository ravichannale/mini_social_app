const express = require('express');
const {
  getPosts,
  getPostById,
  createPost,
  toggleLike,
  addComment
} = require('../controllers/postController');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { validateComment } = require('../middleware/validate');
const { writeLimiter } = require('../middleware/rateLimit');
const upload = require('../middleware/upload');

const router = express.Router();

router.get('/', optionalAuth, getPosts);
router.get('/:id', optionalAuth, getPostById);
router.post('/', requireAuth, writeLimiter, upload.single('image'), createPost);
router.post('/:id/like', requireAuth, writeLimiter, toggleLike);
router.post('/:id/comments', requireAuth, writeLimiter, validateComment, addComment);

module.exports = router;
