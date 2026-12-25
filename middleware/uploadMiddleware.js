
const multer = require('multer');
const path = require('path');

// Configure where uploaded files are stored
const storage = multer.diskStorage({

    destination: function(req, file, cb) {
        cb(null, path.join(__dirname, '..', 'uploads'));
    },

    filename: function(req, file, cb) {
        const uniqueName = Date.now() +
            '-' +
            Math.round(Math.random() * 1E9) +
            path.extname(file.originalname);

        cb(null, uniqueName);
    }
});

// Allow only PDF, Word and PowerPoint documents
function fileFilter(req, file, cb) {

    const allowedExtensions = [
        '.pdf',
        '.doc',
        '.docx',
        '.ppt',
        '.pptx'
    ];

    const allowedMimeTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    ];

    const extension = path.extname(file.originalname).toLowerCase();

    if (
        allowedExtensions.includes(extension) &&
        allowedMimeTypes.includes(file.mimetype)
    ) {
        cb(null, true);
    } else {
        const error = new Error('Only PDF, DOC, DOCX, PPT and PPTX files are allowed');
        error.status = 400;
        cb(error);
    }
}

// Configure Multer
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024
    }
});

module.exports = upload;
