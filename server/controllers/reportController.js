const User = require('../models/User');
const Subject = require('../models/Subject');
const Test = require('../models/Test');
const Result = require('../models/Result');
const catchAsync = require('../utils/catchAsync');

exports.getSystemStats = catchAsync(async (req, res, next) => {
    const totalStudents = await User.countDocuments({ role: 'student' });
    const paidStudents = await User.countDocuments({ role: 'student', isPaid: true });
    const totalSubjects = await Subject.countDocuments();
    const totalTests = await Test.countDocuments();
    const totalAttempts = await Result.countDocuments();

    // 1) Revenue Stats (Assuming 499 per student)
    const totalRevenue = paidStudents * 499;
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const monthlyPaidCount = await User.countDocuments({
        role: 'student',
        isPaid: true,
        createdAt: { $gte: startOfMonth }
    });
    const monthlyRevenue = monthlyPaidCount * 499;

    // 2) Performance by Subject
    const results = await Result.find().populate({
        path: 'test',
        populate: { path: 'subject' }
    });

    const subjectStatsMap = {};
    results.forEach(res => {
        const subjectName = res.test?.subject?.name || 'Unknown';
        if (!subjectStatsMap[subjectName]) {
            subjectStatsMap[subjectName] = { total: 0, count: 0 };
        }
        subjectStatsMap[subjectName].total += (res.percentage || 0);
        subjectStatsMap[subjectName].count += 1;
    });

    const performanceBySubject = Object.keys(subjectStatsMap).map(name => ({
        name,
        average: (subjectStatsMap[name].total / subjectStatsMap[name].count).toFixed(1)
    }));

    // 3) Student Growth (Last 7 Days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const newStudentsLast7Days = await User.countDocuments({
        role: 'student',
        createdAt: { $gte: sevenDaysAgo }
    });

    // 4) Recent Activity (Last 5 test attempts)
    const recentActivity = await Result.find()
        .sort('-createdAt')
        .limit(5)
        .populate('user', 'name')
        .populate({
            path: 'test',
            select: 'title'
        });

    res.status(200).json({
        status: 'success',
        data: {
            stats: {
                totalStudents,
                paidStudents,
                totalSubjects,
                totalTests,
                totalAttempts,
                averagePerformance: performanceBySubject.length > 0
                    ? (performanceBySubject.reduce((a, b) => a + parseFloat(b.average), 0) / performanceBySubject.length).toFixed(1)
                    : "0.0",
                totalRevenue,
                monthlyRevenue,
                performanceBySubject,
                newStudentsLast7Days,
                recentActivity: recentActivity.map(act => ({
                    _id: act._id,
                    studentName: act.user?.name || 'Unknown',
                    testTitle: act.test?.title || 'Unknown',
                    score: act.score,
                    percentage: act.percentage,
                    time: act.createdAt
                }))
            }
        }
    });
});
