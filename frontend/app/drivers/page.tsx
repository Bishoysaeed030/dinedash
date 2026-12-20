import { DRIVER_API, type Driver } from '@/lib/delivery-api';

// ISR: served from cache and regenerated in the background at most every 60 seconds.
export const revalidate = 60;

async function getDrivers(): Promise<Driver[]> {
  try {
    const res = await fetch(`${DRIVER_API}/drivers`, { next: { revalidate: 60 } });
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}

export default async function DriversPage() {
  const drivers = await getDrivers();
  return (
    <>
      <h1>Drivers <span className="tag">ISR · 60s</span></h1>
      <p className="sub">Our delivery drivers and who is free right now. Refreshed in the background every minute.</p>
      <table>
        <thead>
          <tr><th>Name</th><th>Phone</th><th>Vehicle</th><th>Available</th></tr>
        </thead>
        <tbody>
          {drivers.map((d) => (
            <tr key={d._id}>
              <td>{d.name}</td>
              <td>{d.phone}</td>
              <td>{d.vehicleType} ({d.vehicleNumber})</td>
              <td><span className={`badge ${d.isAvailable ? 'open' : 'reserved'}`}>{d.isAvailable ? 'available' : 'busy'}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      {drivers.length === 0 && <p className="muted" style={{ marginTop: 16 }}>No drivers to show.</p>}
    </>
  );
}
