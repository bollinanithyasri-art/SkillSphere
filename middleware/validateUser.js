
function validateUser(req, res, next) {

    // Read request body safely
    const { name, email, password, role } = req.body || {};

    // Check required fields
    if (
        typeof name !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !name.trim() ||
        !email.trim() ||
        !password
    ) {
        return res.status(400).json({
            message: 'Name, email and password are required'
        });
    }

    // Check name length
    if (name.trim().length < 2 || name.trim().length > 50) {
        return res.status(400).json({
            message: 'Name must contain 2 to 50 characters'
        });
    }

    // Check email length and format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
        email.trim().length > 254 ||
        !emailPattern.test(email.trim())
    ) {
        return res.status(400).json({
            message: 'Please provide a valid email address'
        });
    }

    // Check password length
    if (password.length < 8 || password.length > 72) {
        return res.status(400).json({
            message: 'Password must contain 8 to 72 characters'
        });
    }

    // Allow only Student registration
    if (role !== undefined && role !== 'Student') {
        return res.status(403).json({
            message: 'Only Student registration is allowed. Contact Admin for other roles.'
        });
    }

    // Clean and update input values
    req.body.name = name.trim();
    req.body.email = email.trim().toLowerCase();
    req.body.role = 'Student';

    next();
}

module.exports = validateUser;
