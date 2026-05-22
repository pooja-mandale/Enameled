const axios = require('axios');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

// In-memory cache for memes (use Redis in production)
let memeCache = {
    data: [],
    lastFetch: null,
    after: null // Reddit pagination token
};

const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

// Fetch memes from Reddit
const fetchMemesFromReddit = async (after = null) => {
    try {
        const url = after
            ? `https://www.reddit.com/r/memes/hot.json?limit=25&after=${after}`
            : 'https://www.reddit.com/r/memes/hot.json?limit=25';

        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'EducationManagementApp/1.0'
            }
        });

        const posts = response.data.data.children
            .filter(post => {
                // Only include image posts
                const data = post.data;
                return data.post_hint === 'image' &&
                    !data.is_video &&
                    data.url.match(/\.(jpg|jpeg|png|gif)$/i);
            })
            .map(post => ({
                id: post.data.id,
                title: post.data.title,
                imageUrl: post.data.url,
                author: post.data.author,
                upvotes: post.data.ups,
                subreddit: post.data.subreddit,
                permalink: `https://reddit.com${post.data.permalink}`,
                createdAt: new Date(post.data.created_utc * 1000)
            }));

        return {
            memes: posts,
            after: response.data.data.after
        };
    } catch (error) {
        console.error('Reddit API Error:', error.message);
        throw new Error('Failed to fetch memes from Reddit');
    }
};

// Get memes with pagination
exports.getMemes = catchAsync(async (req, res, next) => {
    const { page = 1, refresh = false } = req.query;
    const pageNum = parseInt(page);

    // Check if cache is valid and not forcing refresh
    const cacheValid = memeCache.lastFetch &&
        (Date.now() - memeCache.lastFetch < CACHE_DURATION) &&
        !refresh;

    if (!cacheValid || memeCache.data.length === 0) {
        // Fetch fresh memes
        const result = await fetchMemesFromReddit();
        memeCache = {
            data: result.memes,
            lastFetch: Date.now(),
            after: result.after
        };
    }

    // Paginate cached memes
    const itemsPerPage = 10;
    const startIndex = (pageNum - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedMemes = memeCache.data.slice(startIndex, endIndex);

    // If we're running low on cached memes, fetch more
    if (endIndex >= memeCache.data.length - 5 && memeCache.after) {
        fetchMemesFromReddit(memeCache.after)
            .then(result => {
                memeCache.data = [...memeCache.data, ...result.memes];
                memeCache.after = result.after;
            })
            .catch(err => console.error('Background fetch error:', err));
    }

    res.status(200).json({
        status: 'success',
        results: paginatedMemes.length,
        data: {
            memes: paginatedMemes,
            hasMore: endIndex < memeCache.data.length || memeCache.after !== null
        }
    });
});

// Like a meme (store in user's favorites)
exports.likeMeme = catchAsync(async (req, res, next) => {
    const { memeId } = req.params;
    const userId = req.user.id;

    // In a real app, you'd store this in a database
    // For now, just return success
    res.status(200).json({
        status: 'success',
        message: 'Meme liked successfully',
        data: {
            memeId,
            liked: true
        }
    });
});

// Get user's favorite memes
exports.getFavorites = catchAsync(async (req, res, next) => {
    // In a real app, fetch from database
    res.status(200).json({
        status: 'success',
        data: {
            favorites: []
        }
    });
});
