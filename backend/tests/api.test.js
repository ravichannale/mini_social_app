const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const Post = require('../models/Post');

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

const signup = (overrides = {}) =>
  request(app)
    .post('/api/auth/signup')
    .send({
      username: 'alice',
      email: 'alice@example.com',
      password: 'Password1',
      confirmPassword: 'Password1',
      ...overrides
    });

const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

describe('Mini Social API', () => {
  describe('health', () => {
    it('returns ok', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('authentication', () => {
    it('1. signs up successfully', async () => {
      const res = await signup();
      expect(res.status).toBe(201);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.username).toBe('alice');
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('2. rejects duplicate email and username', async () => {
      await signup();
      const emailDup = await signup({ username: 'alice2' });
      expect(emailDup.status).toBe(409);

      const userDup = await signup({ email: 'other@example.com' });
      expect(userDup.status).toBe(409);
    });

    it('3. logs in successfully', async () => {
      await signup();
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'alice@example.com', password: 'Password1' });
      expect(res.status).toBe(200);
      expect(res.body.data.token).toBeTruthy();
    });

    it('4. rejects invalid login credentials', async () => {
      await signup();
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'alice@example.com', password: 'wrongpass' });
      expect(res.status).toBe(401);
    });

    it('5. rejects unauthorized requests', async () => {
      const me = await request(app).get('/api/auth/me');
      expect(me.status).toBe(401);

      const post = await request(app).post('/api/posts').send({ text: 'hello' });
      expect(post.status).toBe(401);
    });

    it('never stores a plain-text password', async () => {
      await signup();
      const user = await User.findOne({ email: 'alice@example.com' }).select('+passwordHash');
      expect(user.passwordHash).not.toBe('Password1');
      expect(user.passwordHash.startsWith('$2')).toBe(true);
    });
  });

  describe('posts', () => {
    let token;

    beforeEach(async () => {
      const res = await signup();
      token = res.body.data.token;
    });

    it('6. creates a text-only post', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set(authHeader(token))
        .field('text', 'Hello Mini Social');
      expect(res.status).toBe(201);
      expect(res.body.data.post.text).toBe('Hello Mini Social');
      expect(res.body.data.post.imageUrl).toBe('');
    });

    it('7. creates an image-only post', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set(authHeader(token))
        .attach('image', PNG_1X1, { filename: 'dot.png', contentType: 'image/png' });
      expect(res.status).toBe(201);
      expect(res.body.data.post.text).toBe('');
      expect(res.body.data.post.imageUrl).toMatch(/^data:image\/png;base64,/);
    });

    it('8. creates a text and image post', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set(authHeader(token))
        .field('text', 'Photo day')
        .attach('image', PNG_1X1, { filename: 'dot.png', contentType: 'image/png' });
      expect(res.status).toBe(201);
      expect(res.body.data.post.text).toBe('Photo day');
      expect(res.body.data.post.imageUrl).toBeTruthy();
    });

    it('9. rejects an empty post', async () => {
      const res = await request(app).post('/api/posts').set(authHeader(token)).send({});
      expect(res.status).toBe(400);
    });

    it('10. rejects an invalid image', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set(authHeader(token))
        .attach('image', Buffer.from('not-an-image'), {
          filename: 'notes.txt',
          contentType: 'text/plain'
        });
      expect(res.status).toBe(400);
    });

    it('11. retrieves the public feed without auth', async () => {
      await request(app)
        .post('/api/posts')
        .set(authHeader(token))
        .field('text', 'Public post');
      const res = await request(app).get('/api/posts');
      expect(res.status).toBe(200);
      expect(res.body.data.posts.length).toBe(1);
      expect(res.body.data.posts[0].username).toBe('alice');
    });

    it('12. paginates without duplicates', async () => {
      for (let i = 0; i < 5; i += 1) {
        await request(app)
          .post('/api/posts')
          .set(authHeader(token))
          .field('text', `Post ${i}`);
      }

      const page1 = await request(app).get('/api/posts').query({ page: 1, limit: 2 });
      const page2 = await request(app).get('/api/posts').query({ page: 2, limit: 2 });
      expect(page1.body.data.posts).toHaveLength(2);
      expect(page2.body.data.posts).toHaveLength(2);
      expect(page1.body.data.pagination.hasMore).toBe(true);

      const ids = [
        ...page1.body.data.posts.map((p) => p.id),
        ...page2.body.data.posts.map((p) => p.id)
      ];
      expect(new Set(ids).size).toBe(4);
    });

    it('20. searches posts by text and username', async () => {
      await request(app)
        .post('/api/posts')
        .set(authHeader(token))
        .field('text', 'sunset at the beach');
      await request(app)
        .post('/api/posts')
        .set(authHeader(token))
        .field('text', 'unrelated');

      const byText = await request(app).get('/api/posts').query({ search: 'sunset' });
      expect(byText.body.data.posts).toHaveLength(1);

      const byUser = await request(app).get('/api/posts').query({ search: 'alice' });
      expect(byUser.body.data.posts.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('likes and comments', () => {
    let aliceToken;
    let bobToken;
    let postId;

    beforeEach(async () => {
      const alice = await signup();
      aliceToken = alice.body.data.token;

      const bob = await signup({
        username: 'bob',
        email: 'bob@example.com'
      });
      bobToken = bob.body.data.token;

      const post = await request(app)
        .post('/api/posts')
        .set(authHeader(aliceToken))
        .field('text', 'Like me');
      postId = post.body.data.post.id;
    });

    it('13. likes a post', async () => {
      const res = await request(app)
        .post(`/api/posts/${postId}/like`)
        .set(authHeader(bobToken));
      expect(res.status).toBe(200);
      expect(res.body.data.post.likeCount).toBe(1);
      expect(res.body.data.post.likedByMe).toBe(true);
    });

    it('14. unlikes a post', async () => {
      await request(app).post(`/api/posts/${postId}/like`).set(authHeader(bobToken));
      const res = await request(app)
        .post(`/api/posts/${postId}/like`)
        .set(authHeader(bobToken));
      expect(res.body.data.post.likeCount).toBe(0);
      expect(res.body.data.post.likedByMe).toBe(false);
    });

    it('15. prevents duplicate likes from the same user', async () => {
      await request(app).post(`/api/posts/${postId}/like`).set(authHeader(bobToken));
      await request(app).post(`/api/posts/${postId}/like`).set(authHeader(bobToken));
      await request(app).post(`/api/posts/${postId}/like`).set(authHeader(bobToken));

      const stored = await Post.findById(postId);
      const bobLikes = stored.likes.filter((like) => like.username === 'bob');
      expect(bobLikes.length).toBeLessThanOrEqual(1);
    });

    it('16. creates a comment', async () => {
      const res = await request(app)
        .post(`/api/posts/${postId}/comments`)
        .set(authHeader(bobToken))
        .send({ text: 'Nice post!' });
      expect(res.status).toBe(201);
      expect(res.body.data.post.commentCount).toBe(1);
      expect(res.body.data.post.comments[0].text).toBe('Nice post!');
    });

    it('17. rejects empty comments', async () => {
      const res = await request(app)
        .post(`/api/posts/${postId}/comments`)
        .set(authHeader(bobToken))
        .send({ text: '   ' });
      expect(res.status).toBe(400);
    });

    it('18. stores like and comment usernames', async () => {
      await request(app).post(`/api/posts/${postId}/like`).set(authHeader(bobToken));
      await request(app)
        .post(`/api/posts/${postId}/comments`)
        .set(authHeader(bobToken))
        .send({ text: 'Stored names' });

      const stored = await Post.findById(postId);
      expect(stored.likes[0].username).toBe('bob');
      expect(stored.likes[0].userId).toBeTruthy();
      expect(stored.comments[0].username).toBe('bob');
      expect(stored.comments[0].userId).toBeTruthy();
      expect(stored.comments[0].createdAt).toBeTruthy();
    });

    it('19. rejects unauthorized post, like, and comment requests', async () => {
      const create = await request(app).post('/api/posts').field('text', 'nope');
      const like = await request(app).post(`/api/posts/${postId}/like`);
      const comment = await request(app)
        .post(`/api/posts/${postId}/comments`)
        .send({ text: 'nope' });

      expect(create.status).toBe(401);
      expect(like.status).toBe(401);
      expect(comment.status).toBe(401);
    });
  });
});
