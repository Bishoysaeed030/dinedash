// SSG: no dynamic data, so Next.js renders this once at build time.
const parts = [
  ['Restaurants & menus', 'Browse places and live menus that refresh by themselves.'],
  ['Table reservations', 'Hold a table for a day and time, and see availability change live.'],
  ['Food ordering', 'Cart, checkout and an order status that updates in real time.'],
  ['Delivery tracking', 'Follow a delivery from the kitchen to your door.'],
  ['Reviews & promotions', 'Rate restaurants and use coupons and offers.'],
];

export default function About() {
  return (
    <div className="container">
      <h1>About DineDash <span className="tag">SSG</span></h1>
      <p className="sub">
        DineDash is a restaurant ordering, delivery and reservation platform built with NestJS microservices, MongoDB and Next.js.
      </p>
      <div className="panel" style={{ marginTop: 24 }}>
        {parts.map(([title, text]) => (
          <div key={title} className="cart-item" style={{ gridTemplateColumns: '220px 1fr' }}>
            <strong>{title}</strong>
            <span className="muted">{text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
