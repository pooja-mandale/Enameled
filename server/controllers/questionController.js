const PYQ = require('../models/PYQ');
const MCQ = require('../models/MCQ');
const NCERT = require('../models/NCERT');
const Question = require('../models/Question');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

// Process multipart uploaded files if present and store clean relative paths (uploads/filename)
const processUploadedFiles = (req) => {
    if (req && req.files && Array.isArray(req.files)) {
        req.files.forEach(file => {
            const filename = file.filename || file.path.split(/[\/\\]/).pop();
            const relativePath = `uploads/${filename}`;
            if (file.fieldname === 'questionImage' || file.fieldname === 'image') {
                req.body.questionImage = relativePath;
            } else if (file.fieldname === 'explanationImage') {
                req.body.explanationImage = relativePath;
            }
        });
    }
};

// Helper to normalize question objects in responses
const formatQuestionsResponse = (docs) => {
    return docs.map(doc => {
        const obj = doc.toObject ? doc.toObject() : doc;
        const topExplImg = obj.explanationImage || '';
        const topQuestImg = obj.questionImage || obj.image || '';

        if (!obj.questions || obj.questions.length === 0) {
            if (obj.question || obj.text) {
                obj.questions = [{
                    _id: obj._id,
                    question: obj.question || obj.text,
                    text: obj.text || obj.question,
                    answer: obj.answer || obj.correctAnswer,
                    correctAnswer: obj.correctAnswer || obj.answer,
                    options: obj.options || [],
                    explanation: obj.explanation || '',
                    explanationImage: topExplImg,
                    questionImage: topQuestImg
                }];
            }
        } else {
            // Ensure every inner subdocument question has explanationImage & questionImage inherited from doc if missing
            obj.questions = obj.questions.map(q => ({
                ...q,
                explanationImage: q.explanationImage || topExplImg,
                questionImage: q.questionImage || q.image || topQuestImg
            }));
        }
        return obj;
    });
};

// Generic Helper Functions
const createQuestionGeneric = async (Model, chapterId, reqOrBody) => {
    let body = {};
    if (reqOrBody) {
        if (reqOrBody.body) {
            processUploadedFiles(reqOrBody);
            body = reqOrBody.body;
        } else {
            body = reqOrBody;
        }
    }

    let options = body.options;
    if (typeof options === 'string') {
        try { options = JSON.parse(options); } catch (e) {}
    }

    const questionText = body.question || body.text || '';
    const answerText = body.answer || body.correctAnswer || '';
    const explImg = body.explanationImage || '';
    const questImg = body.questionImage || body.image || '';

    const newDoc = await Model.create({
        chapter: chapterId,
        title: body.title || 'Question Item',
        question: questionText,
        text: questionText,
        answer: answerText,
        correctAnswer: answerText,
        options: Array.isArray(options) ? options : [],
        explanation: body.explanation || '',
        explanationImage: explImg,
        questionImage: questImg,
        questions: [{
            question: questionText,
            text: questionText,
            answer: answerText,
            correctAnswer: answerText,
            options: Array.isArray(options) ? options : [],
            explanation: body.explanation || '',
            explanationImage: explImg,
            questionImage: questImg
        }]
    });

    return newDoc;
};

const updateQuestionGeneric = async (Model, id, reqOrBody) => {
    let body = {};
    if (reqOrBody) {
        if (reqOrBody.body) {
            processUploadedFiles(reqOrBody);
            body = reqOrBody.body;
        } else {
            body = reqOrBody;
        }
    }

    if (body.options && typeof body.options === 'string') {
        try { body.options = JSON.parse(body.options); } catch (e) {}
    }

    const explImg = body.explanationImage !== undefined ? body.explanationImage : undefined;
    const questImg = body.questionImage !== undefined ? body.questionImage : undefined;

    // 1. Try updating top-level document
    let doc = await Model.findById(id);
    if (doc) {
        if (body.questions && Array.isArray(body.questions)) {
            doc.questions = body.questions;
        } else {
            if (body.question || body.text) {
                doc.question = body.question || body.text;
                doc.text = body.text || body.question;
            }
            if (body.answer || body.correctAnswer) {
                doc.answer = body.answer || body.correctAnswer;
                doc.correctAnswer = body.correctAnswer || body.answer;
            }
            if (body.options) doc.options = body.options;
            if (body.explanation !== undefined) doc.explanation = body.explanation;
            if (explImg !== undefined) doc.explanationImage = explImg;
            if (questImg !== undefined) doc.questionImage = questImg;
        }
        await doc.save();
        return doc;
    }

    // 2. Try updating subdocument inside questions array
    const questionText = body.question || body.text;
    const answerText = body.answer || body.correctAnswer;
    const updateObj = {};
    if (questionText) {
        updateObj["questions.$.question"] = questionText;
        updateObj["questions.$.text"] = questionText;
    }
    if (answerText) {
        updateObj["questions.$.answer"] = answerText;
        updateObj["questions.$.correctAnswer"] = answerText;
    }
    if (body.options) updateObj["questions.$.options"] = body.options;
    if (body.explanation !== undefined) updateObj["questions.$.explanation"] = body.explanation;
    if (explImg !== undefined) updateObj["questions.$.explanationImage"] = explImg;
    if (questImg !== undefined) updateObj["questions.$.questionImage"] = questImg;

    doc = await Model.findOneAndUpdate(
        { "questions._id": id },
        { $set: updateObj },
        { new: true }
    );

    if (doc) return doc;

    // 3. Fallback to Standalone Question model
    doc = await Question.findByIdAndUpdate(id, body, { new: true });
    return doc;
};

const deleteQuestionGeneric = async (Model, id) => {
    // 1. Try deleting top-level document by _id
    let doc = await Model.findByIdAndDelete(id);
    if (doc) return doc;

    // 2. Try pulling subdocument from questions array
    doc = await Model.findOneAndUpdate(
        { "questions._id": id },
        { $pull: { questions: { _id: id } } },
        { new: true }
    );
    if (doc) return doc;

    // 3. Check across all models (PYQ, MCQ, NCERT, Question)
    for (const M of [PYQ, MCQ, NCERT]) {
        doc = await M.findByIdAndDelete(id);
        if (doc) return doc;
        doc = await M.findOneAndUpdate(
            { "questions._id": id },
            { $pull: { questions: { _id: id } } },
            { new: true }
        );
        if (doc) return doc;
    }

    // 4. Standalone Question
    doc = await Question.findByIdAndDelete(id);
    return doc;
};

// --- PYQ CONTROLLERS ---
exports.getPYQsByChapter = catchAsync(async (req, res) => {
    const pyqs = await PYQ.find({ chapter: req.params.chapterId });
    res.status(200).json({ status: 'success', results: pyqs.length, data: { pyqs: formatQuestionsResponse(pyqs) } });
});

exports.createPYQ = catchAsync(async (req, res) => {
    const newPYQ = await createQuestionGeneric(PYQ, req.params.chapterId, req);
    res.status(201).json({ status: 'success', data: { pyq: newPYQ } });
});

exports.updatePYQ = catchAsync(async (req, res) => {
    const updated = await updateQuestionGeneric(PYQ, req.params.id, req);
    res.status(200).json({ status: 'success', data: { pyq: updated } });
});

exports.deletePYQ = catchAsync(async (req, res) => {
    await deleteQuestionGeneric(PYQ, req.params.id);
    res.status(200).json({ status: 'success', data: null });
});

// --- MCQ CONTROLLERS ---
exports.getMCQsByChapter = catchAsync(async (req, res) => {
    const mcqs = await MCQ.find({ chapter: req.params.chapterId });
    res.status(200).json({ status: 'success', results: mcqs.length, data: { mcqs: formatQuestionsResponse(mcqs) } });
});

exports.createMCQ = catchAsync(async (req, res) => {
    const newMCQ = await createQuestionGeneric(MCQ, req.params.chapterId, req);
    res.status(201).json({ status: 'success', data: { mcq: newMCQ } });
});

exports.updateMCQ = catchAsync(async (req, res) => {
    const updated = await updateQuestionGeneric(MCQ, req.params.id, req);
    res.status(200).json({ status: 'success', data: { mcq: updated } });
});

exports.deleteMCQ = catchAsync(async (req, res) => {
    await deleteQuestionGeneric(MCQ, req.params.id);
    res.status(200).json({ status: 'success', data: null });
});

// --- NCERT CONTROLLERS ---
exports.getNCERTByChapter = catchAsync(async (req, res) => {
    const ncert = await NCERT.find({ chapter: req.params.chapterId });
    res.status(200).json({ status: 'success', results: ncert.length, data: { ncert: formatQuestionsResponse(ncert) } });
});

exports.createNCERT = catchAsync(async (req, res) => {
    const newNCERT = await createQuestionGeneric(NCERT, req.params.chapterId, req);
    res.status(201).json({ status: 'success', data: { ncert: newNCERT } });
});

exports.updateNCERT = catchAsync(async (req, res) => {
    const updated = await updateQuestionGeneric(NCERT, req.params.id, req);
    res.status(200).json({ status: 'success', data: { ncert: updated } });
});

exports.deleteNCERT = catchAsync(async (req, res) => {
    await deleteQuestionGeneric(NCERT, req.params.id);
    res.status(200).json({ status: 'success', data: null });
});

// --- MANUAL / UNIFIED QUESTIONS ---
exports.updateManualQuestion = catchAsync(async (req, res) => {
    const { questionId, type } = req.body || {};
    let Model = PYQ;
    if (type?.toLowerCase() === 'mcq') Model = MCQ;
    else if (type?.toLowerCase() === 'ncert') Model = NCERT;

    const updated = await updateQuestionGeneric(Model, questionId || req.body?.id, req);
    res.status(200).json({ status: 'success', data: { question: updated } });
});

exports.deleteManualQuestion = catchAsync(async (req, res) => {
    const { questionId, type } = req.query || {};
    let Model = PYQ;
    if (type?.toLowerCase() === 'mcq') Model = MCQ;
    else if (type?.toLowerCase() === 'ncert') Model = NCERT;

    await deleteQuestionGeneric(Model, questionId || req.query?.id);
    res.status(200).json({ status: 'success', data: null });
});
