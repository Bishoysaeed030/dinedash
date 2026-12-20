// SSG (Member 2, reservations): pure static content, generated once at build time.
export const dynamic = 'force-static';

const steps = [
  ['Choose a restaurant', 'The Reservation Service asks the Restaurant Service to confirm it exists.'],
  ['Pick a day, time and party size', 'The Table Service lists the tables that are free and big enough.'],
  ['Hold the table', 'Your table is held for you and nobody else can book it for that slot.'],
  ['Watch availability live', 'The live tables page uses long polling, so a change shows up as soon as it happens.'],
  ['Cancel if plans change', 'Cancelling a reservation releases the table for other guests.'],
];

export default function HowReservationsWork() {
  return (
    <div className="container">
      <h1>How reservations work <span className="tag">SSG</span></h1>
      <p className="sub">Booking a table takes a few taps. Here is what happens behind the scenes.</p>
      <div className="panel" style={{ marginTop: 24 }}>
        {steps.map(([title, text], i) => (
          <div className="tracking-step" key={title}>
            <div className="tracking-circle completed">{i + 1}</div>
            <div>
              <div className="tracking-label">{title}</div>
              <p className="muted">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
