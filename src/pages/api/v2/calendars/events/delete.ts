import { getCaldavAccountDetailsfromId } from '@/helpers/api/cal/caldav';
import { getTSDAVCalDAVClient, getTSDAVInputFromCalDAVAccount } from '@/helpers/api/tsdav';
import { middleWareForAuthorisation,  getUserIDFromLogin} from '@/helpers/api/user';
import { isValidResultArray } from '@/helpers/general';
import { Calendars } from 'src/helpers/api/classes/Calendars';
import { User } from 'src/helpers/api/classes/User';
const validator = require("validator")
const LOG_TAG= "/api/v2/calendars/events/delete.ts"
export default async function handler(req, res) {
    if (req.method !== 'POST')  return res.status(403).json({ success: 'false' ,data: {message: 'INVALID_METHOD'}})
    
    if( !await middleWareForAuthorisation(req,res)) return res.status(401).json({ success: false, data: { message: 'PLEASE_LOGIN'} })

    if(!req.body.etag || !req.body.calendar_id || !req.body.url || !req.body.caldav_accounts_id) return res.status(422).json({ success: false, data: {message: 'INVALID_INPUT'} })

    // var userHash= await getUserHashSSIDfromAuthorisation(req.headers.authorization)
    // var userid = await getUseridFromUserhash(userHash[0])
    const userid = await getUserIDFromLogin(req, res)
    if(userid==null) return res.status(401).json({ success: false, data: { message: 'PLEASE_LOGIN'} })

    const currentCaldavAccountID=validator.escape(req.body.caldav_accounts_id.toString())
    const userObj = new User(userid)
    const hasAccessToEvent = await userObj.hasAccesstoEventUrl(currentCaldavAccountID, req.body.url)
    if(!hasAccessToEvent) return   res.status(401).json({ success: false, data: { message: 'UNAUTHORISED'} })

    
    const caldav_account= await getCaldavAccountDetailsfromId(currentCaldavAccountID)
    if(!isValidResultArray(caldav_account)) return res.status(500).json({ success: false, data: { message: "ERROR_GENERIC", detail: "caldav_account not found from db"}})
       
    
    // Delete event from CalDAV first.
    const client = await getTSDAVCalDAVClient(getTSDAVInputFromCalDAVAccount(caldav_account, "updateEventinCalDAVAccount")).catch(e =>{
        console.log("api/v2/calendars/events/delete getTSDAVCalDAVClient:", e)

    })
    if(! client) return res.status(401).json({ success: false, data: { message: "CANT_REACH_CALDAV_ACCOUNT", detail: "No access to Caldav Account."} })

    const response_caldav = await client.deleteCalendarObject({
        calendarObject: {
        url: decodeURIComponent(req.body.url),
        etag: req.body.etag,
        },
    }).catch(e =>{
        console.error(`${LOG_TAG}: ${e}`)
    })            

    if(!response_caldav) return res.status(500).json({ success: false, data: { message: "ERROR_GENERIC", detail: "Check logs."} })

    return res.status(200).json({ success: true, data: { message: "DELETE_OK", detail: response_caldav} })


            
}