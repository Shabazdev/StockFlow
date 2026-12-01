import { prisma } from './db';
import bcrypt from 'bcryptjs';

export async function seedDatabase() {
  try {
    const userCount = await prisma.user.count();
    if (userCount > 0) {
      console.log('Database already seeded.');
      return;
    }

    console.log('Seeding initial StockFlow data...');

    // 1. Create Default Settings
    await prisma.businessSettings.upsert({
      where: { id: 'default' },
      update: {},
      create: {
        id: 'default',
        companyName: 'StockFlow Enterprise Ltd.',
        email: 'admin@stockflow.com',
        phone: '+880 1711 223344',
        address: 'Gulshan 2, Dhaka 1212, Bangladesh',
        currency: 'BDT',
        taxRate: 5.0,
      },
    });

    // 2. Create Admin User
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const adminUser = await prisma.user.create({
      data: {
        name: 'System Administrator',
        email: 'admin@stockflow.com',
        passwordHash: hashedPassword,
        role: 'ADMIN',
      },
    });

    // 3. Create Categories
    const catElectronics = await prisma.category.create({
      data: { name: 'Electronics & Gadgets', description: 'Smartphones, laptops, and accessories' },
    });
    const catApparel = await prisma.category.create({
      data: { name: 'Apparel & Clothing', description: 'Shirts, jackets, and trousers' },
    });
    const catOffice = await prisma.category.create({
      data: { name: 'Office Supplies', description: 'Stationery, paper, and desk equipment' },
    });

    // 4. Create Suppliers
    const supplier1 = await prisma.supplier.create({
      data: {
        name: 'Global Tech Distribution',
        contactPerson: 'Rahim Ahmed',
        email: 'sales@globaltech.com',
        phone: '+880 1812 345678',
        address: 'Agargaon, Dhaka',
      },
    });
    const supplier2 = await prisma.supplier.create({
      data: {
        name: 'Apex Garments & Textiles',
        contactPerson: 'Tanvir Hossain',
        email: 'info@apextextiles.com',
        phone: '+880 1913 456789',
        address: 'Motijheel, Dhaka',
      },
    });

    // 5. Create Customers
    const customer1 = await prisma.customer.create({
      data: {
        name: 'TechCorp Solutions',
        email: 'procurement@techcorp.com',
        phone: '+880 1555 667788',
        address: 'Banani, Dhaka',
      },
    });
    const customer2 = await prisma.customer.create({
      data: {
        name: 'Retail Express',
        email: 'buyer@retailexpress.com',
        phone: '+880 1666 778899',
        address: 'Uttara, Dhaka',
      },
    });

    // 6. Create Products
    const p1 = await prisma.product.create({
      data: {
        sku: 'ELEC-001',
        name: 'UltraWide 4K Gaming Monitor 27"',
        barcode: '8801234567890',
        categoryId: catElectronics.id,
        description: '27-inch 144Hz IPS gaming monitor with HDR support',
        purchasePrice: 28000,
        sellingPrice: 35000,
        stock: 24,
        minStock: 5,
        unit: 'pcs',
      },
    });

    const p2 = await prisma.product.create({
      data: {
        sku: 'ELEC-002',
        name: 'Wireless Mechanical Keyboard Pro',
        barcode: '8801234567891',
        categoryId: catElectronics.id,
        description: 'Hot-swappable RGB mechanical keyboard with brown switches',
        purchasePrice: 6500,
        sellingPrice: 8500,
        stock: 42,
        minStock: 10,
        unit: 'pcs',
      },
    });

    const p3 = await prisma.product.create({
      data: {
        sku: 'APP-001',
        name: 'Executive Slim-Fit Cotton Blazer',
        barcode: '8801234567892',
        categoryId: catApparel.id,
        description: 'Premium navy blue cotton blazer for business meetings',
        purchasePrice: 4500,
        sellingPrice: 7200,
        stock: 12,
        minStock: 4,
        unit: 'pcs',
      },
    });

    const p4 = await prisma.product.create({
      data: {
        sku: 'OFF-001',
        name: 'Ergonomic Executive Mesh Chair',
        barcode: '8801234567893',
        categoryId: catOffice.id,
        description: 'Adjustable lumbar support breathable office chair',
        purchasePrice: 12000,
        sellingPrice: 16500,
        stock: 8,
        minStock: 3,
        unit: 'pcs',
      },
    });

    // 7. Create Sample Purchase & Sale
    const purchase = await prisma.purchase.create({
      data: {
        invoiceNumber: 'PUR-2026-001',
        supplierId: supplier1.id,
        userId: adminUser.id,
        totalAmount: 95000,
        status: 'COMPLETED',
        notes: 'Initial stock intake for Q1',
        items: {
          create: [
            { productId: p1.id, quantity: 20, unitCost: 28000, subtotal: 560000 },
            { productId: p2.id, quantity: 30, unitCost: 6500, subtotal: 195000 },
          ],
        },
      },
    });

    const sale = await prisma.sale.create({
      data: {
        invoiceNumber: 'INV-2026-001',
        customerId: customer1.id,
        userId: adminUser.id,
        totalAmount: 43500,
        discount: 0,
        tax: 2175,
        paymentMethod: 'BANK',
        status: 'COMPLETED',
        items: {
          create: [
            { productId: p2.id, quantity: 2, unitPrice: 8500, subtotal: 17000 },
            { productId: p3.id, quantity: 1, unitPrice: 7200, subtotal: 7200 },
          ],
        },
      },
    });

    // Create Stock Movements
    await prisma.stockMovement.createMany({
      data: [
        { productId: p1.id, userId: adminUser.id, type: 'IN', quantity: 20, referenceId: purchase.id, notes: 'Purchase order received' },
        { productId: p2.id, userId: adminUser.id, type: 'IN', quantity: 30, referenceId: purchase.id, notes: 'Purchase order received' },
        { productId: p2.id, userId: adminUser.id, type: 'OUT', quantity: 2, referenceId: sale.id, notes: 'Sale invoice fulfilled' },
        { productId: p3.id, userId: adminUser.id, type: 'OUT', quantity: 1, referenceId: sale.id, notes: 'Sale invoice fulfilled' },
      ],
    });

    console.log('Database seeding completed successfully.');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}
