import mongoose, { Schema,model } from "mongoose";
import { VerificationEnum } from "../../common/enum/verification-code-enum";
import { generateUniqueCode } from "../../utils/uuid";


export interface VerifcationCodeDocument extends Document{
    userId: mongoose.Types.ObjectId,
    code:string,
    type: VerificationEnum;
    expiresAt:Date; 
    createdAt: Date;
}

const verificationCodeSchema = new Schema<VerifcationCodeDocument>({
    userId:{
        type:Schema.Types.ObjectId,
        ref:"User",
        index:true,
        required: true
    },
    code: {
        type:String,
        unique: true,
        required:true,
        default: generateUniqueCode
    },
    type:{
        type:String,
        required:true
    },
    createdAt:{
        type:Date, 
        default: Date.now,
    },
    expiresAt:{
        type:Date, 
        required:true
    }
})

const verificationCodeModel = model<VerifcationCodeDocument>("verificationCode",verificationCodeSchema,"verification_code");


export default verificationCodeModel


