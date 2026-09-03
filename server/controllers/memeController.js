const axios = require('axios');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

// In-memory cache for memes
let memeCache = {
    data: [],
    lastFetch: null,
    after: null
};

const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

const FALLBACK_MEMES = [
    {
        id: 'fb1',
        title: 'When your code works on the first try',
        imageUrl: 'https://i.imgflip.com/1g8my4.jpg',
        author: 'StudentHub',
        upvotes: 1250,
        subreddit: 'wholesomememes',
        permalink: 'https://reddit.com',
        createdAt: new Date()
    },
    {
        id: 'fb2',
        title: 'Me studying 5 minutes before the exam',
        imageUrl: 'https://i.imgflip.com/26am.jpg',
        author: 'StudyPro',
        upvotes: 980,
        subreddit: 'study',
        permalink: 'https://reddit.com',
        createdAt: new Date()
    },
    {
        id: 'fb3',
        title: 'Brain: You need sleep. Me: 1 more chapter!',
        imageUrl: 'https://i.imgflip.com/1ur9b0.jpg',
        author: 'NightOwl',
        upvotes: 1430,
        subreddit: 'memes',
        permalink: 'https://reddit.com',
        createdAt: new Date()
    }
];

// Fetch memes from Meme API with Reddit fallback & static fallback
const fetchMemesFromApi = async () => {
    // Primary source: Meme API (reliable, fast, no rate-limit 403 blocks)
    try {
        const response = await axios.get('https://meme-api.com/gimme/memes/50', {
            timeout: 5000
        });

        if (response.data && Array.isArray(response.data.memes) && response.data.memes.length > 0) {
            const posts = response.data.memes
                .filter(m => !m.nsfw && m.url && m.url.match(/\.(jpg|jpeg|png|gif)$/i))
                .map((m, idx) => ({
                    id: m.postLink ? m.postLink.split('/').pop() || `m_${idx}` : `m_${idx}`,
                    title: m.title || 'Student Meme',
                    imageUrl: m.url,
                    author: m.author || 'RedditUser',
                    upvotes: m.ups || 100,
                    subreddit: m.subreddit || 'memes',
                    permalink: m.postLink || 'https://reddit.com',
                    createdAt: new Date()
                }));

            if (posts.length > 0) {
                return { memes: posts, after: null };
            }
        }
    } catch (e) {
        console.warn('Meme-API fetch failed, trying Reddit directly...', e.message);
    }

    // Secondary source: Reddit direct API with browser User-Agent
    try {
        const url = 'https://www.reddit.com/r/memes/hot.json?limit=25';
        const response = await axios.get(url, {
            timeout: 5000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });

        const posts = response.data.data.children
            .filter(post => {
                const d = post.data;
                return d.post_hint === 'image' && !d.is_video && d.url.match(/\.(jpg|jpeg|png|gif)$/i);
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

        if (posts.length > 0) {
            return { memes: posts, after: response.data.data.after };
        }
    } catch (e) {
        console.warn('Reddit direct API failed, using fallback memes...', e.message);
    }

    // Ultimate fallback: Curated fallback memes (never throws 500 Error)
    return { memes: FALLBACK_MEMES, after: null };
};

const Meme = require('../models/Meme');
const path = require('path');
const fs = require('fs');

// Get memes with pagination
exports.getMemes = catchAsync(async (req, res, next) => {
    const { page = 1, refresh = false } = req.query;
    const pageNum = parseInt(page);

    // Fetch custom admin memes from DB
    const dbMemes = await Meme.find().sort('-createdAt');
    const formattedDbMemes = dbMemes.map(m => ({
        id: m._id.toString(),
        _id: m._id.toString(),
        title: m.title,
        imageUrl: m.url.startsWith('http') ? m.url : `${req.protocol}://${req.get('host')}/${m.url.replace(/^\//, '')}`,
        author: 'Admin',
        upvotes: typeof m.likes === 'number' ? m.likes : (Array.isArray(m.likedBy) ? m.likedBy.length : 0),
        likes: typeof m.likes === 'number' ? m.likes : (Array.isArray(m.likedBy) ? m.likedBy.length : 0),
        subreddit: m.category || 'General',
        permalink: '',
        createdAt: m.createdAt
    }));

    // Check if cache is valid and not forcing refresh
    const cacheValid = memeCache.lastFetch &&
        (Date.now() - memeCache.lastFetch < CACHE_DURATION) &&
        !refresh;

    if (!cacheValid || memeCache.data.length === 0) {
        const result = await fetchMemesFromApi();
        memeCache = {
            data: result.memes,
            lastFetch: Date.now(),
            after: result.after
        };
    }

    const combinedMemes = [...formattedDbMemes, ...memeCache.data];

    // Paginate cached memes
    const itemsPerPage = 10;
    const startIndex = (pageNum - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedMemes = combinedMemes.slice(startIndex, endIndex);

    res.status(200).json({
        status: 'success',
        results: paginatedMemes.length,
        data: {
            memes: paginatedMemes,
            hasMore: endIndex < combinedMemes.length || memeCache.after !== null
        }
    });
});

// Like a meme (store in user's favorites)
exports.likeMeme = catchAsync(async (req, res, next) => {
    const { memeId } = req.params;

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
    res.status(200).json({
        status: 'success',
        data: {
            favorites: []
        }
    });
});

exports.createMeme = catchAsync(async (req, res, next) => {
    let imageUrl = req.body.url || req.body.imageUrl;
    let publicId = null;

    if (req.file) {
        imageUrl = `uploads/${req.file.filename}`;
        publicId = req.file.filename;
    } else if (req.files && req.files.length > 0) {
        imageUrl = `uploads/${req.files[0].filename}`;
        publicId = req.files[0].filename;
    } else if (typeof req.body.file === 'string' && req.body.file.trim().length > 0) {
        imageUrl = req.body.file;
    } else if (typeof req.body.image === 'string' && req.body.image.trim().length > 0) {
        imageUrl = req.body.image;
    } else if (req.body.file && typeof req.body.file === 'object' && req.body.file.uri) {
        imageUrl = req.body.file.uri;
    }

    if (!imageUrl) {
        return next(new AppError('Please provide an image file or URL for the meme!', 400));
    }

    const newMeme = await Meme.create({
        title: req.body.title || 'Custom Admin Meme',
        url: imageUrl,
        publicId,
        caption: req.body.caption || '',
        category: req.body.category || req.body.type || 'General',
        createdBy: req.user ? req.user.id : null
    });

    res.status(201).json({
        status: 'success',
        data: {
            meme: newMeme
        }
    });
});

exports.deleteMeme = catchAsync(async (req, res, next) => {
    const meme = await Meme.findById(req.params.id);

    if (meme) {
        if (meme.publicId) {
            const filePath = path.join('uploads', meme.publicId);
            if (fs.existsSync(filePath)) {
                fs.unlink(filePath, (err) => {
                    if (err) console.error("Failed to delete meme file:", err);
                });
            }
        }
        await Meme.findByIdAndDelete(req.params.id);
    }

    res.status(200).json({
        status: 'success',
        message: 'Meme deleted successfully',
        data: null
    });
});
