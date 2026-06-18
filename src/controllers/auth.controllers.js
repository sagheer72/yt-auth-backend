import Usermodel from '../models/User.model.js';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import config from '../config/config.js'; 

 export async function register(req,res) {
    const { username, email, password } = req.body;

    const isalreadyregistered = await Usermodel.findOne({ 
        $or: [
            { username },
            { email }
        ]


     })

     if(isalreadyregistered) {
         res.status(409).json({
            message: "Username or email already exists"
        })
     }

     const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');

     const user = await Usermodel.create({
        username,
        email,
        password: hashedPassword
     })
        const accesstoken = jwt.sign({ id: user._id }, config.JWT_SECRET, { expiresIn: '15m' })
        const refreshtoken = jwt.sign ({
            id: user._id
        }, config.JWT_SECRET,
        {
            expiresIn:"7d"
        })

       res.cookie("refreshtoken", refreshtoken,{
       httponly: true,
       secure:true,
       samesite:"strict",
       maxage: 7 * 24 * 60 * 1000 // 7days
       })

        res.status(201).json({
            message: "User registered successfully",
            user: {
                
                username: user.username,
                email: user.email
            },
            accesstoken,
 });
}

export async function getMe(req,res) {

const token = req.headers.authorization?.split(' ')[1];
if (!token) {
    return res.status(401).json({ message: "token not found" });
}  

const decoded = jwt.verify(token, config.JWT_SECRET)
const user = await Usermodel.findById(decoded.id)
res.status(200).json({
    message:"user fetched successfully",
    user:{
   username: user.username,
   email: user.email,
    }
});
}



// Add this to your auth.controllers.js file

export async function refreshtoken(req, res) {
    try {
        // Grab the refresh token from cookies
        const refreshtoken = req.cookies?.refreshToken;

        if (!refreshtoken) {
            return res.status(401).json({ message: "Refresh token missing or expired" });
        }

        // Verify the token
        const decoded = jwt.verify(refreshtoken, config.JWT_SECRET);

        // Find the user
        const user = await Usermodel.findById(decoded.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Generate a fresh access token
        const newAccesstoken = jwt.sign(
            { id: user._id }, 
            config.JWT_SECRET, 
            { expiresIn: '15m' }
        );

        return res.status(200).json({
            message: "Token refreshed successfully",
            accessToken: newAccessToken
        });

    } catch (error) {
        // Clear cookie if the refresh token is expired or altered
        res.clearCookie("refreshtoken");
        return res.status(403).json({ 
            message: "Invalid refresh token. Please log in again.", 
            error: error.message 
        });
    }
}