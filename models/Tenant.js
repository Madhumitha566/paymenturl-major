import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
const TenantSchema=new mongoose.Schema({
    name:{type:String,require:true},
    email:{type:String,reqire:true,unique:true},
    password:{type:String,require:true},
    phone:{type:String,require:true},     
    emergencyContact:{
      name:{type:String},
      phone:{type:String}
    },
  amount:{type:Number,requried:true},
  currentRoom: { type: mongoose.Schema.Types.ObjectId, ref: 'Room' },
  checkInDate: { type: Date },
  checkOutDate: { type: Date },
  status:{type:String,enum:['Active','Inactive','Pending'],default:'Active'},
},{ timestamps: true })

TenantSchema.pre('save',async function(){
  if(!this.isModified('password')) return
  const salt=await bcrypt.genSalt(10)
  this.password=await bcrypt.hash(this.password,salt)
})

export default mongoose.model('Tenant',TenantSchema)