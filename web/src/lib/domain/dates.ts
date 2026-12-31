import {
  addDays as addDaysToDate,
  addMonths as addMonthsToDate,
  differenceInCalendarDays,
  format,
  parseISO,
  startOfTomorrow,
} from 'date-fns'
import { useEffect, useState } from 'react'
import type { IsoDate } from './types'

const toIsoDate = (date: Date): IsoDate => format(date, 'yyyy-MM-dd')

/** Today in the device's time zone. */
export const today = (): IsoDate => toIsoDate(new Date())

export const addDays = (date: IsoDate, days: number): IsoDate =>
  toIsoDate(addDaysToDate(parseISO(date), days))

export const addMonths = (date: IsoDate, months: number): IsoDate =>
  toIsoDate(addMonthsToDate(parseISO(date), months))

/** Whole calendar days from `from` to `to`; negative when `to` is earlier. */
export const daysBetween = (from: IsoDate, to: IsoDate): number =>
  differenceInCalendarDays(parseISO(to), parseISO(from))

/** Today's date, updated at local midnight and when the app regains focus. */
export function useToday(): IsoDate {
  const [value, setValue] = useState(today)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const refresh = () => {
      setValue(today())
      clearTimeout(timer)
      timer = setTimeout(refresh, startOfTomorrow().getTime() - Date.now() + 50)
    }
    refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  return value
}
