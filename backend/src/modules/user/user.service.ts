import UserModel from "../../database/modules/user.model";


export class UserService {
    public async findUserById(userId:string){
        const user = await UserModel.findById(userId,{
            password: false
        })

        return user || null
    }
}