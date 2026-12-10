import { Link } from 'react-router-dom'
import { StudyProgress } from '../components/StudyProgress'
import { useStudySession } from '../hooks/use-study-session'

/** Progress, the active exercise, and the controls that exercise draws. */
export function PracticePage() {
  const session = useStudySession()
  if (session.status === 'loading') return null
  if (session.status === 'need-pair' || !session.app) return <p>{session.copy.needPair}</p>

  const study = <StudyProgress cards={session.cards} copy={session.copy} variant="compact" lang={session.app} />
  if (session.status === 'finished') {
    return (
      <section className="stack" data-testid="session-end">
        {study}
        <p className="eyebrow">{session.copy.sessionKicker}</p>
        <h1>{session.copy.sessionDone}</h1>
        <div className="card pad">
          <p>{session.summary.allNew ? session.copy.sessionNewCount(session.summary.count) : session.copy.sessionCount(session.summary.count)}</p>
          {session.summary.canDo ? <p>{session.summary.canDo}</p> : null}
          {session.summary.allNew ? <p>{session.copy.noReviewWasDue}</p> : null}
          <p>{session.copy.tomorrowReviews}</p>
        </div>
        <Link className="button primary" to="/">
          {session.copy.done}
        </Link>
        <button type="button" className="button wide" onClick={session.restart}>
          {session.copy.anotherSession}
        </button>
      </section>
    )
  }

  if (session.status === 'empty' || !session.module || !session.item) {
    return (
      <section className="stack" data-testid="practice">
        {study}
        <h1>{session.copy.learnToday}</h1>
        <p>{session.kind === 'review' ? session.copy.noReviews : session.copy.noNewToday}</p>
        <Link to="/">{session.copy.back}</Link>
      </section>
    )
  }

  const View = session.module.View
  return <View key={`${session.item.exerciseType}:${session.item.id}`} item={session.item} ctx={{ ...session.ctx, chrome: study }} onDone={(result) => void session.complete(result)} />
}
