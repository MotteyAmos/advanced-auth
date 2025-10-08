import { Document,Schema,model } from "mongoose";
import { compareValue, hasValue } from "../../utils/bcrypt";


interface UserPreferences {
  enable2FA: boolean;
  emailNotification: boolean;
  twoFactorSecret?: string;
}

export interface UserDocument extends Document {
  name: string;
  email: string;
  password: string;
  isEmailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  userPreference: UserPreferences;
  comparePassword: (value: string) => Promise<boolean>;
}

const userPreferenceSchema = new Schema<UserPreferences>({
  enable2FA: { type: Boolean, default: false },
  emailNotification: {type: Boolean, default:true},
  twoFactorSecret: {type:String,default: false},

});


const userSchema = new Schema<UserDocument>({
    name: {
        type:String,
        required:true
    },
    email:{
        type:String,
        unique: true,
        required: true
    },
    isEmailVerified:{
        type:Boolean,
        default: false
    },
    password:{
        type:String, 
        required:true
    },
    userPreference:{
        type:userPreferenceSchema,
        default:{}
    }
},{
    timestamps:true,
    toJSON:{}
})


userSchema.set("toJSON",{
    transform:function(doc,ret){
        delete ret.password;
        delete ret.userPreference.twoFactorSecret
        return ret;
    }
})

userSchema.pre("save", async function(next){
    if(this.isModified("password")){
        this.password = await hasValue(this.password)
    }
    next()
})

userSchema.methods.comparePassword = async function (value:string){
    return compareValue(value,this.password)
}

const UserModel = model<UserDocument>("User",userSchema);

export default UserModel;