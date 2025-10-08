import { ErrorCode } from "../../common/enum/error-code.enum";
import { VerificationEnum } from "../../common/enum/verification-code-enum";
import { LoginDto, RegisterDto } from "../../common/interfaces/auth.interface";
import { config } from "../../config/app.config";
import sessionModel from "../../database/modules/session.model";
import UserModel from "../../database/modules/user.model";
import verificationCodeModel from "../../database/modules/verification.model";
import { BadRequestException, HttException, InternalServerException, NotFoundException, UnauthorizedException } from "../../utils/catch-errors";
import { anHourFromNow, calculateExpirationDate, fortyFiveMinutesFromNow, ONE_DAY_IN_MS, threeMinutesAgo } from "../../utils/date-time";
import * as jwt from "jsonwebtoken";
import { refreshTokenSignOptions, RefreshTPayload, signJwtToken, verifyJwtToken } from "../../utils/jwt";
import { sendEmail } from "../../mailers/mailer";
import { passwordResetTemplate, verifyEmailTemplate } from "../../mailers/templates/templete";
import { HTTPSTATUS } from "../../config/http.config";
import { hasValue } from "../../utils/bcrypt";

export class AuthService {
  public async register(registerData: RegisterDto) {
    const { name, email, password, userAgent } = registerData;

    const existingUser = await UserModel.exists({
      email,
    });

    if (existingUser) {
      throw new BadRequestException(
        "User already exists with this email",
        ErrorCode.AUTH_EMAIL_ALREADY_EXISTS
      );
    }

    const newUser = await UserModel.create({
      name,
      email,
      password,
    });

    const userId = newUser._id;

    const verificationCode = await verificationCodeModel.create({
      userId,
      type: VerificationEnum.EMAIL_VERIFICATION,
      expiresAt: fortyFiveMinutesFromNow(),
    });

    const   verificationUrl = `${config.APP_ORIGIN}/confirm-account?code=${verificationCode.code}`
    
    await sendEmail({
      to: newUser.email,
      ...verifyEmailTemplate(verificationUrl),
      
    })
    
    return {
      user: newUser,
    };
  }

  public async login(loginData: LoginDto) {
    const { email, password, userAgent } = loginData;

    const user = await UserModel.findOne({
      email,
    });

    if (!user) {
      throw new BadRequestException(
        "Invalid email or password provided",
        ErrorCode.AUTH_USER_NOT_FOUND
      );
    }

    const isPasswodValid = await user.comparePassword(password);

    if (!user) {
      throw new BadRequestException(
        "Invalid email or password provided",
        ErrorCode.AUTH_USER_NOT_FOUND
      );
    }

    if(user.userPreference.enable2FA){
      return {
        user:null,
        mfaRequired:true,
        accessToken:"",
        refreshToken:""
      }
    }
    const session = await sessionModel.create({
      userId: user?._id,
      userAgent,
    });


    const accessToken = signJwtToken({
      userId:user._id,
      sessionId:session._id
    })

    const refreshToken = signJwtToken({
      sessionId:session._id
    },refreshTokenSignOptions)


    return {
      user,
      accessToken,
      refreshToken,
      mfaRequired: false,
    };
  }

  public async refreshToken(refreshToken: string){
    const {payload} = verifyJwtToken<RefreshTPayload>(refreshToken,{
      secret: refreshTokenSignOptions.secret
    })
    
    if (!payload){
      throw new UnauthorizedException("Invalid refresh token")
    }

    const session = await sessionModel.findById(payload.sessionId)

    if (!session){
      throw new UnauthorizedException("Session does not exist")
    }

    const now = Date.now();

    if (session.expiredAt.getTime() <= now){
     throw new UnauthorizedException("Session expired") 
    }

    const sessionRequireRefresh = session.expiredAt.getTime()- now <= ONE_DAY_IN_MS

    if (sessionRequireRefresh){
      session.expiredAt = calculateExpirationDate(
        config.JWT.REFRESH_EXPIRES_IN
      )

      await session.save()
    }

    const newRefreshToken = sessionRequireRefresh ? signJwtToken({
      sessionId: session._id
    }, refreshTokenSignOptions) : undefined

    const accessToken  = signJwtToken(
      {
        userId: session.userId,
        sessionId: session._id
      }
    )
 
    return {
      accessToken,
      newRefreshToken
    }
  }

  public async verifyEmail(code:string){
    const validCode = await verificationCodeModel.findOne({
      code:code,
      type: VerificationEnum.EMAIL_VERIFICATION,
      expiresAt:{$gt: new Date()}
    });

    if (!validCode){
      throw new BadRequestException(`Invalid or expired verification`)
    }

    const updatedUser = await UserModel.findByIdAndUpdate(validCode.userId,{
      isEmailVerified:true
    },{new:true})

    if(!updatedUser){
      throw new BadRequestException("Unable to verify email address",
        ErrorCode.VALIDATION_ERROR
      )
    }

    await validCode.deleteOne()

    return {
      user: updatedUser 
    }
  }
  
  public async forgotPassword(email:string){
      const user = await UserModel.findOne({
        email
      });

      if (!user){
        throw new NotFoundException("User not found")
      }

     const timeAgo = threeMinutesAgo();

     const maxAttempt = 2;

     const count= await verificationCodeModel.countDocuments({
      userId: user._id,
      type: VerificationEnum.PASSWORD_RESET,
      createdAt: {$gt: timeAgo}
     })

     if (count >= maxAttempt){
      throw new HttException(
        "Too many request try again later",
        HTTPSTATUS.TOO_MANY_REQUESTS,
        ErrorCode.AUTH_TOO_MANY_ATTEMPTS
      )
     }

     const expiresAt = anHourFromNow();
     
     const validCode = await verificationCodeModel.create({
      userId:user._id,
      type: VerificationEnum.PASSWORD_RESET,
      expiresAt
     })

     const resetLink = `${config.APP_ORIGIN}/reset=password?code=${validCode.code}&exp${expiresAt.getTime()}`
  
     const {data, error} = await sendEmail({
      to:user.email,
      ...passwordResetTemplate(resetLink)
     })

     if(!data?.id){
      throw new InternalServerException(`${error?.name} ${error?.message}`)
     }

     return {
      url:resetLink,
      emailId:data.id
     }
    }

    public async resetPassword({password,verificationCode}:{password:string, verificationCode:string}){

       const validCode = await verificationCodeModel.findOne({
        code: verificationCode,
        type:VerificationEnum.PASSWORD_RESET,
        expiresAt:{$gt:new Date()}
       })

       if (!validCode){
        throw new NotFoundException("Invalid or expired verification code")
       }

       const hashedPassword = await hasValue(password)

       const updatedUser = await UserModel.findByIdAndUpdate(validCode.userId,{
        password: hashedPassword
       })

       if ( !updatedUser){
        throw new BadRequestException("Failed to reset password!")
       }

       await validCode.deleteOne()

       await sessionModel.deleteMany({
        userId: updatedUser._id
       })

       return {
        user: updatedUser
       }
    }


    public async logout(sessionId:string){
      return await sessionModel.findByIdAndDelete(sessionId)
    }

}
 