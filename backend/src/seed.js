// Development convenience: the in-memory stores start empty on every restart.
// Called from server.js (not app.js) so importing the app in tests stays side-effect free.
import env from './config/env.js';
import * as userService from './modules/users/user.service.js';
import * as productRepo from './modules/products/product.repository.js';

const CATEGORIES = ['Electronics', 'Books', 'Clothing', 'Home', 'Sports'];

export default async function seed() {
  const { adminEmail, adminPassword, sampleProducts } = env.seed;

  if (adminEmail && adminPassword) {
    await userService.ensureAdmin({ name: 'Admin', email: adminEmail, password: adminPassword });
    console.log(`Seeded admin user: ${adminEmail}`);
  }

  if (sampleProducts) {
    for (let i = 1; i <= 25; i++) {
      await productRepo.create({
        name: `Sample Product ${String(i).padStart(2, '0')}`,
        description: `Description for sample product ${i}`,
        price: Math.round((9.99 + i * 2.5) * 100) / 100,
        stock: i * 4,
        category: CATEGORIES[i % CATEGORIES.length],
      });
    }
    console.log('Seeded 25 sample products');
  }
}
