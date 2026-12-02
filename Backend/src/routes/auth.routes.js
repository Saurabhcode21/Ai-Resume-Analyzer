const { Router } = require("express");
const authController = require("../Controllers/auth.Controller");
const authMiddleware = require("../middlewares/auth.middleware");

const authRouter = Router();

// register api
authRouter.post("/register", authController.registeruser);

// login user
authRouter.post("/login", authController.userlogin);

// logout user (support both POST and GET)
authRouter.post("/logout", authController.userlogout);
authRouter.get("/logout", authController.userlogout);

// get current user details
authRouter.get("/getme", authMiddleware.authUser, authController.getme);

// forgot & reset password
authRouter.post("/forgot-password", authController.forgotPassword);
authRouter.post("/reset-password/:token", authController.resetPassword);

module.exports = authRouter;