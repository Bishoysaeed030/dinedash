// SSG: pure static content (Member 3, ordering), generated once at build time.
export const dynamic = 'force-static';

const steps = [
  ['Add to cart', 'Pick dishes from a restaurant menu. The Cart Service keeps your items and calculates the total.'],
  ['Place the order', 'Enter your delivery address at checkout. The Order Service re-checks every price against the Menu Service.'],
  ['pending → confirmed', 'The restaurant accepts the order and a delivery is created for it.'],
  ['preparing → ready', 'The kitchen prepares your food. Each change is pushed to your screen over a WebSocket.'],
  ['completed', 'The order arrives. You can now leave a review for the restaurant.'],
];

export default function HowOrderingWorks() {
  return (
    <div className="container">
      <h1>How ordering works <span className="tag">SSG</span></h1>
      <p className="sub">From cart to doorstep in five steps. An order can be cancelled while it is still pending.</p>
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
