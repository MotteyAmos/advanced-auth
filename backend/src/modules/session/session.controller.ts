import { Request,Response } from "express";
import { asyncHandler } from "../../middleware/asyncHandler";
import { SessionService } from "./session.service";
import { HTTPSTATUS } from "../../config/http.config";
import { NotFoundException } from "../../utils/catch-errors";
import { z } from "zod";




export class SessionController{

    private sessionService: SessionService;

    constructor(sessionService: SessionService){
        this.sessionService = sessionService;
    }

    public getAllSession = asyncHandler(
        async(req:Request, res:Response)=>{
            const userId = req.user?.id;
            const sessionId  = req.sessionId;

            const {sessions}= await this.sessionService.getAllSession(userId);
        
            const modifySessions = sessions.map((session)=>{
               return {
                ...session.toObject(),
                ...(session.id === sessionId) &&{
                    isCurrent:true
                }
               }
            })

            return res.status(HTTPSTATUS.OK).json({
                message: "Retrieve all session successfully",
                sessions: modifySessions
            })
        
        }
    )

    public getSession = asyncHandler(
        async (req:Request,res:Response)=>{
            const sessionId  = req.sessionId;

           if (!sessionId){
            throw new NotFoundException("Session ID not found, please login again")
           } 

          const {user}= await  this.sessionService.getAllSessionId(sessionId);
          
          return res.status(HTTPSTATUS.OK).json({
            message:"Session retreved successfully",
            user

          })
        }
    )

    public deleteSession = asyncHandler(
        async (req:Request,res:Response)=>{
            const sessionId = z.string().parse(req.params.id);
            const userId = req.user?.id;

            await this.sessionService.deleteSession(sessionId,userId)

            return res.status(HTTPSTATUS.OK).json({
                message:"Session remvoe successfully"
            })
        }
    )
}