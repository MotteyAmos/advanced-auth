import { Router } from "express"
import { authenticateJwt } from "../../common/strategies/jwt_strategies";
import { mfaController } from "./mfa.module";

const mfaRoutes = Router()

mfaRoutes.get("/setup", authenticateJwt, mfaController.generateMFA)
mfaRoutes.post("/verify", authenticateJwt, mfaController.verifyMFASetup)
mfaRoutes.put("/revoke",authenticateJwt, mfaController.revokeMFA)


mfaRoutes.post("/verfiy-login", mfaController.verifyMFAForLogin)
export default mfaRoutes; 