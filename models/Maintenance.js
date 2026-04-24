import mongoose from 'mongoose'

const maintenanceSchema=new mongoose.Schema({
    resident:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
    room:{type:mongoose.Schema.Types.ObjectId,ref:'Room'},
    issueType:{type:String,require:true},
    description:{type:String,require:true},
    priority:{type:String,enum:['Low','Medium','High'],default:'Medium'},
    status:{type:String,enum:['Pending','In Progress','Resolved'],default:'Pending'},
    assignedStaff:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
    updatelog:[{
        status:String,
        Comment:String,
        updateAt:{type:Date, default:Date.now}
    }]
},{timestamps:true})

export default mongoose.model('Maintenance',maintenanceSchema)