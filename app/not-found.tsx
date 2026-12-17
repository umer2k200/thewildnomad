import Link from 'next/link'
export default function Missing() {
  return (
    <div className="wrap head">
      <p className="eyebrow">404 · Journal</p>
      <h1>End of this road.</h1>
      <p className="excerpt">This entry isn’t available.</p>
      <Link className="textlink" href="/journey?view=rides">
        Find a ride ↗
      </Link>
    </div>
  )
}
