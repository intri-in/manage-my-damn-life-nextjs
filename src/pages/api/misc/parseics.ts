import { middleWareForAuthorisation } from "@/helpers/api/user"

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(403).json({ success: false ,data: {message: 'INVALID_METHOD'}})

    if(!await middleWareForAuthorisation(req,res)) return res.status(401).json({ success: false, data: { message: 'PLEASE_LOGIN'} })
        
    const icalToolkit = require('ical-toolkit');
    const json = icalToolkit.parseToJSON(req.body.ics);

    return res.status(200).json({ success: true, data: { message: json} })

}