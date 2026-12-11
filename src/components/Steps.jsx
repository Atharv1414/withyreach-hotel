/** The booking steps. Finished steps can be revisited; later ones cannot be skipped to. */
export default function Steps({ steps, current, onGo }) {
  return (
    <ol className="steps">
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'now' : 'later'
        return (
          <li key={s} className={`steps__step steps__step--${state}`} aria-current={state === 'now' ? 'step' : undefined}>
            <span className="steps__n" aria-hidden="true">{i + 1}</span>
            {state === 'done' ? (
              <button type="button" className="steps__go" onClick={() => onGo(i)}>
                {s}
                <span className="visually-hidden"> (done, change)</span>
              </button>
            ) : (
              <span>{s}</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
