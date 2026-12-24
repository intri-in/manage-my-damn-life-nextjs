import validator from 'validator';
import { checkifUserisInDB } from '@/helpers/api/user';
import { insertUserIntoDB } from '@/helpers/api/user';
import { User } from '@/helpers/api/classes/User';
import { generateOTP_passwordReset, sendResetPasswordMessage, userIsAllowedToMakeResetRequest } from '@/helpers/api/otp';
import { getRandomSHA256Hash, getRandomSHA512Hash, logError } from 'src/helpers/general';
import { getRandomString } from 'src/helpers/crypto';
import { nextAuthEnabled } from 'src/helpers/thirdparty/nextAuth';
const LOGTAG = "api/users/requestotp"
export default async function handler(req, res) {
    // If OAuth is enabled, this route should be inaccessible.
    if(await nextAuthEnabled()) return res.status(401).json({ success: false, data: { message: 'UNAUTHORISED'} })

    if(req.method !== 'GET') return res.status(422).json({ success: false ,data: {message: "INVALID_METHOD"}})
    if(!req.query.username) return res.status(422).json({ success: false, data: {message: "INVALID_INPUT"}})

            //Check if user has a valid email.
    const userData = await User.getDatafromUsername(req.query.username)
    if(!userData) return res.status(200).json(fauxResponse())

    if(!Array.isArray(userData) || (Array.isArray(userData) && userData.length==0))  return res.status(200).json(fauxResponse())

    if(userData[0].email!="" && userData[0].email!=null && userData[0].email!=undefined && validator.isEmail(userData[0].email))
    {
        if(!await userIsAllowedToMakeResetRequest(userData[0].users_id)) return res.status(429).json({ success: false ,data: {message: "TOO_MANY_REQUESTS"}})

        // User has a valid email. Generate and send OTP to the email.
        const response = await generateOTP_passwordReset(userData[0].users_id)

        if(!response || (response && !response.otp)) return res.status(500).json({ success: false ,data: {message: "ERROR_GENERIC"}})
            // console.log("Response", response)
        const finalReponse = await sendResetPasswordMessage(userData[0].email, response.otp)
        if(finalReponse && finalReponse!=false && ("messageId" in finalReponse) && finalReponse.messageId)
        {
            return res.status(200).json({ success: true ,data: {message: {userhash: userData[0].userhash, reqid: response.result.reqid}}})

        }else{
            return res.status(500).json({ success: false ,data: {message: "ERROR_EMAIL_SENDING_FAILED"}})

        }
    }else{
        console.error(LOGTAG, "ERROR_NO_EMAIL_SET:"+req.query.username) 
        return res.status(200).json(fauxResponse())
    }
            
}

function fauxResponse(): {success: boolean, data: {message: {userhash: string, reqid: string}}}{
    return {
        success: true,
        data:{
            message:{
                userhash: getRandomSHA512Hash(),
                reqid: getRandomString(16)
            }
        }

    }
}