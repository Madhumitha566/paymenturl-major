import jwt from 'jsonwebtoken'
import User from '../models/User.js'

const authMiddleware=async(req,res,next)=>{
    const {authorization}=req.headers
    const token=authorization.split(' ')[1]
    if(token){
      try{
         const verify=jwt.verify(token,process.env.JWT_SECRET_KEY)
         req.user= User.findById(verify.id)
         next()
      }catch(err){
         res.status(401)
         req.json({message:'Token is required'})
      }
    }else{
      res.status(401)
       req.json({message:'Token is required'})
    }
}
export default authMiddleware