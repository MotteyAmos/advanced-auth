import { ExtractJwt, StrategyOptionsWithoutRequest,
    Strategy as JwtStrategy,

 } from "passport-jwt";
import { UnauthorizedException } from "../../utils/catch-errors";
import { ErrorCode } from "../enum/error-code.enum";
import { config } from "../../config/app.config";
import   { PassportStatic } from "passport";
import { Request } from "express";
import { userService } from "../../modules/user/user.module";


interface JwtPayload {
  userId: string;
  sessionId: string;
}

const options: StrategyOptionsWithoutRequest = {
  jwtFromRequest: ExtractJwt.fromExtractors([
    (req) => {
      const accessToken = req.cookies.accessToken;
      if (!accessToken) {
        throw new UnauthorizedException(
          "Unauthorized access token",
          ErrorCode.AUTH_TOKEN_NOT_FOUND
        );
      }

      return accessToken;
    },
  ]),
  secretOrKey: config.JWT.SECRET,
  audience:["user"],
  algorithms:["HS256"],
//   passReqToCallback:true
};


export const setupJwtStrategy = (passport : PassportStatic)=>{
    passport.use(new JwtStrategy(options, async (req:Request, payload:JwtPayload,done)=>{
        try{
                const user = await userService.findUserById(payload.userId)
                if (!user){
                    return done(null,false)
                }
                req.sessionId = payload.sessionId

                return done(null, user)

        }catch(e){
            return done(null, false)
        }
    })
}

export const authenticateJwt = passport.authenticate("jwt", {session:false})
