import { Router } from "express";
import { authController } from "./auth.module";
import { authenticateJwt } from "../../common/strategies/jwt_strategies";


const authRoute = Router();



authRoute.post("/register", authController.register)
authRoute.post("/login", authController.login)
authRoute.get("/refresh", authController.refreshToken)
authRoute.post("/password/forgot", authController.forgotPassword)
authRoute.post("/password/reset", authController.resetPassword)
authRoute.post("/logout", authenticateJwt.logout)
export default authRoute;

