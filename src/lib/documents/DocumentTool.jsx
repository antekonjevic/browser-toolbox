import { FormTool } from '#toolkit/FormTool.jsx'
import { PrintArea } from '#toolkit/PrintArea.jsx'
import classes from './Document.module.css'
import { ItemsField } from './ItemsField.jsx'

const FIELD_TYPES = { items: ItemsField }

/** A document as it goes on paper. Everything in it is text the form gave. */
function DocumentSheet({ document }) {
  const [from, ...others] = document.parties
  return (
    <div className={classes.document}>
      <div className={classes.top}>
        <div>
          <p className={classes.label}>{from.label}</p>
          <p className={classes.text}>{from.text}</p>
        </div>
        <div>
          <h2 className={classes.title}>{document.title}</h2>
          <dl className={classes.facts}>
            {document.facts.map((fact) => (
              <div key={fact.label} style={{ display: 'contents' }}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className={classes.parties}>
        {others.map((party) => (
          <div key={party.label}>
            <p className={classes.label}>{party.label}</p>
            <p className={classes.text}>{party.text}</p>
          </div>
        ))}
      </div>
      <table className={classes.lines}>
        <thead>
          <tr>
            <th scope="col">Description</th>
            <th scope="col" className={classes.amount}>
              Quantity
            </th>
            <th scope="col" className={classes.amount}>
              Unit price
            </th>
            <th scope="col" className={classes.amount}>
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {document.lines.map((line, index) => (
            <tr key={index}>
              <td>{line.description}</td>
              <td className={classes.amount}>{line.quantity}</td>
              <td className={classes.amount}>{line.price}</td>
              <td className={classes.amount}>{line.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table className={classes.sums}>
        <tbody>
          {document.sums.map((sum) => (
            <tr key={sum.label} className={sum.main ? classes.main : undefined}>
              <th scope="row">{sum.label}</th>
              <td>{sum.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {document.notes && (
        <div className={classes.notes}>
          <p className={classes.label}>Notes</p>
          <p className={classes.text}>{document.notes}</p>
        </div>
      )}
    </div>
  )
}

/**
 * The page of an invoice, quotation or purchase order: the form, and the
 * document it makes, ready to print or to save as a PDF. Nothing is kept:
 * the document is gone when the page is closed.
 */
export function DocumentTool({ tool }) {
  return (
    <FormTool tool={tool} fieldTypes={FIELD_TYPES}>
      {(document) =>
        document && (
          <PrintArea label={document.name}>
            <DocumentSheet document={document} />
          </PrintArea>
        )
      }
    </FormTool>
  )
}
