
function validateUser(req, res, next) {

    const { name, email, password, role } = req.body;

    // Check required fields
    if (!name || !email || !password) {
        return res.status(400).json({
            message: 'Name, email and password are required'
        });
    }

    // Check data types
    if (
        typeof name !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        (role !== undefined && typeof role !== 'string')
    ) {
        return res.status(400).json({
            message: 'Invalid data types'
        });
    }

    // Check empty spaces
    if (!name.trim() || !email.trim() || !password.trim()) {
        return res.status(400).json({
            message: 'Fields cannot be empty'
        });
    }

    // Check email format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email.trim())) {
        return res.status(400).json({
            message: 'Please enter a valid email address'
        });
    }

    // Check password length
    if (password.length < 8) {
        return res.status(400).json({
            message: 'Password must contain at least 8 characters'
        });
    }

    // Public registration allows only Student or Instructor
    const selectedRole = role || 'Student';

    if (!['Student', 'Instructor'].includes(selectedRole)) {
        return res.status(400).json({
            message: 'Role must be Student or Instructor'
        });
    }

    req.body.role = selectedRole;

    next();
}

module.exports = validateUser;
