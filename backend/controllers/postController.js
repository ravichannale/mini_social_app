const mongoose = require('mongoose');
const Post = require('../models/Post');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { sanitizeString } = require('../middleware/validate');
const { validateImageFile, persistImage } = require('../utils/imageStorage');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const shapePost = (post, currentUserId) => {
  const obj = post.toObject ? post.toObject() : post;
  const likes = obj.likes || [];
  const comments = obj.comments || [];
  return {
    id: obj._id.toString(),
    authorId: obj.authorId.toString(),
    username: obj.username,
    text: obj.text || '',
    imageUrl: obj.imageUrl || '',
    likes,
    comments,
    likeCount: likes.length,
    commentCount: comments.length,
    likedByMe: currentUserId
      ? likes.some((like) => like.userId.toString() === currentUserId)
      : false,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt
  };
};

exports.getPosts = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 20);
  const search = sanitizeString(req.query.search || '');

  const filter = {};
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ text: regex }, { username: regex }];
  }

  const skip = (page - 1) * limit;
  const [posts, total] = await Promise.all([
    Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Post.countDocuments(filter)
  ]);

  const currentUserId = req.user?.id;
  return success(res, 200, 'Posts retrieved', {
    posts: posts.map((p) => shapePost(p, currentUserId)),
    pagination: {
      page,
      limit,
      total,
      hasMore: skip + posts.length < total
    }
  });
});

exports.getPostById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: 'Invalid post id.' });
  }

  const post = await Post.findById(id);
  if (!post) {
    return res.status(404).json({ success: false, message: 'Post not found.' });
  }

  return success(res, 200, 'Post retrieved', { post: shapePost(post, req.user?.id) });
});

exports.createPost = asyncHandler(async (req, res) => {
  const text = sanitizeString(req.body.text || '');
  const file = req.file;

  if (!text && !file) {
    return res.status(400).json({
      success: false,
      message: 'Post must include text, an image, or both.'
    });
  }

  if (text.length > 2000) {
    return res.status(400).json({
      success: false,
      message: 'Post text cannot exceed 2000 characters.'
    });
  }

  const imageCheck = validateImageFile(file);
  if (!imageCheck.ok) {
    return res.status(400).json({ success: false, message: imageCheck.message });
  }

  const imageUrl = file ? await persistImage(file) : '';

  const post = await Post.create({
    authorId: req.user.id,
    username: req.user.username,
    text,
    imageUrl
  });

  return success(res, 201, 'Post published', { post: shapePost(post, req.user.id) });
});

/**
 * Toggle like with an atomic query so the same user cannot insert two likes
 * even if two requests arrive at the same time.
 */
exports.toggleLike = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: 'Invalid post id.' });
  }

  const existing = await Post.findById(id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Post not found.' });
  }

  const alreadyLiked = existing.likes.some((like) => like.userId.toString() === req.user.id);

  let post;
  if (alreadyLiked) {
    post = await Post.findByIdAndUpdate(
      id,
      { $pull: { likes: { userId: req.user.id } } },
      { new: true }
    );
  } else {
    post = await Post.findOneAndUpdate(
      { _id: id, 'likes.userId': { $ne: req.user.id } },
      { $push: { likes: { userId: req.user.id, username: req.user.username } } },
      { new: true }
    );
    // If a concurrent request already added the like, re-read the document.
    if (!post) {
      post = await Post.findById(id);
    }
  }

  return success(res, 200, alreadyLiked ? 'Post unliked' : 'Post liked', {
    post: shapePost(post, req.user.id)
  });
});

exports.addComment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: 'Invalid post id.' });
  }

  const post = await Post.findByIdAndUpdate(
    id,
    {
      $push: {
        comments: {
          userId: req.user.id,
          username: req.user.username,
          text: req.body.text,
          createdAt: new Date()
        }
      }
    },
    { new: true }
  );

  if (!post) {
    return res.status(404).json({ success: false, message: 'Post not found.' });
  }

  return success(res, 201, 'Comment added', { post: shapePost(post, req.user.id) });
});
