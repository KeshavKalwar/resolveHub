import mongoose from "mongoose"

const userSchema = new mongoose.Schema({

 name:{
  type:String,
  required:true
 },

 email:{
  type:String,
  required:true,
  unique:true
 },

 password:{
  type:String,
  required:true
 },

 role:{
  type:String,
  enum:["citizen","staff","admin"],
  default:"citizen"
 },

 department:{
  type:String
 },

 googleId:{
  type:String
 },

 githubId:{
  type:String
 },

 avatar:{
  type:String
 }

},{
 timestamps:true
})

const User = mongoose.model("User",userSchema)

export default User
