import { query } from '../config/database';
import { hashPassword } from '../utils/auth';
import { v4 as uuidv4 } from 'uuid';

const seed = async () => {
  try {
    console.log('🌱 Seeding database...\n');

    // Create restaurant
    const restaurantId = uuidv4();
    await query(
      `INSERT INTO restaurants (id, name, currency, timezone)
       VALUES ($1, $2, $3, $4)`,
      [restaurantId, 'Demo Restaurant', 'USD', 'America/New_York']
    );
    console.log('✓ Restaurant created');

    // Create branches
    const branch1Id = uuidv4();
    await query(
      `INSERT INTO branches (id, restaurant_id, name, address, phone)
       VALUES ($1, $2, $3, $4, $5)`,
      [branch1Id, restaurantId, 'Downtown', '123 Main St', '+1-555-0100']
    );
    console.log('✓ Branches created');

    // Create users
    const adminId = uuidv4();
    const waiterId = uuidv4();
    const kitchenId = uuidv4();
    const financeId = uuidv4();

    const adminHash = await hashPassword('Admin123!@');
    const waiterHash = await hashPassword('Waiter123!@');
    const kitchenHash = await hashPassword('Kitchen123!@');
    const financeHash = await hashPassword('Finance123!@');

    await query(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, role, restaurant_id, branch_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [adminId, 'admin@restaurant.com', adminHash, 'Admin', 'User', 'admin', restaurantId, branch1Id]
    );

    await query(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, role, restaurant_id, branch_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [waiterId, 'waiter@restaurant.com', waiterHash, 'John', 'Waiter', 'waiter', restaurantId, branch1Id]
    );

    await query(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, role, restaurant_id, branch_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [kitchenId, 'kitchen@restaurant.com', kitchenHash, 'Chef', 'Kitchen', 'kitchen', restaurantId, branch1Id]
    );

    await query(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, role, restaurant_id, branch_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [financeId, 'finance@restaurant.com', financeHash, 'Finance', 'Manager', 'finance', restaurantId, branch1Id]
    );

    console.log('✓ Users created');

    // Create menu categories
    const categories = [
      { id: uuidv4(), name: 'Hot Drinks', order: 0 },
      { id: uuidv4(), name: 'Cold Drinks', order: 1 },
      { id: uuidv4(), name: 'Breakfast', order: 2 },
      { id: uuidv4(), name: 'Main Course', order: 3 },
      { id: uuidv4(), name: 'Desserts', order: 4 },
    ];

    for (const cat of categories) {
      await query(
        `INSERT INTO menu_categories (id, restaurant_id, name, display_order)
         VALUES ($1, $2, $3, $4)`,
        [cat.id, restaurantId, cat.name, cat.order]
      );
    }
    console.log('✓ Menu categories created');

    // Create menu items
    const items = [
      { name: 'Espresso', cat: categories[0].id, price: 2.50, prep: 2 },
      { name: 'Cappuccino', cat: categories[0].id, price: 3.50, prep: 3 },
      { name: 'Latte', cat: categories[0].id, price: 4.00, prep: 3 },
      { name: 'Iced Coffee', cat: categories[1].id, price: 3.00, prep: 2 },
      { name: 'Smoothie', cat: categories[1].id, price: 5.00, prep: 4 },
      { name: 'Pancakes', cat: categories[2].id, price: 8.99, prep: 10 },
      { name: 'Omelette', cat: categories[2].id, price: 7.99, prep: 8 },
      { name: 'Caesar Salad', cat: categories[3].id, price: 10.99, prep: 5 },
      { name: 'Grilled Salmon', cat: categories[3].id, price: 18.99, prep: 20 },
      { name: 'Pasta Carbonara', cat: categories[3].id, price: 14.99, prep: 15 },
      { name: 'Chocolate Cake', cat: categories[4].id, price: 5.99, prep: 2 },
      { name: 'Ice Cream', cat: categories[4].id, price: 4.99, prep: 1 },
    ];

    for (const item of items) {
      await query(
        `INSERT INTO menu_items (id, category_id, restaurant_id, name, price, preparation_time)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [uuidv4(), item.cat, restaurantId, item.name, item.price, item.prep]
      );
    }
    console.log('✓ Menu items created');

    // Create tables
    const tables = [];
    for (let i = 1; i <= 10; i++) {
      const tableId = uuidv4();
      tables.push(tableId);

      await query(
        `INSERT INTO tables (id, restaurant_id, branch_id, table_number, capacity, assigned_waiter_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [tableId, restaurantId, branch1Id, `T${i.toString().padStart(2, '0')}`, 4, waiterId]
      );

      // Create QR code
      await query(
        `INSERT INTO qr_codes (id, table_id, code, url)
         VALUES ($1, $2, $3, $4)`,
        [uuidv4(), tableId, `table-${i}`, `http://localhost:5173/table/${tableId}`]
      );
    }
    console.log('✓ Tables and QR codes created');

    // Create sample table session and orders
    const sessionId = uuidv4();
    await query(
      `INSERT INTO table_sessions (id, table_id)
       VALUES ($1, $2)`,
      [sessionId, tables[0]]
    );

    // Create sample order
    const orderId = uuidv4();
    await query(
      `INSERT INTO orders (id, order_number, restaurant_id, branch_id, table_id, table_session_id, waiter_id, status, subtotal, tax, total)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [orderId, 'ORD001', restaurantId, branch1Id, tables[0], sessionId, waiterId, 'completed', 25.00, 2.50, 27.50]
    );
    console.log('✓ Sample orders created');

    // Create sample payment
    await query(
      `INSERT INTO payments (id, order_id, amount, method, status, approved_by, approved_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [uuidv4(), orderId, 27.50, 'card', 'approved', financeId]
    );
    console.log('✓ Sample payments created');

    // Create restaurant settings
    await query(
      `INSERT INTO restaurant_settings (id, restaurant_id, tax_rate, service_charge)
       VALUES ($1, $2, $3, $4)`,
      [uuidv4(), restaurantId, 10, 0]
    );
    console.log('✓ Restaurant settings created');

    console.log('\n✨ Database seeded successfully!\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

seed();
