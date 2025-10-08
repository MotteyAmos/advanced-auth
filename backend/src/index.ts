import "dotenv/config";
import express, { Request, Response } from "express";
import cookieParser from "cookie-parser";
import cors from "cors"
import {config} from "./config/app.config"
import connectDatabase from "./database/database";
import { errorHandler } from "./middleware/errorHandler";
import { HTTPSTATUS } from "./config/http.config";
import authRoute from "./modules/auth/auth.route";
import passport from "./middleware/passport";
import { authenticateJwt } from "./common/strategies/jwt_strategies";
import sessionRoutes from "./modules/session/session.route";
import mfaRoutes from "./modules/mfa/mfa.route";

const app = express();




app.use(express.json())
app.use(express.urlencoded({extended:true}))
app.use(cors({
    origin: config.APP_ORIGIN,
    credentials: true
}))

app.use(cookieParser())
app.use(passport.initialize())
app.get('/', (req:Request,res:Response)=>{
    res.status(HTTPSTATUS.OK).json({
        message:"Api is working "
    })
})
 
app.use(`/auth`, authRoute);
app.use("/mfa", mfaRoutes)
app.use("/session", authenticateJwt, sessionRoutes)

app.use(errorHandler)

app.listen(config.PORT, async()=>{
    console.log(`app is running on port ${config.PORT}`)
    await connectDatabase()
})
