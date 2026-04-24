import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'
import authRouter from './routes/auth.js'
import connecttodb from './config/db.js'
import roomRoutes from './routes/roomroutes.js'
import tenantRoutes from './routes/tenantroutes.js'
import paymentRoutes from './routes/paymentroutes.js'
dotenv.config()
connecttodb()
const app=express()
app.use(cors())
app.use(express.json())
app.use('/api/auth',authRouter)
app.use('/api/rooms', roomRoutes)
app.use('/api/tenants',tenantRoutes)
app.use('/api/billing',paymentRoutes)
app.use(express.json())
const PORT=process.env.PORT||5000
app.listen(PORT,()=>{
  console.log(`Server is listening to the port ${PORT}`)  
})


