import { getTemplatesFromDB } from '@/helpers/api/template';
import { middleWareForAuthorisation,  getUserIDFromLogin} from '@/helpers/api/user';
import { deleteWebCalFromDB, getWebCalsFromDB, parseWebCalFromAddress, userHasAccessToWebcal } from '@/helpers/api/webcal';
export default async function handler(req, res) {

    if (req.method && req.method.trim() !== 'DELETE') return res.status(403).json({ success: 'false' ,data: {message: 'INVALID_METHOD'}})

    if(!req.query.id){
        return res.status(422).json({ success: false, data: {message: 'INVALID_INPUT'} })

    }
    if(!await middleWareForAuthorisation(req, res))   return res.status(401).json({ success: false, data: { message: 'PLEASE_LOGIN'} })
        
    // var userid=await User.idFromAuthorisation(req.headers.authorization)
    const userid = await getUserIDFromLogin(req, res)
    if(!userid) return res.status(401).json({ success: false, data: { message: 'PLEASE_LOGIN'} })
    if(! await userHasAccessToWebcal(userid, req.query.id))  return res.status(401).json({ success: false, data: { message: 'UNAUTHORISED'} })
    try{
        const allwebcals= await deleteWebCalFromDB(req.query.id, userid)
        return  res.status(200).json({ success: true, data: { message: "DELETE_OK"} })

    }catch(e){
        return res.status(422).json({ success: false, data: { message: e.message} })

    }
    
}