import { FormTool } from '#toolkit/FormTool.jsx'
import { PrintArea } from '#toolkit/PrintArea.jsx'
import classes from './Calendar.module.css'
import * as tool from './tool.js'

/** One month as a table: large with room to write in, or small as one of twelve. */
function Month({ month, weekdays, small }) {
  return (
    <table className={small ? classes.mini : classes.month}>
      {small && <caption>{month.name}</caption>}
      <thead>
        <tr>
          {weekdays.map((day) => (
            <th key={day.long} scope="col" aria-label={small ? day.long : undefined}>
              {small ? day.short.slice(0, 2) : day.long}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {month.weeks.map((week, row) => (
          <tr key={row}>
            {week.map((day, column) => (
              <td key={column}>{day}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Calendar({ result }) {
  const { view, title, weekdays, months } = result
  return (
    <PrintArea page={result.page} margin="15mm" label={`Calendar for ${title}`}>
      <h2 className={classes.title}>{title}</h2>
      {view === 'year' ? (
        <div className={classes.year}>
          {months.map((month) => (
            <Month key={month.name} month={month} weekdays={weekdays} small />
          ))}
        </div>
      ) : (
        <Month month={months[0]} weekdays={weekdays} />
      )}
    </PrintArea>
  )
}

export default function PrintableCalendar() {
  return <FormTool tool={tool}>{(result) => result && <Calendar result={result} />}</FormTool>
}
