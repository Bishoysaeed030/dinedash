import mongoose from 'mongoose';

async function main() {
  await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://localhost:27019/ReviewsDB');
  const db = mongoose.connection.db!;
  await db.collection('reviews').deleteMany({ restaurantId: 'restaurant-001' });
  await db.collection('reviews').insertMany([
    { userId: 'seed-user-1', userName: 'Alex', restaurantId: 'restaurant-001', orderId: null, rating: 5, title: 'Excellent dinner', comment: 'Fast service and great food.', isVerifiedPurchase: false, status: 'visible', createdAt: new Date(), updatedAt: new Date() },
    { userId: 'seed-user-2', userName: 'Jordan', restaurantId: 'restaurant-001', orderId: null, rating: 4, title: 'Very good', comment: 'Would order again.', isVerifiedPurchase: false, status: 'visible', createdAt: new Date(), updatedAt: new Date() },
  ]);
  console.log('Review seed complete');
  await mongoose.disconnect();
}
main().catch((error) => { console.error(error); process.exit(1); });
