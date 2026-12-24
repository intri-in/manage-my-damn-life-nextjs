import crypto from "crypto"

export function getRandomString(len){
  var hexLength = len/2
  var id = crypto.randomBytes(hexLength).toString('hex');
  return id
}

export function getRandomNumber( min: number, max: number,){
  return crypto.randomInt(min , max);
  
}