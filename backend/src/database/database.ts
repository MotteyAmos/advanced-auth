import mongoose from "mongoose";
import { config } from "../config/app.config";


const connectDatabase = async ()=>{
    try{
        await mongoose.connect(config.MONGO_URL);
        console.log("connected to mongo db");
    }catch(e){

            console.log("Error connecting to Mongo database", e)
    }
}


export default connectDatabase;

