
import passport from "passport"
import { setupJwtStrategy } from "../common/strategies/jwt_strategies"
const initializePasswport = ()=>{
    setupJwtStrategy(passport)
}

initializePasswport()

export default passport;