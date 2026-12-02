const mongoose = require("mongoose");

 const userSchema = new mongoose.Schema({
        username: {
            type: String,
            unique : [true , "username already taken"],
            required :true,
        },
        email :{
            type: String,
            unique: [true , "Email is already taken" ],
            required : true,
        },
        password: {
            type: String,
            required: [true, "Password is required"]
        },
        resetPasswordToken: {
            type: String,
            default: null
        },
        resetPasswordExpires: {
            type: Date,
            default: null
        }
 })

 const userModel  = mongoose.model("users", userSchema);

 module.exports = userModel;