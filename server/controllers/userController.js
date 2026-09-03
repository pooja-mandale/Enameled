const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const { uploadToCloudinary } = require('../utils/cloudinary');

exports.getAllUsers = catchAsync(async (req, res, next) => {
    const users = await User.find({ role: 'student' }); // Only fetch students for now

    res.status(200).json({
        status: 'success',
        results: users.length,
        data: {
            users
        }
    });
});

exports.updateUser = catchAsync(async (req, res, next) => {
    // Filtered body to allow only specific updates
    const filteredBody = {
        isPaid: req.body.isPaid,
        name: req.body.name,
        email: req.body.email,
        avatar: req.body.avatar
    };

    const user = await User.findByIdAndUpdate(req.params.id, filteredBody, {
        new: true,
        runValidators: true
    });

    if (!user) {
        return next(new AppError('No user found with that ID', 404));
    }

    res.status(200).json({
        status: 'success',
        data: {
            user
        }
    });
});

exports.updateMe = catchAsync(async (req, res, next) => {
    // 1) Create error if user POSTs password data
    if (req.body.password || req.body.passwordConfirm) {
        return next(new AppError('This route is not for password updates.', 400));
    }

    // 2) Filtered out unwanted fields names that are not allowed to be updated
    const filteredBody = {};
    if (req.body.name) filteredBody.name = req.body.name;
    if (req.body.email) filteredBody.email = req.body.email;

    // 3) Handle Avatar upload to Cloudinary if file exists
    if (req.file) {
        const result = await uploadToCloudinary(req.file.buffer, 'edumanagement/avatars');
        filteredBody.avatar = result.secure_url;
    }

    // 4) Update user document
    const updatedUser = await User.findByIdAndUpdate(req.user.id, filteredBody, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        status: 'success',
        data: {
            user: updatedUser
        }
    });
});

exports.deleteUser = catchAsync(async (req, res, next) => {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
        return next(new AppError('No user found with that ID', 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});

// --- ATTENDANCE & STREAKS ---

const Question = require('../models/Question');

exports.getAttendanceQuestions = catchAsync(async (req, res, next) => {
    // Fetch 10 random questions
    const questions = await Question.aggregate([
        { $sample: { size: 10 } }
    ]);

    res.status(200).json({
        status: 'success',
        results: questions.length,
        data: {
            questions
        }
    });
});

exports.markAttendance = catchAsync(async (req, res, next) => {
    const user = await User.findById(req.user.id);

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Check if attendance already marked today
    if (user.lastAttendanceDate) {
        const lastDate = new Date(user.lastAttendanceDate.getFullYear(), user.lastAttendanceDate.getMonth(), user.lastAttendanceDate.getDate());
        if (lastDate.getTime() === today.getTime()) {
            return next(new AppError('Attendance already marked for today', 400));
        }
    }

    // Update streak logic
    let newStreak = 1;
    if (user.lastAttendanceDate) {
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const lastDate = new Date(user.lastAttendanceDate.getFullYear(), user.lastAttendanceDate.getMonth(), user.lastAttendanceDate.getDate());

        if (lastDate.getTime() === yesterday.getTime()) {
            newStreak = user.streak + 1;
        }
    }

    user.streak = newStreak;
    user.lastAttendanceDate = now;
    user.attendanceHistory.push(now);

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
        status: 'success',
        data: {
            streak: user.streak,
            message: 'Attendance marked successfully'
        }
    });
});

// --- USER ACTIVITY & PROGRESS ---

const Subject = require('../models/Subject');
const Chapter = require('../models/Chapter');

exports.getUserActivity = catchAsync(async (req, res, next) => {
    const currentUserId = (req.user._id || req.user.id).toString();
    const paramId = req.params.id;

    let targetUserId;
    if (!paramId || paramId === 'me' || paramId === currentUserId) {
        targetUserId = currentUserId;
    } else {
        if (req.user.role !== 'admin') {
            return next(new AppError('You do not have permission to perform this action', 403));
        }
        targetUserId = paramId;
    }

    const user = await User.findById(targetUserId);
    if (!user) {
        return next(new AppError('User not found', 404));
    }

    const subjects = await Subject.find();
    const chapters = await Chapter.find();

    const colors = ['#FF7A00', '#2196F3', '#4CAF50', '#9C27B0', '#E91E63', '#00BCD4'];
    const icons = ['book-open-variant', 'atom', 'calculator', 'flask-outline', 'dna', 'school'];

    // 1. Calculate solved questions today
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const solvedQuestionsList = user.solvedQuestions || [];
    const questionsSolvedToday = solvedQuestionsList.filter(sq => {
        const d = new Date(sq.solvedAt);
        d.setHours(0, 0, 0, 0);
        return d.getTime() === today.getTime();
    }).length;

    // 2. Count chapters touched today
    const uniqueChaptersToday = new Set(
        solvedQuestionsList
            .filter(sq => {
                const d = new Date(sq.solvedAt);
                d.setHours(0, 0, 0, 0);
                return d.getTime() === today.getTime() && sq.chapterId;
            })
            .map(sq => sq.chapterId)
    ).size;

    // 3. Map subject and chapter progress dynamically
    const subjectProgress = subjects.map((sub, sIdx) => {
        const subChapters = chapters.filter(c => c.subject && c.subject.toString() === sub._id.toString());
        let totalSubjectSolved = 0;
        let totalSubjectChaptersCompleted = 0;

        const mappedChapters = subChapters.map(ch => {
            const chIdStr = ch._id.toString();
            // Count solved questions for this chapter
            const chSolvedCount = solvedQuestionsList.filter(sq => sq.chapterId && sq.chapterId.toString() === chIdStr).length;
            totalSubjectSolved += chSolvedCount;

            // Compute chapter completion percentage (default 10 questions per practice unit or saved index)
            const savedIdx = user.questionProgress ? (user.questionProgress.get(chIdStr) || 0) : 0;
            const progressVal = Math.min(1, Math.max(chSolvedCount > 0 ? 0.3 : 0, chSolvedCount / 10, savedIdx / 10));

            if (progressVal >= 0.8) totalSubjectChaptersCompleted++;

            return {
                _id: ch._id,
                title: ch.title,
                progress: Math.round(progressVal * 100) / 100
            };
        });

        // Compute overall subject completion percentage
        const overallSubPercent = subChapters.length > 0
            ? Math.min(100, Math.round((totalSubjectSolved / (subChapters.length * 10)) * 100) || (mappedChapters.some(c => c.progress > 0) ? 25 : 0))
            : 0;

        return {
            id: sub._id,
            title: sub.name,
            icon: icons[sIdx % icons.length],
            color: colors[sIdx % colors.length],
            percent: overallSubPercent,
            chapters: mappedChapters
        };
    });

    // 4. Form activity history logs
    const recentLogs = (user.activityLogs || []).slice(-25).reverse().map(log => ({
        _id: log._id,
        action: log.action,
        subjectName: log.subjectName || 'General',
        chapterTitle: log.chapterTitle || 'MCQ Practice',
        timestamp: log.timestamp
    }));

    res.status(200).json({
        status: 'success',
        data: {
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isPaid: user.isPaid,
                streak: user.streak || 0,
                lastAttendanceDate: user.lastAttendanceDate,
                attendance: user.attendanceHistory || [],
                avatar: user.avatar,
                questionProgress: Object.fromEntries(user.questionProgress || new Map())
            },
            stats: {
                questionsSolvedToday,
                chaptersSolvedToday: uniqueChaptersToday,
                totalSolvedAllTime: solvedQuestionsList.length
            },
            subjectProgress,
            recentActivity: recentLogs
        }
    });
});

exports.saveProgress = catchAsync(async (req, res, next) => {
    const { chapterId, type, nextIndex, subjectId, isCorrect, questionId } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
        return next(new AppError('User not found', 404));
    }

    const now = new Date();

    // 1. Save index progress map
    if (!user.questionProgress) user.questionProgress = new Map();
    const progressKey = chapterId || type || 'general';
    if (nextIndex !== undefined) {
        user.questionProgress.set(progressKey.toString(), nextIndex);
    }

    // 2. Track solved question record
    if (!user.solvedQuestions) user.solvedQuestions = [];
    user.solvedQuestions.push({
        questionId: questionId || `${progressKey}_${now.getTime()}`,
        chapterId: chapterId ? chapterId.toString() : null,
        subjectId: subjectId ? subjectId.toString() : null,
        isCorrect: isCorrect !== undefined ? Boolean(isCorrect) : true,
        solvedAt: now
    });

    // 3. Lookup chapter & subject info for detailed log name
    let subjectName = '';
    let chapterTitle = '';

    if (chapterId && chapterId !== 'daily' && chapterId !== 'practice') {
        try {
            const chapterDoc = await Chapter.findById(chapterId).populate('subject');
            if (chapterDoc) {
                chapterTitle = chapterDoc.title;
                if (chapterDoc.subject) {
                    subjectName = chapterDoc.subject.name;
                }
            }
        } catch (_) { }
    } else if (type === 'daily' || chapterId === 'daily') {
        chapterTitle = 'Daily Practice Question';
        subjectName = 'Daily Practice';
    }

    // 4. Record Activity Log entry
    if (!user.activityLogs) user.activityLogs = [];
    user.activityLogs.push({
        action: isCorrect === false ? 'Attempted MCQ' : 'Solved MCQ',
        subjectName: subjectName || 'Subject Practice',
        chapterTitle: chapterTitle || type || 'General Practice',
        timestamp: now
    });

    // Cap activity logs to latest 200 items to keep DB document size lean
    if (user.activityLogs.length > 200) {
        user.activityLogs = user.activityLogs.slice(-200);
    }

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
        status: 'success',
        message: 'Progress saved successfully',
        data: {
            questionsSolvedTotal: user.solvedQuestions.length
        }
    });
});

exports.updateFcmToken = catchAsync(async (req, res, next) => {
    const { fcmToken } = req.body;
    if (fcmToken) {
        await User.findByIdAndUpdate(req.user.id, { fcmToken });
    }
    res.status(200).json({
        status: 'success',
        message: 'FCM token updated successfully'
    });
});

exports.triggerStreakReminder = catchAsync(async (req, res, next) => {
    res.status(200).json({
        status: 'success',
        message: 'Streak reminder triggered'
    });
});

