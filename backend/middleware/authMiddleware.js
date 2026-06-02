const jwt = require("jsonwebtoken");

module.exports = function (req, res, next) {

    const authHeader = req.header("Authorization");

    if (!authHeader) {
        return res.status(401).json({ message: "No token provided" });
    }

    try {

        // remove Bearer prefix if present
        const token = authHeader.startsWith("Bearer ")
            ? authHeader.split(" ")[1]
            : authHeader;

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = decoded;

        next();

    } catch (err) {
        res.status(401).json({ message: "Invalid token" });
    }
};