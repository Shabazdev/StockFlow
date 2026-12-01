import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from './server/db';
import { seedDatabase } from './server/seed';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JWT_SECRET = process.env.JWT_SECRET || 'stockflow-secret-key-2026';

interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
    name: string;
  };
}

function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user || (req.user.role !== 'ADMIN' && req.user.role !== 'MANAGER')) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Initialize DB & Seed
  try {
    // Run prisma db push or ensure client works
    await seedDatabase();
  } catch (e) {
    console.error('DB initialization error:', e);
  }

  // --- API ROUTES ---

  // AUTH ROUTES
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const { name, email, password, role } = req.body;
      if (!name || !email || !password) {
        return res.status(400).json({ error: 'Name, email and password are required' });
      }

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({
        data: {
          name,
          email,
          passwordHash,
          role: role || 'STAFF',
        },
      });

      const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/auth/me', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const user = await prisma.user.findUnique({ where: { id: req.user?.id } });
      if (!user) return res.status(404).json({ error: 'User not found' });
      res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // CATEGORIES
  app.get('/api/categories', authenticateToken, async (req: Request, res: Response) => {
    try {
      const categories = await prisma.category.findMany({
        include: { _count: { select: { products: true } } },
        orderBy: { name: 'asc' },
      });
      res.json(categories);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/categories', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
    try {
      const { name, description } = req.body;
      const category = await prisma.category.create({ data: { name, description } });
      res.json(category);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put('/api/categories/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { name, description } = req.body;
      const category = await prisma.category.update({
        where: { id },
        data: { name, description },
      });
      res.json(category);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete('/api/categories/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await prisma.category.delete({ where: { id } });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // PRODUCTS
  app.get('/api/products', authenticateToken, async (req: Request, res: Response) => {
    try {
      const { search, categoryId } = req.query;
      const where: any = {};
      if (search) {
        where.OR = [
          { name: { contains: String(search) } },
          { sku: { contains: String(search) } },
          { barcode: { contains: String(search) } },
        ];
      }
      if (categoryId) {
        where.categoryId = String(categoryId);
      }

      const products = await prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: { name: 'asc' },
      });
      res.json(products);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/products', authenticateToken, async (req: Request, res: Response) => {
    try {
      const { sku, name, barcode, categoryId, description, purchasePrice, sellingPrice, stock, minStock, unit, imageUrl } = req.body;
      const product = await prisma.product.create({
        data: {
          sku,
          name,
          barcode,
          categoryId,
          description,
          purchasePrice: Number(purchasePrice || 0),
          sellingPrice: Number(sellingPrice || 0),
          stock: Number(stock || 0),
          minStock: Number(minStock || 5),
          unit: unit || 'pcs',
          imageUrl,
        },
        include: { category: true },
      });
      res.json(product);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put('/api/products/:id', authenticateToken, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { sku, name, barcode, categoryId, description, purchasePrice, sellingPrice, stock, minStock, unit, imageUrl } = req.body;
      const product = await prisma.product.update({
        where: { id },
        data: {
          sku,
          name,
          barcode,
          categoryId,
          description,
          purchasePrice: purchasePrice !== undefined ? Number(purchasePrice) : undefined,
          sellingPrice: sellingPrice !== undefined ? Number(sellingPrice) : undefined,
          stock: stock !== undefined ? Number(stock) : undefined,
          minStock: minStock !== undefined ? Number(minStock) : undefined,
          unit,
          imageUrl,
        },
        include: { category: true },
      });
      res.json(product);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete('/api/products/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await prisma.product.delete({ where: { id } });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // SUPPLIERS
  app.get('/api/suppliers', authenticateToken, async (req: Request, res: Response) => {
    try {
      const suppliers = await prisma.supplier.findMany({
        include: { _count: { select: { purchases: true } } },
        orderBy: { name: 'asc' },
      });
      res.json(suppliers);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/suppliers', authenticateToken, async (req: Request, res: Response) => {
    try {
      const { name, contactPerson, email, phone, address } = req.body;
      const supplier = await prisma.supplier.create({ data: { name, contactPerson, email, phone, address } });
      res.json(supplier);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put('/api/suppliers/:id', authenticateToken, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { name, contactPerson, email, phone, address } = req.body;
      const supplier = await prisma.supplier.update({
        where: { id },
        data: { name, contactPerson, email, phone, address },
      });
      res.json(supplier);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete('/api/suppliers/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await prisma.supplier.delete({ where: { id } });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // CUSTOMERS
  app.get('/api/customers', authenticateToken, async (req: Request, res: Response) => {
    try {
      const customers = await prisma.customer.findMany({
        include: { _count: { select: { sales: true } } },
        orderBy: { name: 'asc' },
      });
      res.json(customers);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/customers', authenticateToken, async (req: Request, res: Response) => {
    try {
      const { name, email, phone, address } = req.body;
      const customer = await prisma.customer.create({ data: { name, email, phone, address } });
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put('/api/customers/:id', authenticateToken, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { name, email, phone, address } = req.body;
      const customer = await prisma.customer.update({
        where: { id },
        data: { name, email, phone, address },
      });
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete('/api/customers/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await prisma.customer.delete({ where: { id } });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // PURCHASES (Stock IN)
  app.get('/api/purchases', authenticateToken, async (req: Request, res: Response) => {
    try {
      const purchases = await prisma.purchase.findMany({
        include: { supplier: true, user: true, items: { include: { product: true } } },
        orderBy: { createdAt: 'desc' },
      });
      res.json(purchases);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/purchases', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const { supplierId, invoiceNumber, notes, items } = req.body;
      if (!items || items.length === 0) {
        return res.status(400).json({ error: 'Purchase items required' });
      }

      let totalAmount = 0;
      const processedItems = items.map((item: any) => {
        const subtotal = Number(item.quantity) * Number(item.unitCost);
        totalAmount += subtotal;
        return {
          productId: item.productId,
          quantity: Number(item.quantity),
          unitCost: Number(item.unitCost),
          subtotal,
        };
      });

      const invNum = invoiceNumber || `PUR-${Date.now()}`;

      const result = await prisma.$transaction(async (tx) => {
        const purchase = await tx.purchase.create({
          data: {
            invoiceNumber: invNum,
            supplierId,
            userId: req.user!.id,
            totalAmount,
            notes,
            items: { create: processedItems },
          },
          include: { items: { include: { product: true } }, supplier: true },
        });

        for (const item of processedItems) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });

          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              userId: req.user!.id,
              type: 'IN',
              quantity: item.quantity,
              referenceId: purchase.id,
              notes: `Purchase invoice ${invNum}`,
            },
          });
        }

        return purchase;
      });

      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // SALES (Stock OUT)
  app.get('/api/sales', authenticateToken, async (req: Request, res: Response) => {
    try {
      const sales = await prisma.sale.findMany({
        include: { customer: true, user: true, items: { include: { product: true } } },
        orderBy: { createdAt: 'desc' },
      });
      res.json(sales);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/sales', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const { customerId, invoiceNumber, paymentMethod, discount, tax, items } = req.body;
      if (!items || items.length === 0) {
        return res.status(400).json({ error: 'Sale items required' });
      }

      // Check stock availability
      for (const item of items) {
        const product = await prisma.product.findUnique({ where: { id: item.productId } });
        if (!product) {
          return res.status(400).json({ error: `Product not found: ${item.productId}` });
        }
        if (product.stock < Number(item.quantity)) {
          return res.status(400).json({ error: `Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}` });
        }
      }

      let subtotalAmount = 0;
      const processedItems = items.map((item: any) => {
        const subtotal = Number(item.quantity) * Number(item.unitPrice);
        subtotalAmount += subtotal;
        return {
          productId: item.productId,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
          subtotal,
        };
      });

      const disc = Number(discount || 0);
      const txRate = Number(tax || 0);
      const totalAmount = subtotalAmount - disc + txRate;
      const invNum = invoiceNumber || `INV-${Date.now()}`;

      const result = await prisma.$transaction(async (tx) => {
        const sale = await tx.sale.create({
          data: {
            invoiceNumber: invNum,
            customerId: customerId || null,
            userId: req.user!.id,
            totalAmount,
            discount: disc,
            tax: txRate,
            paymentMethod: paymentMethod || 'CASH',
            items: { create: processedItems },
          },
          include: { items: { include: { product: true } }, customer: true },
        });

        for (const item of processedItems) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { decrement: item.quantity } },
          });

          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              userId: req.user!.id,
              type: 'OUT',
              quantity: item.quantity,
              referenceId: sale.id,
              notes: `Sale invoice ${invNum}`,
            },
          });
        }

        return sale;
      });

      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // STOCK MOVEMENTS & ADJUSTMENTS
  app.get('/api/stock/movements', authenticateToken, async (req: Request, res: Response) => {
    try {
      const movements = await prisma.stockMovement.findMany({
        include: { product: true, user: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      res.json(movements);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/stock/adjust', authenticateToken, requireAdmin, async (req: AuthRequest, res: Response) => {
    try {
      const { productId, type, quantity, notes } = req.body;
      const qty = Number(quantity);
      if (!productId || !type || isNaN(qty)) {
        return res.status(400).json({ error: 'Invalid adjustment parameters' });
      }

      const product = await prisma.product.findUnique({ where: { id: productId } });
      if (!product) return res.status(404).json({ error: 'Product not found' });

      let newStock = product.stock;
      if (type === 'IN') newStock += qty;
      else if (type === 'OUT') newStock -= qty;
      else if (type === 'ADJUSTMENT') newStock = qty; // absolute adjustment

      if (newStock < 0) {
        return res.status(400).json({ error: 'Stock cannot be negative' });
      }

      const result = await prisma.$transaction(async (tx) => {
        const updated = await tx.product.update({
          where: { id: productId },
          data: { stock: newStock },
        });

        await tx.stockMovement.create({
          data: {
            productId,
            userId: req.user!.id,
            type: type === 'ADJUSTMENT' ? 'ADJUSTMENT' : type,
            quantity: qty,
            notes: notes || 'Manual stock adjustment',
          },
        });

        return updated;
      });

      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // REPORTS & ANALYTICS
  app.get('/api/reports/summary', authenticateToken, async (req: Request, res: Response) => {
    try {
      const products = await prisma.product.findMany();
      const totalProducts = products.length;
      let totalStockQuantity = 0;
      let totalInventoryValue = 0;
      let lowStockCount = 0;

      products.forEach((p) => {
        const stock = Number(p.stock);
        const purchasePrice = Number(p.purchasePrice);
        totalStockQuantity += stock;
        totalInventoryValue += stock * purchasePrice;
        if (stock <= p.minStock) {
          lowStockCount++;
        }
      });

      const sales = await prisma.sale.findMany();
      let totalSalesRevenue = 0;
      sales.forEach((s) => {
        totalSalesRevenue += Number(s.totalAmount);
      });

      const purchases = await prisma.purchase.findMany();
      let totalPurchaseCost = 0;
      purchases.forEach((p) => {
        totalPurchaseCost += Number(p.totalAmount);
      });

      const totalCategories = await prisma.category.count();
      const totalSuppliers = await prisma.supplier.count();
      const totalCustomers = await prisma.customer.count();

      res.json({
        totalProducts,
        totalStockQuantity,
        totalInventoryValue,
        lowStockCount,
        totalSalesRevenue,
        totalPurchaseCost,
        totalCategories,
        totalSuppliers,
        totalCustomers,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // SETTINGS
  app.get('/api/settings', authenticateToken, async (req: Request, res: Response) => {
    try {
      let settings = await prisma.businessSettings.findUnique({ where: { id: 'default' } });
      if (!settings) {
        settings = await prisma.businessSettings.create({ data: { id: 'default' } });
      }
      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put('/api/settings', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
    try {
      const { companyName, email, phone, address, currency, taxRate, logoUrl } = req.body;
      const settings = await prisma.businessSettings.upsert({
        where: { id: 'default' },
        update: {
          companyName,
          email,
          phone,
          address,
          currency,
          taxRate: taxRate !== undefined ? Number(taxRate) : undefined,
          logoUrl,
        },
        create: {
          id: 'default',
          companyName,
          email,
          phone,
          address,
          currency,
          taxRate: taxRate !== undefined ? Number(taxRate) : 5.0,
          logoUrl,
        },
      });
      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // USERS (Admin / Manager management)
  app.get('/api/users', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
    try {
      const users = await prisma.user.findMany({
        select: { id: true, name: true, email: true, role: true, createdAt: true },
        orderBy: { name: 'asc' },
      });
      res.json(users);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put('/api/users/:id/role', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { role } = req.body;
      if (!['ADMIN', 'MANAGER', 'STAFF'].includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
      }
      const user = await prisma.user.update({
        where: { id },
        data: { role },
        select: { id: true, name: true, email: true, role: true },
      });
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // --- VITE MIDDLEWARE ---
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`StockFlow SaaS server running on http://localhost:${port}`);
  });
}

startServer();
