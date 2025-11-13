/**
 * Password Strength Validator
 * Ensures passwords meet security requirements
 */

const PASSWORD_REQUIREMENTS = {
    minLength: 8,
    maxLength: 128,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
};

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {Object} - { isValid: boolean, errors: string[] }
 */
const validatePassword = (password) => {
    const errors = [];

    if (!password) {
        return {
            isValid: false,
            errors: ['Mật khẩu không được để trống'],
        };
    }

    // Check minimum length
    if (password.length < PASSWORD_REQUIREMENTS.minLength) {
        errors.push(`Mật khẩu phải có ít nhất ${PASSWORD_REQUIREMENTS.minLength} ký tự`);
    }

    // Check maximum length
    if (password.length > PASSWORD_REQUIREMENTS.maxLength) {
        errors.push(`Mật khẩu không được vượt quá ${PASSWORD_REQUIREMENTS.maxLength} ký tự`);
    }

    // Check for uppercase letters
    if (PASSWORD_REQUIREMENTS.requireUppercase && !/[A-Z]/.test(password)) {
        errors.push('Mật khẩu phải chứa ít nhất một chữ cái viết hoa');
    }

    // Check for lowercase letters
    if (PASSWORD_REQUIREMENTS.requireLowercase && !/[a-z]/.test(password)) {
        errors.push('Mật khẩu phải chứa ít nhất một chữ cái viết thường');
    }

    // Check for numbers
    if (PASSWORD_REQUIREMENTS.requireNumbers && !/\d/.test(password)) {
        errors.push('Mật khẩu phải chứa ít nhất một chữ số');
    }

    // Check for special characters
    if (PASSWORD_REQUIREMENTS.requireSpecialChars && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        errors.push('Mật khẩu phải chứa ít nhất một ký tự đặc biệt (!@#$%^&*(),.?":{}|<>)');
    }

    // Check for common weak passwords
    const weakPasswords = [
        'password',
        '12345678',
        'qwerty123',
        'abc123456',
        'password123',
        '123456789',
        'admin123',
        'letmein',
    ];

    if (weakPasswords.includes(password.toLowerCase())) {
        errors.push('Mật khẩu này quá phổ biến. Vui lòng chọn mật khẩu mạnh hơn');
    }

    // Check for sequential characters
    if (/(.)\1{2,}/.test(password)) {
        errors.push('Mật khẩu không được chứa quá nhiều ký tự lặp lại liên tiếp');
    }

    return {
        isValid: errors.length === 0,
        errors: errors,
    };
};

/**
 * Get password strength level
 * @param {string} password
 * @returns {string} - 'weak', 'medium', 'strong', 'very-strong'
 */
const getPasswordStrength = (password) => {
    if (!password) {
        return 'weak';
    }

    let score = 0;

    // Length
    if (password.length >= 8) {
        score++;
    }
    if (password.length >= 12) {
        score++;
    }
    if (password.length >= 16) {
        score++;
    }

    // Character variety
    if (/[a-z]/.test(password)) {
        score++;
    }
    if (/[A-Z]/.test(password)) {
        score++;
    }
    if (/\d/.test(password)) {
        score++;
    }
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        score++;
    }

    // Complexity
    if (/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
        score++;
    }
    if (/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])/.test(password)) {
        score++;
    }

    if (score <= 3) {
        return 'weak';
    }
    if (score <= 5) {
        return 'medium';
    }
    if (score <= 7) {
        return 'strong';
    }
    return 'very-strong';
};

/**
 * Sanitize password (remove leading/trailing spaces)
 * @param {string} password
 * @returns {string}
 */
const sanitizePassword = (password) => {
    if (!password) {
        return '';
    }
    return password.trim();
};

module.exports = {
    validatePassword,
    getPasswordStrength,
    sanitizePassword,
    PASSWORD_REQUIREMENTS,
};
