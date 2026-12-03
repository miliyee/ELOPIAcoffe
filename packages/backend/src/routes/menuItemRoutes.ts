import { Router, Request, Response } from 'express';
import { MongoClient, ObjectId } from 'mongodb';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// MongoDB connection (from environment or default)
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+1srv://elop:5qHxWBMUSLEgKMlO@cluster0.7zvs9.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
const DB_NAME = process.env.MONGODB_DB_NAME || 'elopia';

let cachedClient: MongoClient | null = null;

async function connectToDatabase() {
  if (cachedClient) {
    return cachedClient;
  }

  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  cachedClient = client;
  return client;
}

// GET all menu items
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const client = await connectToDatabase();
    const db = client.db(DB_NAME);
    const collection = db.collection('menuItems');

    const items = await collection.find({}).toArray();

    // Convert MongoDB _id to id for frontend compatibility
    const formattedItems = items.map((item) => ({
      ...item,
      id: item._id?.toString() || item.id,
    }));

    res.json({
      success: true,
      data: formattedItems,
      timestamp: new Date(),
    });
  })
);

// GET single menu item
router.get(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const client = await connectToDatabase();
    const db = client.db(DB_NAME);
    const collection = db.collection('menuItems');

    const item = await collection.findOne({ 
      $or: [{ _id: new ObjectId(id) }, { id: id }] 
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        error: 'Menu item not found',
        timestamp: new Date(),
      });
    }

    res.json({
      success: true,
      data: {
        ...item,
        id: item._id?.toString() || item.id,
      },
      timestamp: new Date(),
    });
  })
);

// POST create menu item
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const client = await connectToDatabase();
    const db = client.db(DB_NAME);
    const collection = db.collection('menuItems');

    const newItem = {
      ...req.body,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await collection.insertOne(newItem);

    res.status(201).json({
      success: true,
      data: {
        ...newItem,
        _id: result.insertedId,
        id: result.insertedId.toString(),
      },
      timestamp: new Date(),
    });
  })
);

// PUT update menu item
router.put(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const client = await connectToDatabase();
    const db = client.db(DB_NAME);
    const collection = db.collection('menuItems');

    const updates = {
      ...req.body,
      updatedAt: new Date(),
    };

    // Remove _id from updates if it exists
    delete updates._id;

    const result = await collection.findOneAndUpdate(
      { $or: [{ _id: new ObjectId(id) }, { id: id }] },
      { $set: updates },
      { returnDocument: 'after' }
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Menu item not found',
        timestamp: new Date(),
      });
    }

    res.json({
      success: true,
      data: {
        ...result,
        id: result._id?.toString() || result.id,
      },
      timestamp: new Date(),
    });
  })
);

// DELETE menu item
router.delete(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const client = await connectToDatabase();
    const db = client.db(DB_NAME);
    const collection = db.collection('menuItems');

    const result = await collection.deleteOne({ 
      $or: [{ _id: new ObjectId(id) }, { id: id }] 
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Menu item not found',
        timestamp: new Date(),
      });
    }

    res.json({
      success: true,
      message: 'Menu item deleted successfully',
      timestamp: new Date(),
    });
  })
);

export default router;
