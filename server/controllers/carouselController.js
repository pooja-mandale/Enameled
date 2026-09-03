const Carousel = require('../models/Carousel');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

exports.getCarousels = catchAsync(async (req, res, next) => {
    const carousels = await Carousel.find({ active: { $ne: false } }).sort('order createdAt');
    
    res.status(200).json({
        status: 'success',
        results: carousels.length,
        data: {
            carousels
        }
    });
});

exports.createCarousel = catchAsync(async (req, res, next) => {
    let colors = req.body.colors;
    if (typeof colors === 'string') {
        colors = colors.split(',').map(c => c.trim()).filter(Boolean);
    }

    const carouselData = {
        title: req.body.title,
        subtitle: req.body.subtitle,
        target: req.body.target,
        buttonText: req.body.buttonText || 'View More',
        colors: colors && colors.length ? colors : ['#FF5F6D', '#FFC371'],
        order: req.body.order !== undefined ? Number(req.body.order) : 0,
        id: req.body.id || undefined
    };

    if (req.file) {
        carouselData.image = `/uploads/${req.file.filename}`;
    } else if (req.body.image) {
        carouselData.image = req.body.image;
    }

    const newCarousel = await Carousel.create(carouselData);

    res.status(201).json({
        status: 'success',
        data: {
            carousel: newCarousel
        }
    });
});

exports.updateCarousel = catchAsync(async (req, res, next) => {
    let carousel = await Carousel.findById(req.params.id);
    if (!carousel) {
        return next(new AppError('No carousel item found with that ID', 404));
    }

    let colors = req.body.colors;
    if (typeof colors === 'string') {
        colors = colors.split(',').map(c => c.trim()).filter(Boolean);
    }

    const updateData = {};
    if (req.body.title !== undefined) updateData.title = req.body.title;
    if (req.body.subtitle !== undefined) updateData.subtitle = req.body.subtitle;
    if (req.body.target !== undefined) updateData.target = req.body.target;
    if (req.body.buttonText !== undefined) updateData.buttonText = req.body.buttonText;
    if (colors !== undefined) updateData.colors = colors;
    if (req.body.order !== undefined) updateData.order = Number(req.body.order);
    if (req.body.id !== undefined) updateData.id = req.body.id;
    if (req.body.active !== undefined) updateData.active = req.body.active;

    if (req.file) {
        updateData.image = `/uploads/${req.file.filename}`;
    } else if (req.body.image) {
        updateData.image = req.body.image;
    }

    const updatedCarousel = await Carousel.findByIdAndUpdate(req.params.id, updateData, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        status: 'success',
        data: {
            carousel: updatedCarousel
        }
    });
});

exports.deleteCarousel = catchAsync(async (req, res, next) => {
    const carousel = await Carousel.findByIdAndDelete(req.params.id);
    if (!carousel) {
        return next(new AppError('No carousel item found with that ID', 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});
