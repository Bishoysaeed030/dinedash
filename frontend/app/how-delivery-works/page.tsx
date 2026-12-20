// SSG: pure static content, generated once at build time.
const steps = [
  ['pending', 'The restaurant confirms the order and a delivery is created.'],
  ['assigned', 'An available driver is assigned.'],
  ['picked_up', 'The driver collects the food from the restaurant.'],
  ['on_the_way', 'The driver is heading to the customer.'],
  ['delivered', 'The order arrives and the driver becomes available again.'],
];

export default function HowDeliveryWorks() {
  return (
    <>
      <div className="container">
        <h1>How delivery works <span className="tag">SSG</span></h1>
        <p className="sub">A delivery can be cancelled while it is still pending or assigned.</p>
        <div className="panel" style={{ marginTop: 24 }}>
          {steps.map(([status, text], i) => (
            <div className="tracking-step" key={status}>
              <div className="tracking-circle completed">{i + 1}</div>
              <div>
                <div className="tracking-label">{status}</div>
                <p className="muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
