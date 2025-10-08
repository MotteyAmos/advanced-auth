import { Request, Response } from "express";
import { asyncHandler } from "../../middleware/asyncHandler";
import { AuthService } from "./auth.service";
import { HTTPSTATUS } from "../../config/http.config";
import { emailSchema, loginSchema, registerSchema, resetPasswordSchema, verificationCodeSchema } from "../../common/validators/auth.validator";
import { clearAuthenticationCookies, getAccessTokenCookieOptions, getRefreshTokenCookieOption, setAuthenticationCookies } from "../../utils/cookie";
import { NotFoundException, UnauthorizedException } from "../../utils/catch-errors";



export class AuthController {
    private authServie: AuthService;

    constructor(authService: AuthService){
        this.authServie = authService
    }


    public register = asyncHandler(
        async(req:Request, res:Response):Promise<any>=>{
            
            const userAgent = req.headers["user-agent"];
            const body = registerSchema.parse({...req.body,
                userAgent
            });

           const {user}= await this.authServie.register(body);

            return res.status(HTTPSTATUS.CREATED).json({
                message: "User registered successfully",
                data:user
            })
        }
    )

    public login= asyncHandler(
        async (req:Request, res:Response): Promise<any> =>{
            const userAgent= req.headers["user-agent"];
            const body = loginSchema.parse({
                ...req.body,
                userAgent
            })

          const {user, accessToken, refreshToken, mfaRequired} = await this.authServie.login(body)
        
          if(mfaRequired){
            return res.status(HTTPSTATUS.OK).json({
                message:"Verify MFA authentication",
                mfaRequired,
                user
            })
          }

          return setAuthenticationCookies({
            res,
            accessToken,
            refreshToken
          }).status(HTTPSTATUS.OK).json({
            message:"User login successfully",
            data:user,
            mfaRequired
          })
        
        }
    )

    public refreshToken = asyncHandler(
        async (req:Request, res:Response): Promise<any> =>{
            const refreshToken = req.cookies.refreshToken as string | undefined
        
            if (!refreshToken){
                throw new UnauthorizedException("user not authorized")
            }
        const {accessToken, newRefreshToken}=await this.authServie.refreshToken(refreshToken)
            
         if (newRefreshToken){
            res.cookie(
                "refreshToken",
                newRefreshToken,
                getRefreshTokenCookieOption()
            )
        }

        return res.status(HTTPSTATUS.OK).
        cookie("accessToken", accessToken,getAccessTokenCookieOptions())
        .json({
            message: "Refresh access token successfully"
        })
    
    }
    )

    public verifyEmail = asyncHandler(
        async (req:Request, res:Response):Promise<any>=>{
            const code = verificationCodeSchema.parse(req.body);
            await this.authServie.verifyEmail(code);

            return res.status(HTTPSTATUS.OK).json({
                message:"Email verified successfully"
            })
        }
    )

    public forgotPassword = asyncHandler(
        async (req:Request, res:Response): Promise<any> =>{
            const email = emailSchema.parse(req.body.email);
            await this.authServie.forgotPassword(email);


            return res.status(HTTPSTATUS.OK).json({
                message:"Password reset email sent"
            })
        }

        
    )

    public resetPassword = asyncHandler(
        async(req:Request, res:Response):Promise<any>=>{
            const body = resetPasswordSchema.parse(req.body)

            await this.authServie.resetPassword(body)

             return clearAuthenticationCookies(res).status(HTTPSTATUS.OK).json({
                message:"Password reset email sent"
            })
        }
    )

    public logout = asyncHandler(
        async (req:Request,res:Response):Promise<any>=>{
            const sessionId = req.sessionId;
            if(!sessionId){
                throw new NotFoundException("Session is invalid");
            }

            await this.authServie.logout(sessionId)
            return clearAuthenticationCookies(res).status(HTTPSTATUS.OK).json({
                message:"logout sucessufully"
            })
        }
    )
}
