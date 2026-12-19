import { Fragment } from 'react'

interface LineBreaksProps {
  lines: string[]
}

/** Renderiza las líneas separadas por <br>, como en el HTML original. */
function LineBreaks({ lines }: LineBreaksProps) {
  return lines.map((line, index) => (
    <Fragment key={index}>
      {index > 0 && <br />}
      {line}
    </Fragment>
  ))
}

export default LineBreaks
