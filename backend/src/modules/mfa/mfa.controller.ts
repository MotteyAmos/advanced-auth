import { Request, Response } from "express";
import { asyncHandler } from "../../middleware/asyncHandler";
import { MfaService } from "./mfa.service";
import { HTTPSTATUS } from "../../config/http.config";
import { verifyMfaForLoginSchema, verifyMfaSchema } from "../../common/validators/mfa.validator";
import { setAuthenticationCookies } from "../../utils/cookie";



export class MfaController{

    private mfaServie:MfaService;

    constructor(mfaService:MfaService){
        this.mfaServie = mfaService;
    }


    public generateMFA = asyncHandler(
        async(req:Request, res:Response)=>{
           const {secret, qrlImageUrl,message}= await this.mfaServie.generateMFASetup(req)
        
           return res.status(HTTPSTATUS.OK).json({
             message,
            secret,
            qrlImageUrl
           })
        
        
        }
    )

    public verifyMFASetup = asyncHandler(
        async(req:Request,res:Response)=>{
            const {code, secretkey} = verifyMfaSchema.parse({
                ...req.body
            })

            const {userPreference, message} = await this.mfaServie.verifyMFASetup(req,code,secretkey)
        
        
            return res.status(HTTPSTATUS.OK).json({
                message,
                userPreference
            })
        
        
        }
    )

    public revokeMFA = asyncHandler(
        async(req:Request, res:Response)=>{
           const {message, userPreferences}= await this.mfaServie.revokeMFA(req)
            return res.status(HTTPSTATUS.OK).json({
                message,
                userPreferences
            })
        
        }
    )

    public verifyMFAForLogin = asyncHandler(
        async(req:Request, res:Response)=>{
            const {code, email, userAgent} = verifyMfaForLoginSchema.parse({...req.body,userAgent:req.headers["user-agent"]})
        
           const {user,accessToken,refreshToken}= await this.mfaServie.verifyMFAForLogin(code, email, userAgent) 

            return setAuthenticationCookies({
                       res,
                       accessToken,
                       refreshToken
                     }).status(HTTPSTATUS.OK).json({
                       message:"Verified & login successfully",
                       data:user
                     })

        
        }
    )
}