import { otp_table } from "models/otp_table";
import { getRandomNumber, getRandomString } from "../crypto"
import { getConnectionVar, getSequelizeObj } from "./db"
import { sendEmail } from "./email"
import crypto from "crypto"
import { Op } from "sequelize";

const otp_tableModel = otp_table.initModel(getSequelizeObj())
const MAX_OTP_VALIDITY = process.env.MAX_OTP_VALIDITY ? parseInt(process.env.MAX_OTP_VALIDITY) : 1800
const MAX_PASS_RESET_OTP_ATTEMPTS = process.env.MAX_PASS_RESET_OTP_ATTEMPTS ? Number(process.env.MAX_PASS_RESET_OTP_ATTEMPTS) : 5
const TYPE_PASSWORD_RESET = "PASSWORD_RESET"
const TYPE_OTP_CHECK = "TYPE_OTP_CHECK"
const MAX_OTP_TRIES = 5
function getOTPHash(otp){
    return crypto.createHash('sha256').update(otp.toString()).digest('base64')
}
export async function generateOTP_passwordReset(userid)
{
    const otp= getRandomNumber(100000, 1000000)
    // console.log("otp", otp)
    const created = Math.floor(Date.now()/1000)
    const type = TYPE_PASSWORD_RESET

    const reqid = getRandomString(16)
    //await deleteAllOTPs_passwordReset(userid)
    const otpHash= getOTPHash(otp)
    const toReturn = await otp_tableModel.create({ userid: userid, otp:otpHash.toString(), created:created.toString(), type:type, reqid:reqid });
    return {result: toReturn, otp: otp}

}

export async function userIsAllowedToMakeResetRequest(userid: string | number){
    const timeToCheck = Math.floor(Date.now()/1000)-(15*60)
    // console.log(Math.floor(Date.now()/1000), timeToCheck, typeof(userid))
    const attempts = await otp_tableModel.findAll({
        where: {
            userid: userid.toString(),
            type:TYPE_PASSWORD_RESET,
            created: {
                [Op.gt]: String(timeToCheck)
            }
        }
    }).catch((e)=>{
        console.error("userIsAllowedToMakeResetRequest", e)
    })

    if(attempts && Array.isArray(attempts) && attempts.length<MAX_PASS_RESET_OTP_ATTEMPTS){
        return true
    }
    return false

}

export async function userCanTryOTP(userid: string | number): Promise<boolean>{
    const timeToCheck = Math.floor(Date.now()/1000)-(15*60)
    const attempts = await otp_tableModel.findAll({
        where: {
            userid: userid.toString(),
            type:TYPE_OTP_CHECK,
            created: {
                [Op.gt]: String(timeToCheck)
            }
        }
    }).catch((e)=>{
        console.error("checkIfUserCanTryOTP", e)
    })
    if(attempts && Array.isArray(attempts) && attempts.length<MAX_OTP_TRIES){
        return true
    }
    return false


}

export async function sendResetPasswordMessage(emailid, otp ): Promise<Object>
{
    let messageText = ("<b>OTP to reset your password</b>")
    messageText += "<p> Hi there!</p>"
    messageText += "<p> Your OTP to reset your MMDL password is: <b>"+otp+"</b>.</p>"
    messageText += "<p> Thank you,</p>"
    messageText += "<p> MMDL Admin</p>"

    var subject = otp+ " is your OTP to reset your MMDL password"
    return new Promise( (resolve, reject) => {
        
        sendEmail(emailid, subject, messageText).then(result =>
            {
                return resolve(result)
            }).catch(e =>{
                return resolve({})

        }) 
        })       
}

export async function deleteAllOTPs_passwordReset(userid){
    return otp_table.destroy({
        where:{
            userid: userid.toString(),
            type: TYPE_PASSWORD_RESET
        }
    })
}
export async function deleteAllOTPTryRequests(userid){
    return otp_table.destroy({
        where:{
            userid: userid.toString(),
            type: TYPE_OTP_CHECK
        }
    })
}
export async function otpIsValid(userid, reqid, otp){
    //First we log the try
    //Wrong OTPs are stored unhashed
    const created = Math.floor(Date.now()/1000)

    await otp_tableModel.create({ 
        userid: userid, 
        otp:otp, 
        created:created.toString(), 
        type:TYPE_OTP_CHECK, 
        reqid:reqid 
    }); 
    const otpHash = getOTPHash(otp.toString())
    // console.log("oTP Hash", otpHash, userid, reqid)
    const resultfromDB = await otp_tableModel.findOne({
        where:{
            otp:otpHash, 
            userid:userid.toString(), 
            reqid:reqid.toString(),
            type:TYPE_PASSWORD_RESET, 
        }
    })
    // console.log("resultfromDB", resultfromDB)
    if(resultfromDB &&("otp" in resultfromDB) && ("created" in resultfromDB) && resultfromDB.created){
                const timeNow= Math.floor(Date.now()/1000) 
                console.log("now", timeNow, Number(resultfromDB.created), MAX_OTP_VALIDITY ,(timeNow <= Number(resultfromDB.created) + MAX_OTP_VALIDITY) )
                if(timeNow <= Number(resultfromDB.created) + MAX_OTP_VALIDITY) return true
                return false
            }
    return false
}



