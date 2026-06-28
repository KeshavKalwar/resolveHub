import User from "../models/user.model.js"
import Complaint from "../models/Complaint.model.js"

export const assignComplaint = async(category)=>{

 const staff = await User.find({
  role:"staff",
  department:category
 })

 let best = null
 let minLoad = Infinity

 for(const worker of staff){

  const active = await Complaint.countDocuments({

   assignedTo:worker._id,
   status:{$ne:"resolved"}

  })

  if(active < minLoad){

   minLoad = active
   best = worker

  }

 }

 return best

}
