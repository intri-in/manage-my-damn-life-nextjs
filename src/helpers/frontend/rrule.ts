import {RRule, rrulestr} from 'rrule'

export function parseRRuleString(input: any, rruleStrOptions?: any): RRule | null{
    if(!input) return null
    try{
        // console.log("parseinput", typeof(input), input)
        let rrule: RRule | null = null
        if(typeof(input)==="string"){
            return rruleStrOptions ? rrulestr(input, rruleStrOptions) : rrulestr(input)
        }else if (typeof(input==="object")){
            // First assuming that it is a valid parsed object from our internal parser.
            if("val" in input && typeof(input.val)==="string") return rruleStrOptions ? rrulestr(input.va, rruleStrOptions) : rrulestr(input.val)
            
            // We now try to convert it into string and parse it back. If that works, it might be a valid rrule.
            let rruleTemp = input.toString()
            return rruleStrOptions ? rrulestr(rruleTemp, rruleStrOptions) : rrulestr(rruleTemp)
        } 

        rrule = rrulestr(input)
        return rrule
    }catch(e){
        console.warn(`parseRRuleString: ${input}`,e)
        return null
    }
}

// ical/ical stores TZID separately and the event's wall time in local Date fields.
export function parseCalendarRule(input: any, start: (Date & { tz?: string }) | string | undefined, allDay: boolean) {
    if (!input || !start) return null
    let dtstart = new Date(start)
    if (isNaN(dtstart.getTime())) return null

    // FullCalendar uses the browser's local zone for offset-free dates.
    // Keep the existing instant-based path for other zones and all-day events.
    const local = !allDay && typeof start !== 'string' && start.tz &&
        start.tz === Intl.DateTimeFormat().resolvedOptions().timeZone
    if (local) dtstart = localMarker(dtstart)

    const rule = parseRRuleString(input, { dtstart })
    if (!rule) return null
    const until = rule.options.until ?? undefined
    return {
        rule,
        dates: {
            dtstart: local ? dtstart.toISOString().slice(0, -1) : dtstart.toISOString(),
            until: local && until ? localMarker(until) : until
        }
    }
}

// rrule uses UTC fields for calendar arithmetic. Each boundary has its own offset.
function localMarker(date: Date) {
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
}
