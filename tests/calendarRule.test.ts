// tsc --skipLibCheck --module commonjs --target es2020 --outDir .local/test tests/calendarRule.test.ts
// node --test .local/test/tests/calendarRule.test.js
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { RRule } from 'rrule'
import { parseCalendarRule } from '../src/helpers/frontend/rrule'
const ical = require('ical/ical')

process.env.TZ = 'Europe/Zurich'

function series(start: string, limit = 'COUNT=2', allDay = false) {
    const { event } = ical.parseICS([
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:event',
        'DTSTART' + start, 'RRULE:FREQ=WEEKLY;' + limit, 'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n'))
    const result = parseCalendarRule(event.rrule, event.start, allDay)
    assert.ok(result)
    return result
}

function markers(start: string, limit?: string) {
    const { rule, dates } = series(';TZID=Europe/Zurich:' + start, limit)
    assert.ok(!dates.dtstart.endsWith('Z'))
    // FullCalendar parses an offset-free DTSTART into a UTC date marker.
    return new RRule({
        ...rule.origOptions, until: dates.until, dtstart: new Date(dates.dtstart + 'Z')
    }).all().map(date => date.toISOString().slice(0, 16))
}

test('local weekly events keep their wall clock and weekday through both transitions', () => {
    assert.deepEqual(markers('20260322T090000'), ['2026-03-22T09:00', '2026-03-29T09:00'])
    assert.deepEqual(markers('20261018T003000'), ['2026-10-18T00:30', '2026-10-25T00:30'])
    assert.deepEqual(markers('20261018T090000'), ['2026-10-18T09:00', '2026-10-25T09:00'])
})

test('UTC UNTIL uses the offset on its own date and includes an exact match', () => {
    assert.equal(markers('20260322T090000', 'UNTIL=20260329T070000Z').length, 2)
    assert.equal(markers('20260322T090000', 'UNTIL=20260329T065959Z').length, 1)
    assert.equal(markers('20261018T090000', 'UNTIL=20261025T080000Z').length, 2)
    assert.equal(markers('20261018T090000', 'UNTIL=20261025T075959Z').length, 1)
})

test('preserves the previous instant for other start types', () => {
    assert.equal(series(':20260322T090000Z').dates.dtstart, '2026-03-22T09:00:00.000Z')
    for (const prefix of [':', ';TZID=Custom/Unknown:', ';TZID=America/New_York:']) {
        assert.equal(series(prefix + '20260322T003000').dates.dtstart, '2026-03-21T23:30:00.000Z')
    }
    assert.equal(series(';VALUE=DATE:20260322', 'COUNT=2', true).dates.dtstart, '2026-03-21T23:00:00.000Z')
})

test('accepts ISO strings and rejects missing or invalid starts', () => {
    const rule = 'FREQ=WEEKLY;COUNT=2'
    assert.equal(parseCalendarRule(rule, '2026-03-22T09:00:00Z', false)?.dates.dtstart, '2026-03-22T09:00:00.000Z')
    assert.equal(parseCalendarRule(rule, undefined, false), null)
    assert.equal(parseCalendarRule(rule, 'invalid', false), null)
})
