import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from '../utils/constants.js';

function detectImageExtension(buffer) {
    if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
        return null;
    }

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return 'jpg';
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
    ) {
        return 'png';
    }

    // WEBP: "RIFF".... "WEBP"
    if (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
        return 'webp';
    }

    return null;
}

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: MAX_IMAGE_SIZE_BYTES,
        files: 1,
    },
    fileFilter(req, file, cb) {
        if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
            return cb(new ApiError(400, 'Only JPEG, PNG, and WebP images are allowed'));
        }
        return cb(null, true);
    },
});

export function uploadItemImage(req, res, next) {
    if (!req.is('multipart/form-data')) {
        return next();
    }

    return upload.single('image')(req, res, (err) => {
        if (err) {
            if (err instanceof multer.MulterError) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return next(new ApiError(400, 'Image size cannot exceed 1 MB'));
                }
                return next(new ApiError(400, err.message));
            }
            return next(err);
        }

        if (req.file) {
            const extension = detectImageExtension(req.file.buffer);
            if (!extension) {
                return next(
                    new ApiError(400, 'Uploaded file is not a valid JPEG, PNG, or WebP image')
                );
            }
            req.uploadedFile = {
                buffer: req.file.buffer,
                extension,
            };
        }

        return next();
    });
}
