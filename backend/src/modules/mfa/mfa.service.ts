import { Request } from "express";
import { BadRequestException, NotFoundException, UnauthorizedException } from "../../utils/catch-errors";
import speakeasy from "speakeasy"
import qrcode from "qrcode"
import UserModel from "../../database/modules/user.model";
import sessionModel from "../../database/modules/session.model";
import { refreshTokenSignOptions, signJwtToken } from "../../utils/jwt";


export class MfaService{

    public async generateMFASetup(req:Request){
        const user = req.user;

       if (!user){
        throw new UnauthorizedException("User not authorized");
       } 

       if (user.userPreference.enable2FA){
        return {
            messge:"MFA already enabled"
        }
       }

       let secretkey = user.userPreference.twoFactorSecret

       if(!secretkey){
        const secret = speakeasy.generateSecret({name:"Squeezy"});
        secretkey = secret.base32;
        user.userPreference.twoFactorSecret = secretkey;
        await user.save()
       }

       const url = speakeasy.otpauthURL({
        secret: secretkey,
        label: `${user.name}`,
        issuer:"squeezy.com",
        encoding:"base32"
       })

       const qrlImageUrl = await qrcode.toDataURL(url);

       return {
        message: "Scan the QR code or use the setup key",
        secret: secretkey,
        qrlImageUrl
       }
    }

    public async verifyMFASetup(req:Request, code:string , secretkey:string) {
        const user = req.user;

        if (!user){
            throw new UnauthorizedException("User not authorized")
        }

        if (user.userPreference.enable2FA){
            return{
                message:"MFA is already enabled",
                userPreference:{
                    enable2Fa: user.userPreference.enable2FA
                }
            }
        }

        const isValid = speakeasy.totp.verify({
            secret: secretkey,
            encoding: "base32",
            token: code
        })

        if (!isValid){
            throw new BadRequestException("Invald MFA code. Please try agin later")
        }

        user.userPreference.enable2FA = true

        await user.save()

        return {
            message: "MFA setup completed successfully",
            userPreferences:{
                enable2FA: user.userPreference.enable2FA
            }
        }
    }

    public async revokeMFA(req:Request){
        const user = req.user;
        
        if(!user){
            throw new UnauthorizedException("User not authorized")
        }

        if(!user.userPreference.enable2FA){
            return {
                message:"MFA is not enabled",
                userPreferences:{
                    enabled2FA: user.userPreference.enable2FA
                }
            }
        }

        user.userPreference.twoFactorSecret = undefined;
        user.userPreference.enable2FA = false;
        await user.save()

        return {
            message: "MFA is not enabled",
            userPreferences:{
                enable2FA: user.userPreference.enable2FA
            }
        }
    }

    public async verifyMFAForLogin(code:string, email:string, userAgent?:string) {
        const user = await UserModel.findOne({email});
        if(!user){
            throw new NotFoundException("User not found");
        }

        if (!user.userPreference.enable2FA && !user.userPreference.twoFactorSecret){
            throw new UnauthorizedException("MFA not enbled for this user")
        }
        const isValid = speakeasy.totp.verify({
            secret: user.userPreference.twoFactorSecret!,
            encoding: "base32",
            token: code
        })

        if (!isValid){
            throw new BadRequestException("Invalid MFA code. Please try again")
        }

        const session = await sessionModel.create({
            userId: user._id,
            userAgent
        })

        const accessToken = signJwtToken({
            userId:user._id,
            sessionId: session._id
        })

        const refreshToken = signJwtToken({
            sessionId: session._id
        },
        refreshTokenSignOptions
    );

    return {
        user,
        accessToken,
        refreshToken
    }

    }
    
}