//import the mongoose module
const mongoose = require('mongoose');

//create a schema for the user model
const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    passwordHash: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        enum: ["USER", "ADMIN", "MANAGER"],
        default: "USER"
    },
    disabled: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

//create a model for the user schema
const User = mongoose.model('User', userSchema);

//export the user model
module.exports = User;

//1. first undrestood the requirements - what are the details using in the users model.
//2. import the moongose module
//3. create the schema for the user model - here, we will use name, email and password and other required details.
//4. create the model for the users schema(moongose.model("modalName", schema))
//5. export the file using module.exports = User;