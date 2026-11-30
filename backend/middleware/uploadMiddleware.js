const multer = require('multer');

// Store uploaded files in memory as Buffer for immediate processing
const storage = multer.memoryStorage();

// Validate that only PDF files are uploaded
const fileFilter = (req, file, cb) => {
  const isPdfMime = file.mimetype === 'application/pdf';
  const hasPdfExt = file.originalname.toLowerCase().endsWith('.pdf');

  if (isPdfMime || hasPdfExt) {
    cb(null, true);
  } else {
    cb(
      new Error('Invalid file type. Only PDF documents (.pdf) are permitted.'),
      false
    );
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter,
});

module.exports = upload;
