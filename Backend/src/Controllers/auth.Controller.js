const crypto = require("crypto");
const userModel = require("../models/user.model.js");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const tokenBlacklistModel = require("../models/blacklist.model.js");

function getCookieOptions() {
    const isProd = process.env.NODE_ENV === "production";
    const crossSite = process.env.CROSS_SITE_COOKIES === "true";
    return {
        httpOnly: true,
        secure: isProd || crossSite,
        sameSite: crossSite ? "none" : "lax",
        maxAge: 24 * 60 * 60 * 1000
    };
}

function getClientOrigin(req) {
    if (process.env.CLIENT_URL) {
        return process.env.CLIENT_URL.split(",")[0].trim().replace(/\/+$/, "");
    }
    if (req.headers.origin) {
        return req.headers.origin.replace(/\/+$/, "");
    }
    return `${req.protocol}://${req.get("host")}`;
}

async function sendResetEmail({ to, resetUrl }) {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM || "PrepAI <onboarding@resend.dev>";
    if (!apiKey) {
        return false;
    }

    const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            from,
            to: [to],
            subject: "Reset your PrepAI password",
            html: `<p>You requested a password reset for your PrepAI account.</p>
                   <p><a href="${resetUrl}">Click here to reset your password</a> (valid for 15 minutes).</p>
                   <p>If you did not request this, you can safely ignore this email.</p>`
        })
    });

    if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Failed to send reset email: ${errText}`);
    }
    return true;
}

// User Register
async function registeruser(req, res) {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({
                message: "Please provide username, email, and password"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check if user already exists
        const isUserAlreadyExists = await userModel.findOne({
            $or: [{ username: username.trim() }, { email: normalizedEmail }]
        });

        if (isUserAlreadyExists) {
            return res.status(409).json({
                message: "Account already exists with this email or username"
            });
        }

        // Hash password
        const hash = await bcrypt.hash(password, 10);

        // Create user
        const user = await userModel.create({
            username: username.trim(),
            email: normalizedEmail,
            password: hash
        });

        // Generate JWT
        const token = jwt.sign(
            {
                id: user._id,
                username: user.username
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.cookie("token", token, getCookieOptions());

        return res.status(201).json({
            message: "User registered successfully",
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        console.error("Register error:", error);
        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

// User Login
async function userlogin(req, res) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please provide email and password"
            });
        }

        // Find user
        const user = await userModel.findOne({ email: email.trim().toLowerCase() });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare password
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT
        const token = jwt.sign(
            {
                id: user._id,
                username: user.username
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.cookie("token", token, getCookieOptions());

        return res.status(200).json({
            message: "User login successful",
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

// User Logout
async function userlogout(req, res) {
    try {
        const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];

        if (token) {
            await tokenBlacklistModel.create({ token });
        }

        const { maxAge: _maxAge, ...clearOptions } = getCookieOptions();
        res.clearCookie("token", clearOptions);

        return res.status(200).json({
            message: "User logged out successfully"
        });
    } catch (error) {
        console.error("Logout error:", error);
        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

// Get Current User
async function getme(req, res) {
    try {
        const user = await userModel.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "User details fetched successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        console.error("Getme error:", error);
        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

// Forgot Password - Generate 15-min reset token
async function forgotPassword(req, res) {
    try {
        const { email } = req.body;

        if (!email || !email.trim()) {
            return res.status(400).json({
                message: "Please provide your registered email address"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await userModel.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(200).json({
                message: "If an account exists with this email, password reset instructions have been prepared.",
                emailSent: Boolean(process.env.RESEND_API_KEY)
            });
        }

        const rawToken = crypto.randomBytes(32).toString("hex");
        const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();

        const resetPath = `/reset-password/${rawToken}`;
        const resetUrl = `${getClientOrigin(req)}${resetPath}`;

        const emailSent = await sendResetEmail({ to: user.email, resetUrl });

        if (!emailSent) {
            console.log(`[Password Reset] Link for ${user.email}: ${resetUrl}`);
        }

        const payload = {
            message: emailSent
                ? "Password reset link sent to your email address."
                : "Password reset link generated. Use the link below to reset your password (expires in 15 minutes).",
            emailSent
        };

        // Expose direct reset path only when no email service is configured
        if (!emailSent && process.env.DISABLE_RESET_LINK_PREVIEW !== "true") {
            payload.resetPath = resetPath;
        }

        return res.status(200).json(payload);
    } catch (error) {
        console.error("Forgot password error:", error);
        return res.status(500).json({
            message: "Failed to process password reset request"
        });
    }
}

// Reset Password - Verify token and update password hash
async function resetPassword(req, res) {
    try {
        const token = req.params.token || req.body.token;
        const { password, confirmPassword } = req.body;

        if (!token) {
            return res.status(400).json({
                message: "Reset token is required"
            });
        }

        if (!password || password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters long"
            });
        }

        if (confirmPassword !== undefined && password !== confirmPassword) {
            return res.status(400).json({
                message: "Passwords do not match"
            });
        }

        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

        const user = await userModel.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: new Date() }
        });

        if (!user) {
            return res.status(400).json({
                message: "Reset link is invalid or has expired. Please request a new one."
            });
        }

        user.password = await bcrypt.hash(password, 10);
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;
        await user.save();

        return res.status(200).json({
            message: "Password reset successful. Please sign in with your new password."
        });
    } catch (error) {
        console.error("Reset password error:", error);
        return res.status(500).json({
            message: "Failed to reset password"
        });
    }
}

module.exports = {
    registeruser,
    userlogin,
    userlogout,
    getme,
    forgotPassword,
    resetPassword
};
