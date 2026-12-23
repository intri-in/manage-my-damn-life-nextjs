import validator from 'validator';
import { checkifUserisInDB, deleteAllSSID } from '@/helpers/api/user';
import { insertUserIntoDB } from '@/helpers/api/user';
import { User } from '@/helpers/api/classes/User';
import { deleteAllOTPs_passwordReset,  deleteAllOTPTryRequests,  otpIsValid, sendResetPasswordMessage, userCanTryOTP } from '@/helpers/api/otp';
import { nextAuthEnabled } from 'src/helpers/thirdparty/nextAuth';
export default async function handler(req, res) {
    if(await nextAuthEnabled()) return res.status(401).json({ success: false, data: { message: 'UNAUTHORISED'} })

    if (req.method !== 'POST') return res.status(422).json({ success: false ,data: {message: "INVALID_METHOD"}})
      //console.log(req.body)
    if(!req.body.otp || !req.body.password || !req.body.reqid || !req.body.userhash) return res.status(422).json( {success: false, data: {message: "INVALID_INPUT"}})

    const userID = await User.getIDFromUserhash(req.body.userhash)
    // console.log("userID", userID)
    if(!userID) return res.status(401).json( {success: false, data: {message: "ERROR_INVALID_OTP"}})
    if(! await userCanTryOTP(userID)) return res.status(429).json( {success: false, data: {message: "TOO_MANY_REQUESTS"}})

    //Check userid and OTP combo.
    const otpValid = await otpIsValid(userID, req.body.reqid, req.body.otp)

    if(!otpValid) return res.status(401).json( {success: false, data: {message: "ERROR_INVALID_OTP"}})
            // Reset password.
            const userObject= new User(userID)
            const passwordUpdateReponse = await userObject.updatePassword(req.body.password)

            if(passwordUpdateReponse) return res.status(500).json( {success: false, data: {message: "ERROR_PASSWORD_RESET_FAILED", details: passwordUpdateReponse }}) 

            await deleteAllOTPs_passwordReset(userID)
            await deleteAllOTPTryRequests(userID)
            await deleteAllSSID(req.body.userhash) //Invalidate all SSIDs.
            return res.status(200).json( {success: true, data: {message: "PASSWORD_RESET_OK"}})
  }