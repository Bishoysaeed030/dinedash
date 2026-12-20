import mongoose from 'mongoose';

async function main() {
  await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://localhost:27018/PromotionsDB');
  const db = mongoose.connection.db!;
  await db.collection('coupons').deleteMany({ code: { $in: ['WELCOME10', 'PIZZA500'] } });
  await db.collection('coupons').insertMany([
    { code: 'WELCOME10', description: '10% off your first order', type: 'percentage', value: 10, minOrderAmount: 20, maxDiscountAmount: 15, restaurantId: null, startsAt: new Date(), expiresAt: new Date(Date.now() + 365*86400000), usageLimit: 1000, perUserLimit: 1, usedCount: 0, isActive: true, createdBy: 'seed' },
    { code: 'PIZZA500', description: 'Fixed $5 discount', type: 'fixed', value: 5, minOrderAmount: 25, maxDiscountAmount: 5, restaurantId: 'restaurant-001', startsAt: new Date(), expiresAt: new Date(Date.now() + 180*86400000), usageLimit: 500, perUserLimit: 3, usedCount: 0, isActive: true, createdBy: 'seed' },
  ]);
  await db.collection('promotions').deleteMany({ title: 'Lunch Special' });
  await db.collection('promotions').insertOne({ title: 'Lunch Special', restaurantId: 'restaurant-001', discountPercent: 15, startsAt: new Date(), endsAt: new Date(Date.now() + 90*86400000), isActive: true });
  console.log('Promotion seed complete');
  await mongoose.disconnect();
}
main().catch((error) => { console.error(error); process.exit(1); });
