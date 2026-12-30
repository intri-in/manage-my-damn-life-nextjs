import moment from "moment"
import { RFCDuration } from "src/types/rfc"

const RFCAllowedLastChars =["M", "H", "D", "W", "T"]
export const RFCValidActions = ["audio", "display", "email"]

export function parseRFCDuration(duration: string): RFCDuration | null{
    // console.log("parseRFCDuration duration", duration)
    if(!duration) return null
    if (typeof(duration)!=="string") return null
    if(duration){
        let durationString= duration
        // durationString =  duration.replaceAll("-", "")
        if(duration.startsWith("PT") || duration.startsWith("-PT")){
            durationString =  durationString.replaceAll("PT", "")

        }else if(duration.startsWith("-P") || duration.startsWith("P")){
            durationString =  durationString.replaceAll("P", "")
            
        }
        if(durationString){
            // console.log("durationString", durationString, parseDuration(durationString))
            return parseDuration(durationString)
        }
    }
    return null
}


/**
 * An event doesn't need to have a DTEND. It can have a DURATION instead, or neither of them.
 * In the last case it lasts one day if it starts on a date, and ends when it starts if it starts at a time.
 * See RFC 5545, section 3.6.1.
 * This fills in the end, so that the rest of the code can rely on it.
 * @param event VEVENT parsed by the ical library
 */
export function addMissingEndToEvent(event: any): any{
    if(!event || !event.start || event.end) return event

    const end = moment(event.start)
    if(event.duration){
        // If the property has parameters, the parser returns an object.
        end.add(moment.duration(event.duration.val ?? event.duration))
        // An event can't have both, and the event editor saves every property it finds here.
        delete event.duration
    }else if(event.start.dateOnly){
        end.add(1, "day")
    }
    event.end = end.toDate()

    return event
}

function parseDuration(duration: string): RFCDuration | null{
    let toReturn: RFCDuration = {
        unit: "minutes",
        value : 0
    }
    const lastChar = duration.at(-1); 
    if(lastChar && RFCAllowedLastChars.includes(lastChar)){
        const possibleDuration = duration.replaceAll(lastChar, "");
        if(!isNaN(Number(possibleDuration))){
            toReturn.value = Number(possibleDuration)
            switch(lastChar){
                case "M":
                    toReturn.unit = "minutes"
                    return toReturn
                case "H":
                    toReturn.unit = "hours"
                    return toReturn
                case "D":
                    toReturn.unit = "days"
                    return toReturn
                case "W":
                    toReturn.unit = "weeks"
                    return toReturn
                default:
                    return null
            }
        }else{
            if(lastChar=="T"){
                return parseDuration(possibleDuration)
            }
        }

    }
    return null

}