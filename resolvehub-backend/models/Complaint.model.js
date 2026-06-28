import mongoose from "mongoose"

const complaintSchema = new mongoose.Schema({

 title:String,

 description:String,

 category:String,

 image:String,

 citizen:{
  type:mongoose.Schema.Types.ObjectId,
  ref:"User"
 },

 assignedTo:{
  type:mongoose.Schema.Types.ObjectId,
  ref:"User"
 },

 status:{
  type:String,
  enum:["pending","assigned","in_progress","resolved"],
  default:"pending"
 },

 location:{
  lat:Number,
  lng:Number,
  address:String
 },

 slaDeadline:Date,

 vectorEmbedding:{
  type:[Number],
  default:[]
 },

 imageAnalysis:{
  isValid:Boolean,
  labels:[String],
  confidence:Number,
  urgencyScore:Number,
  hazardDetected:Boolean
 },

 logs:[{
  action:String,
  updatedBy:{
   type:mongoose.Schema.Types.ObjectId,
   ref:"User"
  },
  timestamp:{
   type:Date,
   default:Date.now
  },
  notes:String
 }]

},{
 timestamps:true
})

const Complaint = mongoose.model("Complaint",complaintSchema)

export default Complaint
