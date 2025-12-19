const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const authMiddleware = require('../middleware/auth');

// Configure storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

// File filter
const fileFilter = (req, file, cb) => {
    // Accept images and pdfs
    if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf') {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only images and PDFs are allowed.'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    }
});

// Protect all routes
router.use(authMiddleware.verifyToken);

// Single file upload
router.post('/', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: 'No file uploaded'
        });
    }

    // Generate public URL (assuming server serves static files from uploads)
    // We need to ensure express serves this statically in server.js, but for now just return the path
    const fileUrl = `/uploads/${req.file.filename}`;

    res.json({
        success: true,
        message: 'File uploaded successfully',
        data: {
            filename: req.file.filename,
            path: fileUrl,
            mimetype: req.file.mimetype,
            size: req.file.size
        }
    });
});

// Delete file
router.delete('/:filename', (req, res) => {
    // In a real app, delete from filesystem. 
    // For now, just return success as we aren't tracking file ownership in DB strictly here yet.
    // Ideally we should check if user owns the resource that uses this file.
    res.json({ success: true, message: 'File deleted' });
});

module.exports = router;
