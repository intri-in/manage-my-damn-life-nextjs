import { middleWareForAuthorisation,  getUserIDFromLogin} from '@/helpers/api/user';
import { updateEventinCalDAVAccount } from '@/helpers/api/cal/caldav';
import { User } from 'src/helpers/api/classes/User';
const validator = require('validator')
const LOG_TAG = "api/v2/calendars/events/modify"
export default async function handler(req, res) {
    // logVar(req.body, "modify object API CALL")
    if (req.method !== 'POST')  return  res.status(403).json({ success: 'false' ,data: {message: 'INVALID_METHOD'}})

    if(!await middleWareForAuthorisation(req,res)) return res.status(401).json({ success: false, data: { message: 'PLEASE_LOGIN'} })

    if(!req.body.url || !req.body.etag || !req.body.data || !req.body.updated || !req.body.type || !req.body.caldav_accounts_id) return  res.status(422).json({ success: false, data: {message: 'INVALID_INPUT'} })


    const userid = await getUserIDFromLogin(req, res)
    if(userid==null){
        return res.status(401).json({ success: false, data: { message: 'PLEASE_LOGIN'} })

    }

    let caldav_accounts_id= validator.escape(req.body.caldav_accounts_id.toString()) 

    const userObj = new User(userid)
    const userHasAccessToCalDavAccount = await userObj.hasAccesstoCaldavAccountID(caldav_accounts_id)
    if(!userHasAccessToCalDavAccount) return  res.status(401).json({ success: false, data: { message: 'PLEASE_LOGIN'} })
    // console.log(LOG_TAG, "userObj.hasAccesstoCaldavAccountID(caldav_accounts_id)", userHasAccessToCalDavAccount)
    //Event exists in database. Update.
    
    // const responseFromDB_Update = await updateObjectinDB(req.body.url,req.body.etag, req.body.data, req.body.updated, req.body.type, req.body.calendar_id, req.body.deleted)
    const decodedURL = decodeURIComponent(req.body.url)
    //console.log("req.body.url", decodedURL, req.body.url)
    let objectToUpdate={
    url: decodedURL,
    data: req.body.data,
    etag: req.body.etag
    }

    let response = await updateEventinCalDAVAccount(caldav_accounts_id, objectToUpdate)
    // console.log("response for Edit", req.body.etag, response)
    let newEvent
        if(response.result.status>=200 && response.result.status<300 && ( response.result.error==null || response.result.error==""))
        {
            

            newEvent = {
                etag: response.result.headers.get('etag'),
                data: req.body.data
            }
            
            return res.status(200).json({ success: true, data: {message: "UPDATE_OK", details: newEvent, refresh:{url: decodedURL,calendar_id: req.body.calendar_id, caldav_accounts_id: caldav_accounts_id} }})

        }else
        {
            const  statusCode = (response.result.status) ?? 500
            return  res.status(statusCode).json({ success: false, data: {message: response.result.statusText, details: "ERROR_GENERIC"} })

        }
       
}