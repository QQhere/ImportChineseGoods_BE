// HTML entity map for escaping special characters
const HTML_ENTITIES = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
    '`': '&#x60;',
    '=': '&#x3D;',
};

// Escape HTML special characters to prevent XSS
const escapeHtml = (str) => {
    return str.replace(/[&<>"'`=/]/g, (char) => HTML_ENTITIES[char]);
};

// Decode common HTML entities that attackers might use to bypass filters
const decodeHtmlEntities = (str) => {
    return str
        .replace(/&#x([0-9a-fA-F]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#x27;/gi, "'")
        .replace(/&amp;/gi, '&');
};

const sanitizeString = (str) => {
    if (typeof str !== 'string') {
        return str;
    }

    // First decode any HTML entities to catch encoded payloads
    let decoded = decodeHtmlEntities(str);

    // Remove dangerous patterns
    let sanitized = decoded
        // Remove script tags and content
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        // Remove all HTML tags
        .replace(/<[^>]*>/g, '')
        // Remove event handlers (on* attributes)
        .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
        .replace(/on\w+\s*=\s*[^\s>]*/gi, '')
        // Remove javascript: protocol
        .replace(/javascript\s*:/gi, '')
        // Remove data: protocol (can be used for XSS)
        .replace(/data\s*:/gi, '')
        // Remove vbscript: protocol
        .replace(/vbscript\s*:/gi, '')
        // Remove expression() CSS function (IE XSS vector)
        .replace(/expression\s*\(/gi, '')
        .trim();

    // Escape remaining special characters
    return escapeHtml(sanitized);
};

// Fields that should not have HTML escaping (URLs, etc.)
const URL_FIELDS = [
    'link',
    'image_url',
    'avatar',
    'url',
    'redirect_url',
    'callback_url',
    'inspection_images',
    'images',
    'product_image',
    'product_url',
];

const sanitizeObject = (obj, parentKey = null) => {
    if (typeof obj !== 'object' || obj === null) {
        // Skip HTML escaping for URL fields, but still sanitize dangerous patterns
        if (typeof obj === 'string') {
            if (URL_FIELDS.includes(parentKey)) {
                return sanitizeUrlString(obj);
            }
            return sanitizeString(obj);
        }
        return obj;
    }

    if (Array.isArray(obj)) {
        return obj.map((item) => sanitizeObject(item, parentKey));
    }

    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
        sanitized[key] = sanitizeObject(value, key);
    }

    return sanitized;
};

// Sanitize URL strings without HTML escaping
const sanitizeUrlString = (str) => {
    if (typeof str !== 'string') {
        return str;
    }

    // First decode any HTML entities to catch encoded payloads
    let decoded = decodeHtmlEntities(str);

    // Remove dangerous patterns but keep URL intact
    let sanitized = decoded
        // Remove script tags and content
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        // Remove all HTML tags
        .replace(/<[^>]*>/g, '')
        // Remove event handlers (on* attributes)
        .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
        .replace(/on\w+\s*=\s*[^\s>]*/gi, '')
        // Remove javascript: protocol
        .replace(/javascript\s*:/gi, '')
        // Remove vbscript: protocol
        .replace(/vbscript\s*:/gi, '')
        .trim();

    return sanitized;
};

const sanitizeBody = (req, res, next) => {
    if (req.body && typeof req.body === 'object') {
        req.body = sanitizeObject(req.body);
    }
    next();
};

const sanitizeQuery = (req, res, next) => {
    if (req.query && typeof req.query === 'object') {
        req.query = sanitizeObject(req.query);
    }
    next();
};

const sanitizeParams = (req, res, next) => {
    if (req.params && typeof req.params === 'object') {
        req.params = sanitizeObject(req.params);
    }
    next();
};

const sanitizeAll = (req, res, next) => {
    sanitizeBody(req, res, () => {
        sanitizeQuery(req, res, () => {
            sanitizeParams(req, res, next);
        });
    });
};

const escapeSql = (str) => {
    if (typeof str !== 'string') {
        return str;
    }

    return str
        .replace(/'/g, "''")
        .replace(/\\/g, '\\\\')
        .replace(/\0/g, '\\0');
};

module.exports = {
    sanitizeString,
    sanitizeUrlString,
    sanitizeObject,
    sanitizeBody,
    sanitizeQuery,
    sanitizeParams,
    sanitizeAll,
    escapeSql,
    escapeHtml,
    decodeHtmlEntities,
};
